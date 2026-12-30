import { useLayoutEffect, useMemo, useRef, type ReactNode } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { useDisposable } from '../dispose'

/**
 * Shared building blocks for the per-planet signature animations.
 * Every signature is authored in unit space (the planet has radius 1) and scaled by the
 * scene: the orbit view passes the planet's orbital size, the hero view passes its own fit.
 * Geometry is created once per signature and disposed with the planet; frames only touch transforms.
 */
export type V3 = [number, number, number]

export interface MotifProps {
  /** Primary, secondary and highlight colours of the planet's signature. */
  c: [string, string, string]
  count: number
  speed: number
  tilt: number
  variant: number
  reduced: boolean
}

let dotMap: THREE.Texture | null = null
/** One shared radial-gradient sprite so point clouds read as soft round stars, not squares. */
export function dotSprite(): THREE.Texture {
  if (dotMap) return dotMap
  const c = document.createElement('canvas')
  c.width = c.height = 64
  const g = c.getContext('2d')
  if (g) {
    const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32)
    grad.addColorStop(0, 'rgba(255,255,255,1)')
    grad.addColorStop(0.5, 'rgba(255,255,255,0.95)')
    grad.addColorStop(0.8, 'rgba(255,255,255,0.35)')
    grad.addColorStop(1, 'rgba(255,255,255,0)')
    g.fillStyle = grad
    g.fillRect(0, 0, 64, 64)
  }
  dotMap = new THREE.CanvasTexture(c)
  return dotMap
}

/** Deterministic PRNG so every planet's signature is identical on every visit and device. */
export function rng(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function hashString(s: string) {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) }
  return h >>> 0
}

/** Point on a cylinder around the planet: angle (radians), radius, height. */
export const cyl = (a: number, r: number, y = 0): V3 => [Math.cos(a) * r, y, Math.sin(a) * r]

/** Uniform random point on a sphere shell. */
export function shellPoint(rand: () => number, r: number, yMin = -1, yMax = 1): V3 {
  const u = yMin + (yMax - yMin) * rand()
  const a = rand() * Math.PI * 2
  const s = Math.sqrt(Math.max(0, 1 - u * u))
  return [Math.cos(a) * s * r, u * r, Math.sin(a) * s * r]
}

export function tubeGeometry(points: V3[], radius: number, closed = false, segments = 64) {
  const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(p[0], p[1], p[2])), closed, 'catmullrom', 0.5)
  return new THREE.TubeGeometry(curve, segments, radius, 4, closed)
}

export function pointsGeometry(pos: number[], cols?: number[]) {
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3))
  // vertexColors needs the attribute on the geometry: without it every sprite multiplies to black.
  if (cols) g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(cols), 3))
  return g
}

export function linesGeometry(pos: number[], cols?: number[]) {
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3))
  if (cols) g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(cols), 3))
  return g
}

export function pushLine(arr: number[], a: V3, b: V3) { arr.push(a[0], a[1], a[2], b[0], b[1], b[2]) }

/** Three.js working-space RGB for a hex colour (for vertex colours on lines/points). */
export function rgb(hex: string): [number, number, number] {
  const c = new THREE.Color(hex)
  return [c.r, c.g, c.b]
}

export function pushColor(arr: number[], hex: string) { const [r, g, b] = rgb(hex); arr.push(r, g, b) }

/** Arc of points on a cylinder between two angles (inclusive), used for rings and arcs. */
export function arc(r: number, a0: number, a1: number, y: number, n = 24): V3[] {
  return Array.from({ length: n }, (_, i) => cyl(a0 + ((a1 - a0) * i) / (n - 1), r, y))
}

/** Build a field of points, line segments, tubes, solid dots and moving markers. */
export interface FieldSpec {
  pts?: number[]
  pcols?: number[]
  pc?: string
  psize?: number
  lines?: number[]
  lcols?: number[]
  lc?: string
  tubes?: { pts: V3[]; c: string; r?: number; closed?: boolean }[]
  dots?: { p: V3; c: string; r?: number }[]
  /** Markers travel along their path (closed loops by default) once per `1 / speed` seconds. */
  markers?: { c: string; r: number; path: V3[]; speed?: number; phase?: number; closed?: boolean }[]
}

export function Field({ spec, reduced, opacity = 1 }: { spec: FieldSpec; reduced: boolean; opacity?: number }) {
  const pg = useDisposable(() => (spec.pts && spec.pts.length ? pointsGeometry(spec.pts, spec.pcols) : null), [spec])
  const lg = useDisposable(() => (spec.lines && spec.lines.length ? linesGeometry(spec.lines, spec.lcols) : null), [spec])
  const tubes = useDisposable(() => {
    const items = (spec.tubes ?? []).map(t => tubeGeometry(t.pts, t.r ?? 0.0075, t.closed ?? false))
    return { items, dispose() { items.forEach(g => g.dispose()) } }
  }, [spec])
  const curves = useMemo(
    () => (spec.markers ?? []).map(m => new THREE.CatmullRomCurve3(m.path.map(p => new THREE.Vector3(p[0], p[1], p[2])), m.closed ?? true)),
    [spec],
  )
  const markerRefs = useRef<(THREE.Mesh | null)[]>([])
  useFrame(({ clock }) => {
    if (reduced || !spec.markers) return
    const t = clock.elapsedTime
    curves.forEach((curve, i) => {
      const mesh = markerRefs.current[i], m = spec.markers![i]
      if (!mesh) return
      const k = (((t * (m.speed ?? 0.1) + (m.phase ?? 0)) % 1) + 1) % 1
      curve.getPointAt(k, mesh.position)
    })
  })
  return (
    <group>
      {pg && (
        <points geometry={pg} frustumCulled={false}>
          <pointsMaterial size={spec.psize ?? 0.14} map={dotSprite()} color={spec.pc ?? '#ffffff'} vertexColors={Boolean(spec.pcols)} transparent opacity={0.92 * opacity} depthWrite={false} sizeAttenuation blending={THREE.AdditiveBlending} />
        </points>
      )}
      {lg && (
        <lineSegments geometry={lg} frustumCulled={false}>
          <lineBasicMaterial color={spec.lc ?? '#ffffff'} vertexColors={Boolean(spec.lcols)} transparent opacity={0.62 * opacity} depthWrite={false} blending={THREE.AdditiveBlending} />
        </lineSegments>
      )}
      {tubes.items.map((g, i) => (
        <mesh key={i} geometry={g} frustumCulled={false}>
          <meshBasicMaterial color={spec.tubes![i].c} transparent opacity={0.82 * opacity} depthWrite={false} blending={THREE.AdditiveBlending} />
        </mesh>
      ))}
      <Dots dots={spec.dots} opacity={opacity} />
      {(spec.markers ?? []).map((m, i) => (
        <mesh key={'m' + i} ref={el => { markerRefs.current[i] = el }} position={m.path[0]}>
          <sphereGeometry args={[m.r, 10, 8]} />
          <meshBasicMaterial color={m.c} transparent opacity={0.95} depthWrite={false} blending={THREE.AdditiveBlending} />
        </mesh>
      ))}
    </group>
  )
}

/** All solid dots of a signature in a single instanced draw call. */
function Dots({ dots, opacity = 1 }: { dots?: { p: V3; c: string; r?: number }[]; opacity?: number }) {
  const ref = useRef<THREE.InstancedMesh>(null)
  const geo = useDisposable(() => new THREE.SphereGeometry(1, 10, 8), [])
  const mat = useDisposable(() => new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.95 * opacity, depthWrite: false }), [opacity])
  const list = dots ?? []
  useLayoutEffect(() => {
    const mesh = ref.current
    if (!mesh) return
    const dummy = new THREE.Object3D(), col = new THREE.Color()
    list.forEach((d, i) => {
      dummy.position.set(d.p[0], d.p[1], d.p[2])
      dummy.scale.setScalar(d.r ?? 0.045)
      dummy.updateMatrix()
      mesh.setMatrixAt(i, dummy.matrix)
      col.set(d.c)
      mesh.setColorAt(i, col)
    })
    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
  }, [list])
  if (!list.length) return null
  return <instancedMesh ref={ref} args={[geo, mat, list.length]} frustumCulled={false} />
}

/** Slow spin around the Y axis inside a tilted frame; static under reduced motion. */
export function Spinner({ spin, reduced, rotation = [0, 0, 0], children }: { spin: number; reduced: boolean; rotation?: V3; children: ReactNode }) {
  const ref = useRef<THREE.Group>(null)
  useFrame((_, dt) => { if (!reduced && ref.current) ref.current.rotation.y += dt * spin })
  return <group rotation={rotation}><group ref={ref}>{children}</group></group>
}

/** Rotating tilted frame, for motifs that animate their own children. */
export function Frame({ spin = 0, reduced, rotation = [0, 0, 0], children }: { spin?: number; reduced: boolean; rotation?: V3; children: ReactNode }) {
  const ref = useRef<THREE.Group>(null)
  useFrame((_, dt) => { if (!reduced && spin && ref.current) ref.current.rotation.y += dt * spin })
  return <group rotation={rotation}><group ref={ref}>{children}</group></group>
}

/** Soft additive glow ring: a thin torus used for orbits, envelopes and halos. */
export function Ring({ r, tube = 0.006, color, opacity = 0.5, rotation = [Math.PI / 2, 0, 0], scale }: { r: number; tube?: number; color: string; opacity?: number; rotation?: V3; scale?: V3 }) {
  return (
    <mesh rotation={rotation} scale={scale} frustumCulled={false}>
      <torusGeometry args={[r, tube, 6, 96]} />
      <meshBasicMaterial color={color} transparent opacity={opacity} depthWrite={false} blending={THREE.AdditiveBlending} />
    </mesh>
  )
}

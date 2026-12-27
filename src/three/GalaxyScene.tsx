import { useCallback, useLayoutEffect, useMemo, useRef, useState, MutableRefObject } from 'react'
import { useDisposable } from './dispose'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { OrbitControls, Stars, Html, useCursor } from '@react-three/drei'
import * as THREE from 'three'
import { Galaxy, Orbit, Planet, orbitFor } from '../data/universe'
import { CameraRig, DebugProbe, announce, usePulse } from './shared'
import { Stability } from './stability'
import { FrameMonitor } from './FrameMonitor'
import { Prewarm } from './Prewarm'
import { useGovernedDpr } from '../state/governor'
import { diag } from '../state/diagnostics'
import { TIERS, Tier } from '../state/quality'
import { DeepField, NOISE_GLSL, Nebula, Reticle, coreFor, dof, galaxyGeometry, glowGeometry, spriteCap, spriteNear, useSpriteMaterial } from './cosmos'
import { GALAXY_POINTS, galaxyKind } from './layout'
import { SIZE_FACTOR, makeCloudMaterial, makeHalo, makePlanetGeometry, makePlanetMaterial, makeRingMaterial, ringBounds, styleFor, visualFor } from './planets'

interface PlanetProps { planet: Planet; index: number; gIndex: number; orbit: Orbit; galaxyColor: THREE.Color; sun: THREE.Color; selected: boolean; reduced: boolean; lowPower: boolean; fx: boolean; oct: number; onSelect: (id: string) => void; onEnter: (id: string) => void; onHover: (id: string | null) => void; targets: MutableRefObject<Map<string, THREE.Object3D>> }
function PlanetBody({ planet, index, gIndex, orbit, galaxyColor, sun, selected, reduced, lowPower, fx, oct, onSelect, onEnter, onHover, targets }: PlanetProps) {
  const [hovered, setHovered] = useState(false)
  const mover = useRef<THREE.Group | null>(null), body = useRef<THREE.Group>(null), spinner = useRef<THREE.Mesh>(null), cloudMesh = useRef<THREE.Mesh>(null)
  const pulse = usePulse(hovered, reduced), ang = useRef(orbit.phase), rate = useRef(1)
  const visual = visualFor(planet.id, gIndex, index)
  const kind = visual.kind, variant = visual.variant, st = styleFor(kind, variant)
  const size = Math.min(0.62, orbit.size * SIZE_FACTOR[kind]), seed = visual.seed
  const seg = lowPower ? 32 : 64
  const geometry = useDisposable(() => makePlanetGeometry(size, seg, visual.shape, seed), [size, seg, visual.shape, seed])
  const mat = useDisposable(() => makePlanetMaterial(kind, variant, galaxyColor, seed, sun, oct, fx), [kind, variant, galaxyColor, seed, sun, oct, fx])
  const halo = useDisposable(() => makeHalo(kind, variant, 1.28), [kind, variant])
  const cloud = useDisposable(() => kind === 'terran' && fx ? makeCloudMaterial(seed, sun, oct) : null, [kind, seed, sun, oct, fx])
  const ringed = visual.ringed, [ringInner, ringOuter] = ringBounds(size), ring = useDisposable(() => ringed ? makeRingMaterial(new THREE.Color(st.c3).lerp(galaxyColor, 0.15), seed, ringInner, ringOuter, size) : null, [ringed, st.c3, galaxyColor, seed, size])
  const register = useCallback((g: THREE.Group | null) => { mover.current = g; if (g) targets.current.set(planet.id, g); else targets.current.delete(planet.id) }, [planet.id, targets])   // stable identity: an inline ref would unregister and re-register the target on every render
  useFrame(({ clock }, dt) => {
    rate.current += ((hovered || selected ? 0.04 : 1) - rate.current) * (1 - Math.exp(-dt * 6))          // orbits ease to a near stop under the cursor
    if (!reduced) ang.current += orbit.speed * Math.min(dt, 0.05) * rate.current
    const a = ang.current; mover.current?.position.set(Math.cos(a) * orbit.radius, 0, Math.sin(a) * orbit.radius)
    const o = pulse(Math.min(dt, 0.05), selected ? 1.08 : 1)
    const t = reduced ? 0 : clock.elapsedTime
    body.current?.scale.setScalar(o.s)
    body.current?.position.set(0, reduced ? 0 : Math.sin(t * visual.wobbleRate + visual.phase) * visual.wobble, 0)
    mat.uniforms.uTime.value = t; if (cloud) cloud.uniforms.uTime.value = t
    if (!reduced) {
      if (spinner.current) spinner.current.rotation.set(
        spinner.current.rotation.x + (visual.axis === 0 ? dt * visual.spin : 0),
        spinner.current.rotation.y + (visual.axis === 1 ? dt * visual.spin : 0),
        spinner.current.rotation.z + (visual.axis === 2 ? dt * visual.spin : 0),
      )
      if (cloudMesh.current) cloudMesh.current.rotation.y += dt * visual.spin * 1.35
    }
  })
  const active = hovered || selected
  return (
    <group rotation={[orbit.incl, orbit.node, 0]}>
      <mesh rotation-x={Math.PI / 2}><ringGeometry args={[orbit.radius - 0.008, orbit.radius + 0.008, 192]} /><meshBasicMaterial color={galaxyColor} transparent opacity={selected ? 0.4 : 0.1} side={THREE.DoubleSide} depthWrite={false} /></mesh>
      <group ref={register}>
        <group ref={body}
          onPointerOver={e => { e.stopPropagation(); setHovered(true); onHover(planet.id); announce('planet') }}
          onPointerOut={() => { setHovered(false); onHover(null); announce('none') }}
          onClick={e => { e.stopPropagation(); onSelect(planet.id) }} onDoubleClick={e => { e.stopPropagation(); onEnter(planet.id) }}>
          <group rotation={[visual.tilt, orbit.hue * 0.55, visual.tilt * 0.4]}>
            <mesh ref={spinner}><primitive object={geometry} attach="geometry" /><primitive object={mat} attach="material" /></mesh>
            {cloud && <mesh ref={cloudMesh} scale={1.014}><primitive object={geometry} attach="geometry" /><primitive object={cloud} attach="material" /></mesh>}
            {ring && <mesh rotation={[Math.PI / 2 + visual.ringTilt, visual.phase, visual.ringTilt * 0.35]}><ringGeometry args={[size * 1.5, size * 2.65, 128, 1]} /><primitive object={ring} attach="material" /></mesh>}
          </group>
          {fx && st.atmK > 0 && <mesh scale={1.28}><sphereGeometry args={[size, 40, 28]} /><primitive object={halo} attach="material" /></mesh>}
          <mesh><sphereGeometry args={[lowPower ? Math.max(size * 1.6, 0.42) : Math.max(size * 1.2, 0.27), 12, 8]} /><meshBasicMaterial transparent opacity={0} depthWrite={false} /></mesh>
          <Reticle radius={ring ? ringOuter * 1.08 : size * 2.1} opacity={selected ? 0.9 : hovered ? 0.55 : 0} />
          <Html center position={[0, ring ? ringOuter * 1.16 : size * 2.2, 0]} zIndexRange={[20, 0]} style={{ pointerEvents: 'none' }}>
            {active && <span className="scene-label" data-active>{planet.title}</span>}
          </Html>
        </group>
      </group>
    </group>
  )
}

/** The galaxy's own sun: a granulated photosphere, a soft corona sprite, and a pulsing core. */
function Star({ color, reduced, onOpenAdmin }: {
  color: THREE.Color;
  reduced: boolean;
  onOpenAdmin: () => void
}) {
  const [hovered, setHovered] = useState(false), [approaching, setApproaching] = useState(false)
  const camera = useThree(s => s.camera) as THREE.PerspectiveCamera
  const controls = useThree(s => s.controls) as unknown as { target: THREE.Vector3; update: () => void } | null
  const elapsed = useRef(0), opened = useRef(false), starGroup = useRef<THREE.Group>(null)
  const approachPosition = useMemo(() => new THREE.Vector3(0, 0, 2.35), [])
  const approachTarget = useMemo(() => new THREE.Vector3(0, 0, 0), [])
  useCursor(hovered)
  const mat = useDisposable(() => new THREE.ShaderMaterial({ uniforms: { uTime: { value: 0 }, uC: { value: color.clone().lerp(new THREE.Color('#ffffff'), 0.5) }, uD: { value: color.clone().multiplyScalar(0.9) } },
    vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `varying vec3 vP; uniform float uTime; uniform vec3 uC, uD; ${NOISE_GLSL}
      void main(){ float g = fbm(vP * 6.0 + uTime * 0.05); vec3 col = mix(uD, uC, smoothstep(0.3, 0.8, g)) * (1.1 + 0.5 * g); gl_FragColor = vec4(col, 1.0);
      #include <colorspace_fragment>
      }` }), [color])
  const glow = useDisposable(() => glowGeometry('#' + color.getHexString(), 15), [color]), sprite = useSpriteMaterial(0.8, reduced)
  useFrame(({ clock }, dt) => {
    mat.uniforms.uTime.value = reduced ? 0 : clock.elapsedTime
    const lift = hovered ? 1.12 : 1, hoverEase = 1 - Math.exp(-dt * 9)
    if (starGroup.current) starGroup.current.scale.setScalar(starGroup.current.scale.x + (lift - starGroup.current.scale.x) * hoverEase)
    if (approaching) {
      elapsed.current += Math.min(dt, 0.05)
      const k = 1 - Math.exp(-dt * 2.6)
      camera.position.lerp(approachPosition, k)
      if (controls) { controls.target.lerp(approachTarget, k); controls.update() }
      camera.fov += (66 - camera.fov) * k; camera.updateProjectionMatrix()
      if (elapsed.current >= 1.35 && !opened.current) { opened.current = true; onOpenAdmin() }
    }
  })
  return (
    <group ref={starGroup}>
      <mesh
        onPointerOver={e => {
          e.stopPropagation()
          setHovered(true)
        }}
        onPointerOut={() => setHovered(false)}
        onClick={e => { e.stopPropagation(); setHovered(true) }}
        onDoubleClick={e => { e.stopPropagation(); if (reduced) { onOpenAdmin(); return } if (!approaching) { elapsed.current = 0; opened.current = false; setApproaching(true) } }}
      >
        <sphereGeometry args={[0.6, 48, 32]} />
        <primitive object={mat} attach="material" />
      </mesh>
      {hovered && (
        <Html
          center
          position={[0, 1.25, 0]}
          zIndexRange={[25, 0]}
          style={{ pointerEvents: 'none' }}
        >
          <div style={{
            color: '#' + color.getHexString(),
            background: 'rgba(8, 10, 25, 0.9)',
            border: '1px solid currentColor',
            borderRadius: '20px',
            padding: '6px 12px',
            fontSize: '12px',
            fontWeight: 600,
            whiteSpace: 'nowrap',
            boxShadow: '0 0 18px currentColor'
          }}>
            {approaching ? 'Approaching observatory…' : 'Double-click to open Admin'}
          </div>
        </Html>
      )}
      <points
        geometry={glow}
        material={sprite}
        frustumCulled={false}
        raycast={() => {}}
      />
    </group>
  )
}
function HostGalaxy({ galaxy, index, pts, reduced }: { galaxy: Galaxy; index: number; pts: number; reduced: boolean }) {
  const kind = galaxyKind(index), geo = useDisposable(() => galaxyGeometry(kind, galaxy.color, index, Math.round(3800 * pts)), [kind, galaxy.color, index, pts])
  const core = useDisposable(() => coreFor(kind, galaxy.color), [kind, galaxy.color]), mat = useSpriteMaterial(0.5, reduced), coreMat = useSpriteMaterial(0.35, reduced)
  return <group position={[-6, -26, -30]} rotation={[0.5, 0, 0.2]} scale={9}><points geometry={geo} material={mat} frustumCulled={false} /><points geometry={core} material={coreMat} frustumCulled={false} /></group>
}

/** Canvas props are module constants: R3F re-configures the renderer on every re-render, so anything that changes identity (or value) per render is applied again. */
const CANVAS = { camera: { position: [0, 4, 27] as [number, number, number], fov: 50, near: 0.05, far: 600 }, gl: { antialias: false, alpha: false, powerPreference: 'high-performance' as const }, style: { background: '#02060d' }, onCreated: ({ gl }: { gl: THREE.WebGLRenderer }) => { gl.setClearColor('#02060d', 1) } }

export interface GalaxySceneProps { onOpenAdmin: () => void; galaxy: Galaxy; index: number; selected: string | null; onSelect: (id: string | null) => void; onHover: (id: string | null) => void; onEnter: (id: string) => void; reduced: boolean; entering: boolean; tier: Tier }
export default function GalaxyScene({ onOpenAdmin, galaxy, index, selected, onSelect, onHover, onEnter, reduced, entering, tier }: GalaxySceneProps) {
  const T = TIERS[tier], lowPower = tier !== 'high', dpr = useGovernedDpr(T.dpr)
  useLayoutEffect(() => { spriteCap.value = T.sprite; spriteNear.value = T.near; dof.max.value = T.dof }, [T])      // tier-wide render budget (shared uniforms)
  const targets = useRef(new Map<string, THREE.Object3D>())
  const color = useMemo(() => new THREE.Color(galaxy.color), [galaxy.color]), sun = useMemo(() => color.clone().lerp(new THREE.Color('#fff4e4'), 0.7), [color]), n = galaxy.planets.length
  const second = useMemo(() => '#' + color.clone().offsetHSL(0.22, -0.1, -0.05).getHexString(), [color])
  const deep = useMemo(() => [galaxy.color, second, '#8fb4ff'], [galaxy.color, second])
  return (
    <Canvas dpr={dpr} onCreated={CANVAS.onCreated} style={CANVAS.style} camera={CANVAS.camera} onPointerMissed={() => onSelect(null)}
      gl={CANVAS.gl} aria-label={`3D orbital view of ${galaxy.title}. The planet index lists every planet.`}>
      <Nebula a={galaxy.color} b={second} seed={index * 5.3 + 1.1} amount={0.2} reduced={reduced} />
      <Stars radius={90} depth={50} count={Math.round((reduced ? 0.4 : 1) * 3500 * T.stars)} factor={3} saturation={0.2} fade speed={reduced ? 0 : 0.35} />
      <DeepField colors={deep} reduced={reduced} /><HostGalaxy galaxy={galaxy} index={index} pts={T.points} reduced={reduced} />
      <Star color={color} reduced={reduced} onOpenAdmin={onOpenAdmin} />
      {galaxy.planets.map((p, i) => <PlanetBody key={p.id} planet={p} index={i} gIndex={index} orbit={orbitFor(i, n)} galaxyColor={color} sun={sun} selected={selected === p.id} reduced={reduced} lowPower={lowPower} fx={T.planetFx} oct={T.oct} onSelect={onSelect} onEnter={onEnter} onHover={onHover} targets={targets} />)}
      <OrbitControls makeDefault enablePan={false} minDistance={entering ? 0.15 : 2.5} maxDistance={40} enableDamping dampingFactor={0.06} rotateSpeed={0.55} zoomSpeed={0.6} />
      <CameraRig targets={targets} selected={selected} focus={entering ? 0.7 : 3.4} home={14} intro={!reduced} speed={entering ? 4.2 : 3} warp={entering} />
      <Stability /><FrameMonitor scene="galaxy" /><DebugProbe targets={targets} />
      <Prewarm tier={tier} />
    </Canvas>
  )
}

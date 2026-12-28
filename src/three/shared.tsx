import { useCallback, useEffect, useMemo, useRef, MutableRefObject } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { heartbeat, HOVER_SCALE } from './heartbeat'
import { dof } from './cosmos'

/** Smoothed hover state: scale (with heartbeat), glow opacity and ring opacity. */
export function usePulse(hovered: boolean, reduced: boolean) {
  const st = useRef({ t: 0, s: 1, glow: 0.16, ring: 0 })
  return useCallback((dt: number, rest = 1) => {
    const o = st.current
    o.t = hovered ? o.t + dt : 0
    const beat = hovered && !reduced ? heartbeat(o.t) : 0
    o.s += ((hovered ? HOVER_SCALE : rest) + beat - o.s) * (1 - Math.exp(-dt * (hovered ? 16 : 8)))
    o.glow += ((hovered ? 0.55 + beat * 2 : 0.16) - o.glow) * (1 - Math.exp(-dt * 8))
    o.ring += ((hovered ? 0.9 : 0) - o.ring) * (1 - Math.exp(-dt * 8))
    return o
  }, [hovered, reduced])
}

/**
 * Cinematic camera. Eases toward a selected object (or home), pulls back automatically on portrait screens,
 * drives the depth-of-field focus (everything away from the selected body softens) and widens the lens during a dive.
 */
export function CameraRig({ targets, selected, focus, home, intro = false, speed = 3, warp = false, fitMax = 1.9, onTransitionComplete }: { targets: MutableRefObject<Map<string, THREE.Object3D>>; selected: string | null; focus: number; home: number; intro?: boolean; speed?: number; warp?: boolean; fitMax?: number; onTransitionComplete?: () => void }) {
  const controls = useThree(s => s.controls) as unknown as { target: THREE.Vector3; update: () => void } | null
  const camera = useThree(s => s.camera) as THREE.PerspectiveCamera, aspect = useThree(s => s.size.width / s.size.height)
  const fit = aspect < 1.2 ? Math.min(fitMax, 1.2 / aspect) : 1          // portrait / narrow: move back so scenes still fit
  const back = useRef(intro ? 3.6 : 0), completed = useRef(false)
  const onComplete = useRef(onTransitionComplete); onComplete.current = onTransitionComplete
  useEffect(() => { completed.current = false }, [warp, selected])
  const v = useMemo(() => new THREE.Vector3(), []), d = useMemo(() => new THREE.Vector3(), []), zero = useMemo(() => new THREE.Vector3(), [])
  useEffect(() => { if (!selected) back.current = 1.8 }, [selected])
  useEffect(() => { dof.amount.value = 0; dof.focus.value = 10; return () => { dof.amount.value = 0; dof.focus.value = 10 } }, [])
  useFrame((_, dt) => {
    if (!controls) return
    const k = 1 - Math.exp(-dt * speed)
    const move = (to: THREE.Vector3, dist: number) => {
      controls.target.lerp(to, k); d.copy(camera.position).sub(controls.target)
      d.setLength(THREE.MathUtils.lerp(d.length(), dist, k)); camera.position.copy(controls.target).add(d); controls.update()
    }
    let dofGoal = 0
    if (selected) { const o = targets.current.get(selected); if (o) { o.getWorldPosition(v); move(v, focus * (warp ? 1 : 1 + (fit - 1) * 0.7)); dof.focus.value = Math.max(0.3, camera.position.distanceTo(controls.target)); dofGoal = warp ? 1 : 0.8 } }
    else if (back.current > 0) { back.current -= dt; move(zero, home * fit) }
    if (warp && selected && !completed.current && camera.position.distanceTo(controls.target) <= focus * 1.12) { completed.current = true; onComplete.current?.() }
    dof.amount.value += (dofGoal * dof.max.value - dof.amount.value) * (1 - Math.exp(-dt * 4))
    const fov = warp ? 76 : 50; if (Math.abs(camera.fov - fov) > 0.05) { camera.fov += (fov - camera.fov) * (1 - Math.exp(-dt * 2.5)); camera.updateProjectionMatrix() }
  })
  return null
}

/**
 * Keyboard exploration: arrow keys orbit, +/- zoom, matching the mouse / touch gestures.
 * Runs alongside OrbitControls and ignores keys typed into form fields or focused controls.
 */
export function KeyboardFlight({ minDistance = 4, maxDistance = 70, step = 0.14, zoom = 1.12 }: { minDistance?: number; maxDistance?: number; step?: number; zoom?: number }) {
  const camera = useThree(s => s.camera) as THREE.PerspectiveCamera
  const controls = useThree(s => s.controls) as unknown as { target: THREE.Vector3; update: () => void } | null
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!controls || e.defaultPrevented || e.repeat || e.metaKey || e.ctrlKey || e.altKey) return
      const t = e.target as HTMLElement | null
      if (t?.closest('input,textarea,select,[contenteditable="true"],button,a,[role="button"]')) return
      const key = e.key
      if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', '+', '=', '-', '_'].includes(key)) return
      e.preventDefault()
      const offset = camera.position.clone().sub(controls.target), sph = new THREE.Spherical().setFromVector3(offset)
      if (key === 'ArrowLeft') sph.theta -= step
      else if (key === 'ArrowRight') sph.theta += step
      else if (key === 'ArrowUp') sph.phi = Math.max(0.16, sph.phi - step * 0.65)
      else if (key === 'ArrowDown') sph.phi = Math.min(Math.PI - 0.16, sph.phi + step * 0.65)
      else if (key === '+' || key === '=') sph.radius = Math.max(minDistance, sph.radius / zoom)
      else sph.radius = Math.min(maxDistance, sph.radius * zoom)
      offset.setFromSpherical(sph)
      camera.position.copy(controls.target).add(offset)
      controls.update()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [camera, controls, minDistance, maxDistance, step, zoom])
  return null
}

/** Debug probe (only active when localStorage 'nl-debug' is set): lets automated tests find an object's screen position. */
export function DebugProbe({ targets }: { targets: MutableRefObject<Map<string, THREE.Object3D>> }) {
  const { camera, size, gl, scene } = useThree()
  useEffect(() => {
    if (!localStorage.getItem('nl-debug')) return
    // fill budget: total pixel area of all additive sprites this frame (same maths as the vertex shader), as a multiple of the screen area
    ;(window as unknown as Record<string, unknown>).__gl = gl
    ;(window as unknown as Record<string, unknown>).__fill = () => {
      const v = new THREE.Vector3(), pr = gl.getPixelRatio(), W = gl.domElement.width * gl.domElement.height; let area = 0, pts = 0, maxPx = 0
      scene.updateMatrixWorld(true)
      scene.traverse(o => { const pt = o as THREE.Points, m = pt.material as THREE.ShaderMaterial; if (!pt.isPoints || !m?.uniforms?.uPx) return
        const pos = pt.geometry.getAttribute('position'), sz = pt.geometry.getAttribute('aSize'), u = m.uniforms, focus = u.uFocus.value as number, dd = u.uDof.value as number
        for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i).applyMatrix4(pt.matrixWorld).applyMatrix4(camera.matrixWorldInverse); const dist = Math.max(-v.z, 0.1); if (v.z > 0) continue
          const blur = dd * Math.min(2, Math.abs(dist - focus) / Math.max(focus, 0.5)) * 0.4, d = Math.min(u.uCap.value as number, Math.max(1, sz.getX(i) * (1 + blur) * (u.uPx.value as number) / Math.max(dist, u.uNear.value as number))); area += Math.PI / 4 * d * d; pts++; if (d > maxPx) maxPx = d } })
      return { overdraw: +(area / W).toFixed(1), megaPixels: +(area / 1e6).toFixed(2), sprites: pts, maxSpritePx: +maxPx.toFixed(0), screenMP: +(W / 1e6).toFixed(2), dpr: pr }
    }
    ;(window as unknown as Record<string, unknown>).__info = () => {
      let cap: number | null = null, baked = false
      scene.traverse(o => { const m = (o as THREE.Mesh).material as THREE.Material & { uniforms?: Record<string, { value: number }>; map?: unknown }
        if (m?.uniforms?.uCap && cap === null) cap = m.uniforms.uCap.value; if (o.renderOrder === -10 && m?.type === 'MeshBasicMaterial' && m.map) baked = true })
      return { geometries: gl.info.memory.geometries, textures: gl.info.memory.textures, programs: gl.info.programs?.length ?? 0, dpr: gl.getPixelRatio(), spriteCap: cap, nebulaBaked: baked, calls: gl.info.render.calls, points: gl.info.render.points, tris: gl.info.render.triangles }
    }
    ;(window as unknown as Record<string, unknown>).__probe = (id: string) => {
      const o = targets.current.get(id); if (!o) return null
      const p = o.getWorldPosition(new THREE.Vector3()).project(camera); return { x: (p.x * 0.5 + 0.5) * size.width, y: (-p.y * 0.5 + 0.5) * size.height }
    }
  }, [camera, size, targets, gl, scene])
  return null
}

export { announce } from './light'

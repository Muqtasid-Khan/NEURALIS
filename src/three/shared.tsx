import { useCallback, useEffect, useMemo, useRef, MutableRefObject } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { heartbeat, HOVER_SCALE } from './heartbeat'
import { rng } from '../ml/core'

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

/** Procedural banded planet surface (no image downloads). */
export function planetTexture(color: THREE.Color, seed: number) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 128
  const g = c.getContext('2d')!, r = rng(seed * 977 + 13), hsl = { h: 0, s: 0, l: 0 }; color.getHSL(hsl)
  g.fillStyle = `hsl(${hsl.h * 360},${55 + r() * 20}%,${28 + r() * 10}%)`; g.fillRect(0, 0, 256, 128)
  for (let i = 0; i < 70; i++) {
    g.fillStyle = `hsla(${(hsl.h + (r() - 0.5) * 0.12) * 360},${40 + r() * 40}%,${25 + r() * 40}%,${0.1 + r() * 0.25})`
    const y = r() * 128, h = 2 + r() * 14
    g.beginPath(); g.ellipse(r() * 256, y, 20 + r() * 90, h, 0, 0, Math.PI * 2); g.fill()
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t
}

/** Eases the camera toward a selected object (or home), without fighting manual zoom afterwards. */
export function CameraRig({ targets, selected, focus, home, intro = false, speed = 3 }: { targets: MutableRefObject<Map<string, THREE.Object3D>>; selected: string | null; focus: number; home: number; intro?: boolean; speed?: number }) {
  const controls = useThree(s => s.controls) as unknown as { target: THREE.Vector3; update: () => void } | null
  const camera = useThree(s => s.camera)
  const back = useRef(intro ? 3.6 : 0)
  const v = useMemo(() => new THREE.Vector3(), []), d = useMemo(() => new THREE.Vector3(), []), zero = useMemo(() => new THREE.Vector3(), [])
  useEffect(() => { if (!selected) back.current = 1.8 }, [selected])
  useFrame((_, dt) => {
    if (!controls) return
    const k = 1 - Math.exp(-dt * speed)
    const move = (to: THREE.Vector3, dist: number) => {
      controls.target.lerp(to, k); d.copy(camera.position).sub(controls.target)
      d.setLength(THREE.MathUtils.lerp(d.length(), dist, k)); camera.position.copy(controls.target).add(d); controls.update()
    }
    if (selected) { const o = targets.current.get(selected); if (o) { o.getWorldPosition(v); move(v, focus) } }
    else if (back.current > 0) { back.current -= dt; move(zero, home) }
  })
  return null
}

export { announce } from './light'

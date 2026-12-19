import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { GL_EVENT, GlState } from './light'
import { reportContextLoss, reportSlow } from '../state/quality'

/**
 * Keeps the renderer alive and the frame rate steady (mounted once inside every Canvas).
 * 1. WebGL context loss is intercepted (preventDefault, so the browser may restore it) and reported to SceneHost,
 *    which shows an explanation instead of a silent blank stage and remounts the canvas if no restore arrives.
 *    After a loss the pixel ratio is cut, because a GPU reset is usually the result of overload.
 * 2. A small frame-time governor lowers the pixel ratio when the scene runs below ~30 fps and raises it again
 *    after sustained headroom, so heavy shaders degrade resolution gracefully instead of stalling the GPU.
 * 3. One quality chain, no competing systems: the governor works INSIDE the current graphics tier (maxDpr comes from the tier),
 *    a context loss steps the tier down (state/quality), and if the governor is pinned at minimum resolution and the scene is
 *    still slow, it asks for a lower tier too. All of it flows through the single listener/loop below.
 */
export function Stability({ maxDpr, minDpr = 0.6 }: { maxDpr: number; minDpr?: number }) {
  const gl = useThree(s => s.gl), get = useThree(s => s.get), setDpr = useThree(s => s.setDpr), invalidate = useThree(s => s.invalidate)
  const dpr = useRef(Math.min(window.devicePixelRatio || 1, maxDpr)), win = useRef({ t: 0, n: 0, calm: 0, stuck: 0 })
  const apply = (v: number) => { dpr.current = Math.max(minDpr, Math.min(maxDpr, v)); setDpr(dpr.current) }
  useEffect(() => {
    const el = gl.domElement, send = (d: GlState) => window.dispatchEvent(new CustomEvent(GL_EVENT, { detail: d }))
    const lost = (e: Event) => { e.preventDefault(); reportContextLoss(); send('lost') }
    const restored = () => { apply(dpr.current * 0.75); send('restored'); invalidate() }
    el.addEventListener('webglcontextlost', lost, false); el.addEventListener('webglcontextrestored', restored, false)
    return () => { el.removeEventListener('webglcontextlost', lost); el.removeEventListener('webglcontextrestored', restored) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gl, invalidate])
  // the tier changed: honour its new resolution ceiling immediately
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { if (dpr.current > maxDpr) apply(maxDpr) }, [maxDpr])
  useFrame((_, dt) => {
    if (Math.abs(get().viewport.dpr - dpr.current) > 0.01) setDpr(dpr.current)   // R3F re-applies the Canvas dpr prop whenever the parent re-renders; keep the governed value
    if (document.hidden) { win.current = { t: 0, n: 0, calm: 0, stuck: 0 }; return }
    const w = win.current; w.t += Math.min(dt, 0.5); w.n++
    if (w.t < 1) return
    const avg = w.t / w.n; w.t = 0; w.n = 0
    if (avg > 1 / 30) {
      w.calm = 0
      if (dpr.current > minDpr + 0.01) { w.stuck = 0; apply(dpr.current * 0.85) }
      else if (++w.stuck >= 6 && reportSlow()) w.stuck = 0               // pinned at minimum resolution for ~6 s and still slow: lower the tier
    }
    else if (avg < 1 / 50 && dpr.current < maxDpr) { if (++w.calm >= 5) { w.calm = 0; apply(dpr.current * 1.1) } }
    else { w.calm = 0; w.stuck = 0 }
  })
  return null
}

import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { GL_EVENT, GlState } from './light'
import { reportContextLoss, reportSlow } from '../state/quality'
import { DPR_FLOOR, getGoverned, setGovernedDpr } from '../state/governor'
import { diag } from '../state/diagnostics'

/**
 * Keeps the renderer alive and the frame rate steady (mounted once inside every Canvas). ONE listener, ONE frame loop, ONE quality chain:
 * 1. WebGL context loss is intercepted (preventDefault, so the browser may restore it), reported to the tier system (which steps down one tier)
 *    and to SceneHost, which explains it on screen and rebuilds the canvas if no restore arrives. After a restore the pixel ratio is cut 25%.
 * 2. A frame-time governor lowers the pixel ratio when the scene runs below ~30 fps and raises it again after sustained headroom.
 *    It only writes to state/governor.ts; the scene hands that number to <Canvas dpr>, so the renderer is resized exactly once per decision.
 *    (Previously it called setDpr itself while the Canvas prop said something else: every hover re-render made R3F reset the pixel ratio and
 *    the governor undo it a frame later, reallocating the drawing buffer ~10x per hover.)
 * 3. If the governor is pinned at the floor and the scene is still slow, it asks for a lower tier. Adaptation is damped: no decisions during a
 *    grace period after start-up, a tier change or a context restore (those cause their own hitches), and no upward step for 30 s after a downward one.
 */
export function Stability() {
  const gl = useThree(s => s.gl), invalidate = useThree(s => s.invalidate)
  const win = useRef({ t: 0, n: 0, calm: 0, stuck: 0 }), grace = useRef(performance.now() + 4000), noRaise = useRef(0), ceil = useRef(getGoverned().ceiling)
  useEffect(() => {
    const el = gl.domElement, send = (d: GlState) => window.dispatchEvent(new CustomEvent(GL_EVENT, { detail: d }))
    const lost = (e: Event) => { e.preventDefault(); diag('gl-context-lost'); reportContextLoss(); send('lost') }
    const restored = () => { grace.current = performance.now() + 8000; setGovernedDpr(getGoverned().dpr * 0.75, 'context-restored'); diag('gl-context-restored'); send('restored'); invalidate() }
    el.addEventListener('webglcontextlost', lost, false); el.addEventListener('webglcontextrestored', restored, false)
    return () => { el.removeEventListener('webglcontextlost', lost); el.removeEventListener('webglcontextrestored', restored) }
  }, [gl, invalidate])
  useFrame((_, dt) => {
    const g = getGoverned(), now = performance.now(), floor = Math.min(DPR_FLOOR, g.ceiling) + 0.01
    if (g.ceiling !== ceil.current) { ceil.current = g.ceiling; grace.current = now + 15000; win.current = { t: 0, n: 0, calm: 0, stuck: 0 } }   // tier changed
    if (document.hidden) { win.current = { t: 0, n: 0, calm: 0, stuck: 0 }; return }
    const w = win.current; w.t += Math.min(dt, 0.5); w.n++
    if (w.t < 1) return
    const avg = w.t / w.n; w.t = 0; w.n = 0
    if (now < grace.current) { w.calm = 0; w.stuck = 0; return }
    if (avg > 1 / 30) {
      w.calm = 0
      if (g.dpr > floor) { w.stuck = 0; noRaise.current = now + 30000; setGovernedDpr(g.dpr * 0.85, `slow ${Math.round(1 / avg)}fps`) }
      else if (++w.stuck >= 6 && reportSlow()) { w.stuck = 0; noRaise.current = now + 30000 }          // pinned at the floor for ~6 s and still slow
    } else if (avg < 1 / 50 && g.dpr < g.ceiling && now > noRaise.current) { if (++w.calm >= 5) { w.calm = 0; setGovernedDpr(g.dpr * 1.1, 'headroom') } }
    else { w.calm = 0; w.stuck = 0 }
  })
  return null
}

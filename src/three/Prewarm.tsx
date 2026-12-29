import { useEffect, useRef } from 'react'
import { useThree } from '@react-three/fiber'
import { GL_EVENT } from './light'
import { diag } from '../state/diagnostics'
/**
 * Compile every shader program up front (mounted once inside every Canvas, last). three.js only compiles a material when it is first drawn, so objects that
 * start hidden (the selection reticle) or materials created by a tier change were compiled in the middle of an interaction: a multi-hundred-millisecond
 * hitch (far worse through ANGLE/D3D on Windows) and a prime trigger for GPU-watchdog context loss. renderer.compile() traverses hidden objects too;
 * compileAsync uses KHR_parallel_shader_compile when available so it does not block the frame loop. Re-run after a tier change and after a context restore.
 */
export function Prewarm({ tier }: { tier: string }) {
  const gl = useThree(s => s.gl), scene = useThree(s => s.scene), camera = useThree(s => s.camera), setFrameloop = useThree(s => s.setFrameloop)
  const first = useRef(true)
  useEffect(() => {
    let dead = false
    const run = (why: string) => {
      const t0 = performance.now(), before = gl.info.programs?.length ?? 0
      return gl.compileAsync(scene, camera).then(() => { if (!dead) diag('prewarm', { why, ms: Math.round(performance.now() - t0), programs: [before, gl.info.programs?.length ?? 0] }) }).catch(e => diag('prewarm-failed', { why, msg: String(e).slice(0, 160) }))
    }
    // First mount only: hold drawing until the programs are linked. Drawing earlier makes the browser wait for the driver on the
    // main thread, freezing input. The timeout guarantees the scene always starts.
    const gate = first.current; first.current = false
    let timer = 0
    const resume = () => { window.clearTimeout(timer); setFrameloop('always') }
    if (gate) { setFrameloop('never'); timer = window.setTimeout(resume, 3000) }
    void run('mount/tier').then(() => { if (gate && !dead) resume() })
    const onGl = (e: Event) => { if ((e as CustomEvent).detail === 'restored') run('context-restored') }
    window.addEventListener(GL_EVENT, onGl); return () => { dead = true; if (gate) { resume(); first.current = true } window.removeEventListener(GL_EVENT, onGl) }
  }, [gl, scene, camera, tier, setFrameloop])
  return null
}

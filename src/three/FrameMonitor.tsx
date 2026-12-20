import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { bump, diag, setGauge } from '../state/diagnostics'
import { getQuality } from '../state/quality'
import { getGoverned } from '../state/governor'
import { dof, spriteCap } from './cosmos'

/**
 * Permanent, cheap diagnostics (mounted once inside every Canvas, next to Stability). It answers "were we rendering, and what did the scene look like?"
 * - renderer-init / renderer-dispose: canvas lifecycle, GPU name, max point size, tier
 * - shader-error: any program that fails to compile or link (with the driver's log)
 * - empty-render: 8+ consecutive frames in which NOTHING was drawn (the scene exists but is invisible), with a snapshot of camera, visibility and render budget
 * - stall / stall-end: the frame loop stopped delivering frames for >1.5 s while the page was visible
 * - long-frame: single frames >250 ms (rate-limited)
 * - canvas-resize: drawing-buffer reallocations (each one clears the canvas and churns GPU memory)
 */
export function FrameMonitor({ scene }: { scene: 'universe' | 'galaxy' }) {
  const gl = useThree(s => s.gl), three = useThree(s => s.scene), camera = useThree(s => s.camera)
  const s = useRef({ last: performance.now(), empty: 0, emptyOpen: false, stallOpen: false, frames: 0, w: 0, h: 0, pr: 0, fpsT: performance.now(), fpsN: 0 })
  const snapshot = () => {
    let total = 0, visible = 0, points = 0, meshes = 0; three.traverse(o => { total++; if (o.visible) visible++; if ((o as THREE.Points).isPoints) points++; if ((o as THREE.Mesh).isMesh) meshes++ })
    const r = gl.info.render, p = camera.position, cam = camera as THREE.PerspectiveCamera
    return { scene, cam: [p.x, p.y, p.z].map(v => +v.toFixed(1)), fov: cam.fov, near: cam.near, far: cam.far, objects: { total, visible, points, meshes }, lastFrame: { calls: r.calls, points: r.points, tris: r.triangles },
      tier: getQuality().tier, dpr: getGoverned().dpr, spriteCap: spriteCap.value, dof: [+dof.amount.value.toFixed(2), +dof.focus.value.toFixed(1)], ctxLost: gl.getContext().isContextLost(), hidden: document.hidden }
  }
  useEffect(() => {
    const ctx = gl.getContext() as WebGL2RenderingContext, ext = ctx.getExtension('WEBGL_debug_renderer_info'), st = s.current
    diag('renderer-init', { scene, gpu: ext ? ctx.getParameter(ext.UNMASKED_RENDERER_WEBGL) : 'n/a', pointSize: Array.from(ctx.getParameter(ctx.ALIASED_POINT_SIZE_RANGE) as Float32Array), maxTex: ctx.getParameter(ctx.MAX_TEXTURE_SIZE), dpr: gl.getPixelRatio(), tier: getQuality().tier })
    gl.debug.onShaderError = (g, program) => diag('shader-error', { scene, log: String(g.getProgramInfoLog(program)).slice(0, 300) })
    const iv = window.setInterval(() => {
      if (!document.hidden && !ctx.isContextLost() && performance.now() - st.last > 1500 && !st.stallOpen) { st.stallOpen = true; diag('stall', { gapMs: Math.round(performance.now() - st.last), ...snapshot() }) }
    }, 1000)
    return () => { window.clearInterval(iv); diag('renderer-dispose', { scene, frames: st.frames }) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gl])
  useFrame((_, dt) => {
    const st = s.current, now = performance.now(), gap = now - st.last; st.last = now; st.frames++; st.fpsN++
    if (st.stallOpen) { st.stallOpen = false; diag('stall-end', { gapMs: Math.round(gap) }) }
    if (dt > 0.25) diag('long-frame', { ms: Math.round(dt * 1000), scene }, 1000)
    const r = gl.info.render      // totals of the PREVIOUS frame (autoReset happens at the start of render())
    if (r.calls === 0 && st.frames > 5 && !document.hidden && !gl.getContext().isContextLost()) { if (++st.empty === 8 && !st.emptyOpen) { st.emptyOpen = true; diag('empty-render', snapshot()) } }
    else { if (st.emptyOpen) { st.emptyOpen = false; diag('empty-render-end', { frames: st.empty }) } st.empty = 0 }
    const c = gl.domElement, pr = gl.getPixelRatio()
    if (pr !== st.pr || c.width !== st.w || c.height !== st.h) { if (st.pr) { bump('canvas-resize'); diag('canvas-resize', { w: c.width, h: c.height, dpr: pr }, 500) } st.pr = pr; st.w = c.width; st.h = c.height }
    if (now - st.fpsT >= 1000) { setGauge('fps', Math.round(st.fpsN * 1000 / (now - st.fpsT))); setGauge('drawCalls', r.calls); setGauge('points', r.points); setGauge('geometries', gl.info.memory.geometries); setGauge('textures', gl.info.memory.textures); st.fpsT = now; st.fpsN = 0 }
  })
  return null
}

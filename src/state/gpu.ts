import { diag } from './diagnostics'
export interface GpuInfo { supported: boolean; renderer: string }
let cached: GpuInfo | null = null
/**
 * Probe the GPU ONCE per page load and release the probe context immediately.
 * (hasWebGL() used to create a new canvas and a new live WebGL context on every call, and it is called while rendering pages that re-render on every
 *  hover, selection, resolution and tier change. Dozens of leaked contexts blocked the main thread and exceeded Chrome's ~16-context limit, at which point
 *  the browser destroys the OLDEST context: the scene's own. That was the "graphics vanish, then come back" bug.)
 */
export function probeGpu(): GpuInfo {
  if (cached) return cached
  let info: GpuInfo = { supported: false, renderer: 'none' }
  try {
    const gl = (document.createElement('canvas').getContext('webgl2') || document.createElement('canvas').getContext('webgl')) as WebGLRenderingContext | null
    if (gl) {
      const ext = gl.getExtension('WEBGL_debug_renderer_info')
      info = { supported: true, renderer: String(ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)) }
      gl.getExtension('WEBGL_lose_context')?.loseContext()
    }
  } catch { info = { supported: false, renderer: 'unknown' } }
  cached = info; diag('gpu-probe', { supported: info.supported, renderer: info.renderer }); return info
}
export const hasWebGL = () => probeGpu().supported
export const resetGpuProbeForTests = () => { cached = null }

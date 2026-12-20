import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { hasWebGL, probeGpu, resetGpuProbeForTests } from './gpu'
describe('GPU probe', () => {
  let contexts = 0, lost = 0
  beforeEach(() => {
    contexts = 0; lost = 0; resetGpuProbeForTests()
    const gl = { getExtension: (n: string) => n === 'WEBGL_lose_context' ? { loseContext: () => { lost++ } } : n === 'WEBGL_debug_renderer_info' ? { UNMASKED_RENDERER_WEBGL: 1 } : null, getParameter: () => 'Test GPU', RENDERER: 2 }
    vi.stubGlobal('document', { createElement: () => ({ getContext: () => { contexts++; return gl } }) })
    vi.stubGlobal('performance', { now: () => 0 }); vi.stubGlobal('location', { search: '', hash: '' }); vi.stubGlobal('navigator', { userAgent: 'test' })
  })
  afterEach(() => vi.unstubAllGlobals())
  it('creates at most ONE WebGL context no matter how often it is called (regression: it used to leak one per render)', () => {
    for (let i = 0; i < 500; i++) hasWebGL()
    expect(contexts).toBe(1)
  })
  it('releases the probe context immediately', () => { probeGpu(); expect(lost).toBe(1) })
  it('reports the renderer and support', () => { expect(probeGpu()).toEqual({ supported: true, renderer: 'Test GPU' }) })
})

import { ReactNode, Suspense, useEffect, useState } from 'react'
import { hasWebGL } from '../state/prefs'
import { GL_EVENT, GlState, SceneBoundary } from '../three/light'
// Full-stage lazy 3D scene with loading, error and graphics-recovery fallbacks. Pages decide what to render when WebGL is missing (see hasWebGL).
export default function SceneHost({ children }: { children: ReactNode }) {
  const [lost, setLost] = useState(false), [epoch, setEpoch] = useState(0)
  useEffect(() => {
    const on = (e: Event) => setLost((e as CustomEvent<GlState>).detail === 'lost')
    window.addEventListener(GL_EVENT, on); return () => window.removeEventListener(GL_EVENT, on)
  }, [])
  // If the browser does not hand the context back within a few seconds, rebuild the canvas from scratch.
  useEffect(() => { if (!lost) return; const t = setTimeout(() => { setLost(false); setEpoch(n => n + 1) }, 3500); return () => clearTimeout(t) }, [lost])
  const note = (t: string) => <div className="absolute inset-0 grid place-items-center text-sm p-6 text-center hud-text" style={{ color: 'var(--muted)' }}>{t}</div>
  if (!hasWebGL()) return note('3D view unavailable on this device.')
  return <SceneBoundary fallback={note('The 3D view failed to load. Use the index (top right) to navigate.')}>
    <div className="absolute inset-0" key={epoch}><Suspense fallback={<div className="absolute inset-0 grid place-items-center text-xs tracking-[.3em] uppercase hud-text" style={{ color: 'var(--muted)' }}>Entering the universe…</div>}>{children}</Suspense></div>
    {lost && <div className="absolute inset-0 z-20 grid place-items-center text-xs tracking-[.25em] uppercase hud-text pointer-events-none" style={{ color: 'var(--muted)' }} role="status">Graphics interrupted · switching to a lighter mode…</div>}
  </SceneBoundary>
}

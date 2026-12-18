import { ReactNode, Suspense } from 'react'
import { hasWebGL } from '../state/prefs'
import { SceneBoundary } from '../three/light'
// Full-stage lazy 3D scene with loading and error fallbacks. Pages decide what to render when WebGL is missing (see hasWebGL).
export default function SceneHost({ children }: { children: ReactNode }) {
  const note = (t: string) => <div className="absolute inset-0 grid place-items-center text-sm p-6 text-center hud-text" style={{ color: 'var(--muted)' }}>{t}</div>
  if (!hasWebGL()) return note('3D view unavailable on this device.')
  return <SceneBoundary fallback={note('The 3D view failed to load. Use the index (top right) to navigate.')}>
    <div className="absolute inset-0"><Suspense fallback={<div className="absolute inset-0 grid place-items-center text-xs tracking-[.3em] uppercase hud-text" style={{ color: 'var(--muted)' }}>Entering the universe…</div>}>{children}</Suspense></div>
  </SceneBoundary>
}

import { ReactNode, Suspense } from 'react'
import { hasWebGL } from '../state/prefs'
import { SceneBoundary } from '../three/light'
// Lazy 3D scene with loading, no-WebGL and error fallbacks. The accessible list always lives next to it on the page.
export default function SceneHost({ children }: { children: ReactNode }) {
  const note = (t: string) => <div className="scene-wrap grid place-items-center text-sm p-6 text-center" style={{ color: 'var(--muted)' }}>{t}</div>
  if (!hasWebGL()) return note('3D view unavailable: WebGL is not supported on this device. Use the list below to navigate.')
  return <SceneBoundary fallback={note('The 3D view failed to load. Use the list below to navigate.')}>
    <div className="scene-wrap"><Suspense fallback={<div className="absolute inset-0 grid place-items-center text-sm" style={{ color: 'var(--muted)' }}>Loading 3D scene…</div>}>{children}</Suspense></div>
  </SceneBoundary>
}

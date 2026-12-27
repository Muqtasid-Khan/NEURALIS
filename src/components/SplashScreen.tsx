import { lazy, Suspense, useEffect, useState } from 'react'
import { SceneBoundary } from '../three/light'
import { hasWebGL, useReducedMotion } from '../state/prefs'
import { useQuality } from '../state/quality'

const SplashScene = lazy(() => import('../three/SplashScene'))
const KEY = 'noesitara-splash-seen'

function shouldShow() {
  try { return sessionStorage.getItem(KEY) !== '1' } catch { return true }
}

export default function SplashScreen() {
  const reduced = useReducedMotion()
  const { tier, failed } = useQuality()
  const [visible, setVisible] = useState(shouldShow)
  const [leaving, setLeaving] = useState(false)
  const canRender3D = hasWebGL() && !failed && tier !== 'light'

  const dismiss = () => {
    if (leaving) return
    try { sessionStorage.setItem(KEY, '1') } catch { /* storage unavailable */ }
    setLeaving(true)
    window.setTimeout(() => setVisible(false), reduced ? 0 : 620)
  }

  useEffect(() => {
    if (!visible) return
    const timer = window.setTimeout(dismiss, reduced ? 1100 : 3300)
    return () => window.clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, reduced])

  useEffect(() => {
    if (!visible) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') dismiss() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, leaving, reduced])

  if (!visible) return null
  return <div className={`ns-splash${leaving ? ' is-leaving' : ''}${reduced ? ' is-reduced' : ''}`} role="dialog" aria-modal="true" aria-label="NOESITARA opening sequence">
    <div className="ns-splash-sky" aria-hidden="true" />
    <div className={`ns-splash-stage${canRender3D ? ' has-webgl' : ''}`} aria-hidden="true">
      <div className="ns-splash-fallback">
        <svg viewBox="0 0 560 560" role="presentation">
          <defs>
            <radialGradient id="sp-core" cx="36%" cy="30%" r="72%"><stop offset="0%" stopColor="#f5e7cb" /><stop offset="24%" stopColor="#c9a66b" /><stop offset="62%" stopColor="#244a55" /><stop offset="100%" stopColor="#071018" /></radialGradient>
            <linearGradient id="sp-ring" x1="0" x2="1"><stop offset="0%" stopColor="#e3c48e" stopOpacity="0" /><stop offset="50%" stopColor="#e3c48e" stopOpacity=".9" /><stop offset="100%" stopColor="#e3c48e" stopOpacity="0" /></linearGradient>
          </defs>
          <circle cx="280" cy="280" r="152" fill="none" stroke="rgba(231,216,190,.12)" strokeWidth="1" />
          <ellipse cx="280" cy="280" rx="236" ry="78" fill="none" stroke="url(#sp-ring)" strokeWidth="1.4" transform="rotate(-22 280 280)" />
          <ellipse cx="280" cy="280" rx="198" ry="108" fill="none" stroke="rgba(143,201,191,.46)" strokeWidth="1" transform="rotate(42 280 280)" />
          <circle cx="280" cy="280" r="92" fill="url(#sp-core)" />
          <circle cx="280" cy="280" r="92" fill="none" stroke="rgba(231,216,190,.35)" strokeWidth="1" />
          <circle cx="280" cy="280" r="118" fill="none" stroke="rgba(143,201,191,.22)" strokeWidth="1" strokeDasharray="2 7" />
          <circle cx="486" cy="196" r="5" fill="#e3c48e" /><circle cx="96" cy="338" r="3.4" fill="#8fc9bf" />
          <circle cx="352" cy="80" r="1.6" fill="#eadcc4" /><circle cx="450" cy="430" r="1.4" fill="#eadcc4" /><circle cx="142" cy="118" r="1.2" fill="#eadcc4" />
        </svg>
      </div>
      {canRender3D && <SceneBoundary fallback={null}><Suspense fallback={null}><SplashScene /></Suspense></SceneBoundary>}
    </div>

    <header className="ns-splash-top">
      <img src="/noesitara-logo.svg?v=3" alt="NOESITARA" />
      <button type="button" className="ns-splash-skip" onClick={dismiss}>Skip intro <span aria-hidden="true">→</span></button>
    </header>

    <div className="ns-splash-copy">
      <p className="ns-splash-eyebrow">A UNIVERSE OF MATHEMATICAL KNOWLEDGE</p>
      <h1>NOESITARA</h1>
      <p className="ns-splash-sub">Enter a cosmos of definitions, derivations and living experiments.</p>
    </div>

    <div className="ns-splash-foot" aria-hidden="true">
      <span>97 planets</span><i /><span>10 galaxies</span><i /><span>one observatory</span>
    </div>
    <div className="ns-splash-progress" aria-hidden="true"><i /></div>
  </div>
}

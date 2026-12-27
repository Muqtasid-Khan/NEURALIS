import { useEffect, useRef, useState } from 'react'
import { useReducedMotion } from '../state/prefs'

const ORBITS = [
  { rx: 236, ry: 78, tilt: -22, color: '#e3c48e', dot: 5, period: '7s', sway: '11s' },
  { rx: 198, ry: 108, tilt: 42, color: '#8fc9bf', dot: 3.4, period: '5s', sway: '9s' }
]
const KEY = 'noesitara-splash-seen'

function shouldShow() {
  try { return sessionStorage.getItem(KEY) !== '1' } catch { return true }
}

export default function SplashScreen() {
  const reduced = useReducedMotion()
  const [visible, setVisible] = useState(shouldShow)
  const [leaving, setLeaving] = useState(false)
  const exit = useRef<number>()
  useEffect(() => () => window.clearTimeout(exit.current), [])

  const dismiss = () => {
    if (leaving) return
    try { sessionStorage.setItem(KEY, '1') } catch { /* storage unavailable */ }
    setLeaving(true)
    exit.current = window.setTimeout(() => setVisible(false), reduced ? 0 : 620)
  }

  useEffect(() => {
    if (!visible) return
    const timer = window.setTimeout(dismiss, reduced ? 1500 : 5400)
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

  const ring = (front: boolean) => ORBITS.map(o => <g key={o.rx} transform={`translate(280 280) rotate(${o.tilt})`}>
    {!reduced && <animateTransform attributeName="transform" type="rotate" additive="sum" values="0;7;0;-7;0" dur={o.sway} repeatCount="indefinite" />}
    <path d={front ? `M ${o.rx} 0 A ${o.rx} ${o.ry} 0 0 1 ${-o.rx} 0` : `M ${-o.rx} 0 A ${o.rx} ${o.ry} 0 0 1 ${o.rx} 0`} fill="none" stroke={o.color} strokeOpacity={front ? .75 : .35} strokeWidth="1.2" />
    <circle r={o.dot} fill={o.color} cx={reduced ? o.rx : 0} opacity={reduced && !front ? 0 : 1}>
      {!reduced && <animateMotion path={`M ${-o.rx} 0 A ${o.rx} ${o.ry} 0 0 1 ${o.rx} 0 A ${o.rx} ${o.ry} 0 0 1 ${-o.rx} 0`} dur={o.period} repeatCount="indefinite" />}
      {!reduced && <animate attributeName="opacity" values={front ? '0;1' : '1;0'} keyTimes="0;0.5" calcMode="discrete" dur={o.period} repeatCount="indefinite" />}
    </circle>
  </g>)

  if (!visible) return null
  return <div className={`ns-splash${leaving ? ' is-leaving' : ''}${reduced ? ' is-reduced' : ''}`} role="dialog" aria-modal="true" aria-label="NOESITARA opening sequence">
    <div className="ns-splash-sky" aria-hidden="true" />
    <div className="ns-splash-stage" aria-hidden="true">
      <div className="ns-splash-fallback">
        <svg viewBox="0 0 560 560" role="presentation">
          <defs>
            <radialGradient id="sp-core" cx="36%" cy="30%" r="72%"><stop offset="0%" stopColor="#f5e7cb" /><stop offset="24%" stopColor="#c9a66b" /><stop offset="62%" stopColor="#244a55" /><stop offset="100%" stopColor="#071018" /></radialGradient>
            <radialGradient id="sp-air"><stop offset="74%" stopColor="#8fc9bf" stopOpacity="0" /><stop offset="80%" stopColor="#8fc9bf" stopOpacity=".22" /><stop offset="100%" stopColor="#8fc9bf" stopOpacity="0" /></radialGradient>
            <clipPath id="sp-clip"><circle cx="280" cy="280" r="92" /></clipPath>
          </defs>
          <circle cx="280" cy="280" r="152" fill="none" stroke="rgba(231,216,190,.12)" />
          <circle cx="280" cy="280" r="118" fill="none" stroke="rgba(143,201,191,.22)" strokeDasharray="2 7" />
          {ring(false)}
          <circle cx="280" cy="280" r="118" fill="url(#sp-air)" />
          <circle cx="280" cy="280" r="92" fill="url(#sp-core)" />
          <g clipPath="url(#sp-clip)" fill="none" stroke="#f5e7cb" strokeOpacity=".09" strokeWidth=".8">
            {[-60, -30, 0, 30, 60].map(y => <ellipse key={y} cx="280" cy={280 + y} rx={Math.sqrt(92 * 92 - y * y)} ry="9" />)}
            {[0, 1, 2, 3].map(i => <ellipse key={i} cx="280" cy="280" rx={20 + i * 22} ry="92">{!reduced && <animate attributeName="rx" values="0;92;0" dur="9s" begin={`-${i * 2.25}s`} repeatCount="indefinite" />}</ellipse>)}
          </g>
          <circle cx="280" cy="280" r="92" fill="none" stroke="rgba(231,216,190,.35)" />
          {ring(true)}
          <circle cx="352" cy="80" r="1.6" fill="#eadcc4" /><circle cx="450" cy="430" r="1.4" fill="#eadcc4" /><circle cx="142" cy="118" r="1.2" fill="#eadcc4" />
        </svg>
      </div>
    </div>

    <header className="ns-splash-top">
      <img src="/noesitara-logo.svg?v=3" alt="NOESITARA" />
      <button type="button" className="ns-splash-skip" autoFocus onClick={dismiss}>Skip intro <span aria-hidden="true">→</span></button>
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

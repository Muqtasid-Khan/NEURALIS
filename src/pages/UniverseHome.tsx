import { lazy, useCallback, useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import SceneHost from '../components/SceneHost'
import Hud from '../components/Hud'
import { GALAXIES, galaxyById } from '../data/universe'
import { hasWebGL, isLowPower, useReducedMotion } from '../state/prefs'
import { TOPICS, GROUPS } from '../data/topics'
const UniverseScene = lazy(() => import('../three/UniverseScene'))

// The universe is the page: a full-screen scene, minimal chrome, contextual info on hover/selection, a dive into the chosen galaxy.
export default function UniverseHome() {
  const [sel, setSel] = useState<string | null>(null), [hov, setHov] = useState<string | null>(null), [entering, setEntering] = useState(false)
  const reduced = useReducedMotion(), nav = useNavigate(), timer = useRef(0), lowPower = useRef(isLowPower()).current
  useEffect(() => () => clearTimeout(timer.current), [])
  const enter = useCallback((id: string) => {
    if (reduced) { nav(`/galaxy/${id}`); return }
    setEntering(true); timer.current = window.setTimeout(() => nav(`/galaxy/${id}`), 1100)
  }, [reduced, nav])
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === 'Escape' && !entering) setSel(null); if (e.key === 'Enter' && sel && !entering && !(e.target instanceof HTMLButtonElement || e.target instanceof HTMLAnchorElement)) enter(sel) }; addEventListener('keydown', k); return () => removeEventListener('keydown', k) }, [sel, entering, enter])
  if (!hasWebGL()) return <ListHome />
  const shown = galaxyById(hov ?? sel ?? ''), chosen = sel === shown?.id
  return (
    <main className="stage" aria-label="NEURALIS universe">
      <SceneHost><UniverseScene selected={sel} onSelect={setSel} onHover={setHov} reduced={reduced} entering={entering} lowPower={lowPower} /></SceneHost>
      <Hud crumbs={<>Universe{shown ? <> › {shown.short}</> : null}</>} indexTitle="Galaxies" activeId={sel} onItem={id => setSel(id)} reduced={reduced}
        items={GALAXIES.map(g => ({ id: g.id, label: `${g.n}. ${g.short}`, color: g.color, note: `${g.planets.length}` }))} hint="Drag to look around · scroll to travel · select a galaxy" />
      <AnimatePresence mode="wait">{shown && !entering && (
        <motion.section key={shown.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: reduced ? 0 : 0.3 }}
          className="absolute left-6 bottom-6 z-10 max-w-sm pointer-events-auto info-fade" role="status" aria-live="polite">
          <div className="text-[11px] font-mono tracking-[.2em] uppercase" style={{ color: 'var(--muted)' }}>Galaxy {String(shown.n).padStart(2, '0')} · {shown.planets.length} planets · {shown.planets.filter(p => p.lab).length} labs live</div>
          <h2 className="font-display text-3xl mt-1 hud-text" style={{ color: shown.color }}>{shown.title}</h2>
          <p className="text-sm mt-1 hud-text">{shown.purpose}</p>
          {chosen ? <button onClick={() => enter(shown.id)} className="mt-3 px-4 py-2 rounded text-sm tracking-wide border hover:bg-white/10" style={{ borderColor: shown.color, color: '#F5F3EC' }}>Enter galaxy →</button>
            : <p className="text-xs mt-2 hud-text" style={{ color: 'var(--muted)' }}>Select to travel toward it</p>}
        </motion.section>)}</AnimatePresence>
      <p className="absolute right-5 bottom-4 z-10 text-[10px] font-mono hud-text" style={{ color: 'var(--muted)' }}>MATH 461 · CASPAM, BZU Multan · Muqtasid Khan</p>
      <Fade entering={entering} reduced={reduced} />
    </main>
  )
}
export function Fade({ entering, reduced }: { entering: boolean; reduced: boolean }) {
  return <motion.div aria-hidden className="absolute inset-0 z-20 pointer-events-none" style={{ background: '#02060d' }} initial={{ opacity: reduced ? 0 : 1 }} animate={{ opacity: entering ? 1 : 0 }} transition={{ duration: reduced ? 0 : entering ? 0.9 : 1.6, delay: entering ? 0.25 : 0.1 }} />
}

// Fallback for devices without WebGL: the same destinations as plain, accessible lists.
function ListHome() {
  return (
    <div>
      <header className="max-w-6xl mx-auto px-6 pt-12 pb-6">
        <h1 className="font-display text-5xl md:text-7xl leading-tight">NEURALIS</h1>
        <p className="font-display text-xl md:text-2xl mt-1" style={{ color: 'var(--muted)' }}>The Machine Learning Universe</p>
        <p className="mt-4 max-w-2xl" style={{ color: 'var(--muted)' }}>Ten galaxies covering the 19 topics of MATH 461. The 3D universe needs WebGL, which is unavailable here, so every galaxy is listed below.</p>
        <p className="mt-2 text-sm font-mono">Developed by Muqtasid Khan · BS Mathematics, Semester VII · CASPAM, Bahauddin Zakariya University, Multan</p>
      </header>
      <section className="max-w-6xl mx-auto px-6 py-6" aria-label="Galaxies"><ul className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">{GALAXIES.map(x => (
        <li key={x.id}><Link to={`/galaxy/${x.id}`} className="block glass p-4 h-full" style={{ borderColor: x.color + '66' }}>
          <div className="font-semibold" style={{ color: x.color }}>{x.n}. {x.title}</div><p className="text-sm mt-1" style={{ color: 'var(--muted)' }}>{x.purpose}</p></Link></li>))}</ul></section>
      <section className="max-w-6xl mx-auto px-6 pb-12 grid md:grid-cols-2 gap-8">{Object.entries(GROUPS).map(([k, label]) => (<div key={k}><h2 className="font-display text-xl mb-2">{label}</h2>
        <ul className="space-y-1 text-sm" style={{ color: 'var(--muted)' }}>{TOPICS.filter(t => t[0] === k).map(t => <li key={t[1]}>{t[1]}</li>)}</ul></div>))}</section>
      <footer className="max-w-6xl mx-auto px-6 pb-10 text-sm" style={{ color: 'var(--muted)' }}>MATH 461, Fundamentals of Machine Learning. Instructor: Prof. Dr. Imran Javaid. <Link className="underline" to="/readiness">Build status</Link></footer>
    </div>
  )
}

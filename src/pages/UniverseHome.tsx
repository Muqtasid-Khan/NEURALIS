import { lazy } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import SceneHost from '../components/SceneHost'
import Hud, { InfoPanel } from '../components/Hud'
import { GALAXIES, galaxyById } from '../data/universe'
import { hasWebGL, useReducedMotion } from '../state/prefs'
import { useQuality } from '../state/quality'
import { useExploration } from '../state/exploration'
import { TOPICS, GROUPS } from '../data/topics'
const UniverseScene = lazy(() => import('../three/UniverseScene'))

// The universe is the page: a full-screen scene, minimal chrome, contextual info on hover/selection, a dive into the chosen galaxy.
export default function UniverseHome() {
  const reduced = useReducedMotion(), nav = useNavigate(), { tier, failed } = useQuality()
  const ex = useExploration({ reduced, go: id => nav(`/galaxy/${id}`), back: () => {} })
  if (!hasWebGL() || failed) return <ListHome />
  const shown = galaxyById(ex.hovered ?? ex.selected ?? ''), chosen = ex.selected === shown?.id
  return (
    <main className="stage" aria-label="NOESITARA universe">
      <SceneHost><UniverseScene selected={ex.selected} onSelect={ex.select} onHover={ex.hover} onEnter={ex.enter} reduced={reduced} entering={ex.entering} tier={tier} /></SceneHost>
      <Hud crumbs={<>Universe{shown ? <> › {shown.short}</> : null}</>} indexTitle="Galaxies" activeId={ex.selected} onItem={id => ex.select(id)} reduced={reduced} back={{ label: 'Home', onClick: () => nav('/') }}
        items={GALAXIES.map(g => ({ id: g.id, label: `${g.n}. ${g.short}`, color: g.color, note: `${g.planets.length}` }))} hint="Drag or arrows to look · scroll or pinch to travel · tap a galaxy" />
      <AnimatePresence mode="wait">{shown && !ex.entering && (
        <InfoPanel id={shown.id} reduced={reduced} color={shown.color} title={shown.title} text={shown.purpose} chosen={chosen} action="Enter galaxy →" onAction={() => ex.enter(shown.id)} idle="Select to travel toward it"
          eyebrow={<>Galaxy {String(shown.n).padStart(2, '0')} · {shown.planets.length} planets · {shown.planets.filter(p => p.lab).length} labs live</>} />)}</AnimatePresence>
      <p className="hidden sm:block absolute right-5 bottom-4 z-10 text-[10px] font-mono hud-text" style={{ color: 'var(--muted)' }}>MATH 461 · CASPAM, BZU Multan · Muqtasid Khan</p>
      <Fade entering={ex.entering} reduced={reduced} />
    </main>
  )
}
export function Fade({ entering, reduced }: { entering: boolean; reduced: boolean }) {
  return <motion.div aria-hidden className="absolute inset-0 z-30 pointer-events-none" style={{ background: '#02060d' }} initial={{ opacity: reduced ? 0 : 1 }} animate={{ opacity: entering ? 1 : 0 }} transition={{ duration: reduced ? 0 : entering ? 0.9 : 1.6, delay: entering ? 0.25 : 0.1 }} />
}

// Fallback for devices without WebGL: the same destinations as plain, accessible lists.
function ListHome() {
  return (
    <div>
      <header className="max-w-6xl mx-auto px-4 sm:px-6 pt-10 sm:pt-12 pb-6">
        <h1 className="font-display text-4xl sm:text-5xl md:text-7xl leading-tight">NOESITARA</h1>
        <p className="font-display text-lg sm:text-xl md:text-2xl mt-1" style={{ color: 'var(--muted)' }}>The Machine Learning Universe</p>
        <p className="mt-4 max-w-2xl" style={{ color: 'var(--muted)' }}>Ten galaxies covering the 19 topics of MATH 461. The 3D universe could not run on this device's graphics, so all {GALAXIES.reduce((total, galaxy) => total + galaxy.planets.length, 0)} registered planets are available through the galaxy list below.</p>
        <p className="mt-2 text-sm font-mono">Developed by Muqtasid Khan · BS Mathematics, Semester VII · CASPAM, Bahauddin Zakariya University, Multan</p>
      </header>
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-6" aria-label="Galaxies"><ul className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">{GALAXIES.map(x => (
        <li key={x.id}><Link to={`/galaxy/${x.id}`} className="block glass p-4 h-full" style={{ borderColor: x.color + '66' }}>
          <div className="font-semibold" style={{ color: x.color }}>{x.n}. {x.title}</div><p className="text-sm mt-1" style={{ color: 'var(--muted)' }}>{x.purpose}</p></Link></li>))}</ul></section>
      <section className="max-w-6xl mx-auto px-4 sm:px-6 pb-12 grid md:grid-cols-2 gap-8">{Object.entries(GROUPS).map(([k, label]) => (<div key={k}><h2 className="font-display text-xl mb-2">{label}</h2>
        <ul className="space-y-1 text-sm" style={{ color: 'var(--muted)' }}>{TOPICS.filter(t => t[0] === k).map(t => <li key={t[1]}>{t[1]}</li>)}</ul></div>))}</section>
      <footer className="max-w-6xl mx-auto px-4 sm:px-6 pb-10 text-sm" style={{ color: 'var(--muted)' }}>MATH 461, Fundamentals of Machine Learning. Instructor: Prof. Dr. Imran Javaid.</footer>
    </div>
  )
}

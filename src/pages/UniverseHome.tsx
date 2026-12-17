import { lazy, useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import SceneHost from '../components/SceneHost'
import { GALAXIES, galaxyById } from '../data/universe'
import { useReducedMotion } from '../state/prefs'
import { TOPICS, GROUPS } from '../data/topics'
const UniverseScene = lazy(() => import('../three/UniverseScene'))
export default function UniverseHome() {
  const [sel, setSel] = useState<string | null>(null), reduced = useReducedMotion(), g = sel ? galaxyById(sel) : undefined
  return (
    <div>
      <header className="max-w-6xl mx-auto px-6 pt-12 pb-6">
        <h1 className="font-display text-5xl md:text-7xl leading-tight">NEURALIS</h1>
        <p className="font-display text-xl md:text-2xl mt-1" style={{ color: 'var(--muted)' }}>The Machine Learning Universe</p>
        <p className="mt-4 max-w-2xl" style={{ color: 'var(--muted)' }}>Ten galaxies covering the 19 topics of MATH 461. Hover a galaxy, click to focus, then enter it. Algorithms are implemented from scratch and results are computed live.</p>
        <p className="mt-2 text-sm font-mono">Developed by Muqtasid Khan · BS Mathematics, Semester VII · CASPAM, Bahauddin Zakariya University, Multan</p>
      </header>
      <section className="max-w-6xl mx-auto px-6 relative" aria-label="Universe map">
        <SceneHost><UniverseScene selected={sel} onSelect={setSel} reduced={reduced} /></SceneHost>
        <AnimatePresence>{g && (
          <motion.div key={g.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="glass absolute left-10 bottom-4 p-4 max-w-sm" role="status">
            <div className="font-display text-xl" style={{ color: g.color }}>{g.title}</div>
            <p className="text-sm mt-1">{g.purpose}</p><p className="text-xs mt-1" style={{ color: 'var(--muted)' }}>{g.planets.length} planets</p>
            <Link to={`/galaxy/${g.id}`} className="inline-block mt-3 px-4 py-2 rounded font-semibold bg-teal text-midnight text-sm">Enter galaxy</Link>
          </motion.div>)}</AnimatePresence>
      </section>
      <section className="max-w-6xl mx-auto px-6 py-10" aria-label="Galaxies">
        <h2 className="font-display text-2xl mb-4">Galaxies</h2>
        <ul className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">{GALAXIES.map(x => (
          <li key={x.id}><Link to={`/galaxy/${x.id}`} className="block glass p-4 h-full" style={{ borderColor: x.color + '66' }}>
            <div className="font-semibold" style={{ color: x.color }}>{x.n}. {x.title}</div><p className="text-sm mt-1" style={{ color: 'var(--muted)' }}>{x.purpose}</p></Link></li>))}</ul>
      </section>
      <section className="max-w-6xl mx-auto px-6 pb-12 grid md:grid-cols-2 gap-8">
        {Object.entries(GROUPS).map(([k, label]) => (<div key={k}><h2 className="font-display text-xl mb-2">{label}</h2>
          <ul className="space-y-1 text-sm" style={{ color: 'var(--muted)' }}>{TOPICS.filter(t => t[0] === k).map(t => <li key={t[1]}>{t[1]}</li>)}</ul></div>))}
      </section>
      <footer className="max-w-6xl mx-auto px-6 pb-10 text-sm" style={{ color: 'var(--muted)' }}>MATH 461, Fundamentals of Machine Learning. Instructor: Prof. Dr. Imran Javaid. <Link className="underline" to="/readiness">Build status</Link></footer>
    </div>
  )
}

import { lazy, useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import SceneHost from '../components/SceneHost'
import { galaxyById, planetPath, GALAXIES } from '../data/universe'
import { useReducedMotion } from '../state/prefs'
const GalaxyScene = lazy(() => import('../three/GalaxyScene'))
export const StatusBadge = ({ s }: { s: string }) => <span className="text-xs font-mono px-2 py-0.5 rounded border" style={{ borderColor: 'var(--line)', color: s === 'planned' ? 'var(--muted)' : '#48D6C1' }}>{s === 'planned' ? 'planned' : s === 'partial' ? 'lab available' : 'complete'}</span>
export default function GalaxyPage() {
  const { gid = '' } = useParams(), g = galaxyById(gid), [sel, setSel] = useState<string | null>(null), reduced = useReducedMotion()
  if (!g) return <Navigate to="/" replace />
  const p = g.planets.find(x => x.id === sel), idx = GALAXIES.indexOf(g), prev = GALAXIES[(idx + GALAXIES.length - 1) % GALAXIES.length], next = GALAXIES[(idx + 1) % GALAXIES.length]
  return (
    <div className="max-w-6xl mx-auto px-6 py-8">
      <nav aria-label="Breadcrumb" className="text-sm mb-3" style={{ color: 'var(--muted)' }}><Link to="/" className="underline">Universe</Link> › {g.title}</nav>
      <h1 className="font-display text-4xl" style={{ color: g.color }}>{g.title}</h1>
      <p className="mt-2 max-w-2xl" style={{ color: 'var(--muted)' }}>{g.purpose}</p>
      <div className="relative mt-5" key={g.id}>
        <SceneHost><GalaxyScene galaxy={g} selected={sel} onSelect={setSel} reduced={reduced} /></SceneHost>
        <AnimatePresence>{p && (
          <motion.div key={p.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="glass absolute left-4 bottom-4 p-4 max-w-sm" role="status">
            <div className="font-display text-xl">{p.title}</div><p className="text-sm mt-1">{p.blurb}</p><div className="mt-2"><StatusBadge s={p.status} /></div>
            <Link to={planetPath(g.id, p.id)} className="inline-block mt-3 px-4 py-2 rounded font-semibold bg-teal text-midnight text-sm">Open planet</Link>
          </motion.div>)}</AnimatePresence>
      </div>
      <h2 className="font-display text-2xl mt-8 mb-3">Planets</h2>
      <ul className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">{g.planets.map(x => (
        <li key={x.id}><Link to={planetPath(g.id, x.id)} className="block glass p-4 h-full"><div className="flex justify-between gap-2"><span className="font-semibold">{x.title}</span><StatusBadge s={x.status} /></div>
          <p className="text-sm mt-1" style={{ color: 'var(--muted)' }}>{x.blurb}</p></Link></li>))}</ul>
      <div className="flex justify-between mt-8 text-sm"><Link className="underline" to={`/galaxy/${prev.id}`}>← {prev.short}</Link><Link className="underline" to={`/galaxy/${next.id}`}>{next.short} →</Link></div>
    </div>
  )
}

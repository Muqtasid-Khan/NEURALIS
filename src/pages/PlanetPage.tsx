import { lazy, Suspense } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useReducedMotion } from '../state/prefs'
import { galaxyById, planetPath } from '../data/universe'
import { LABS } from './labs'
import { StatusBadge } from './GalaxyPage'
import { CONTENT, CONTENT_STATUS } from '../content/registry'
import { DETAILS } from '../data/details'
const Study = lazy(() => import('../components/edu/StudyPlanet'))
export default function PlanetPage() {
  const reduced = useReducedMotion()
  const { gid = '', pid = '' } = useParams(), g = galaxyById(gid), i = g ? g.planets.findIndex(p => p.id === pid) : -1
  if (!g || i < 0) return <Navigate to={g ? '/galaxy/' + g.id : '/'} replace />
  const p = g.planets[i], Lab = p.lab ? LABS[p.lab] : undefined, prev = g.planets[(i + g.planets.length - 1) % g.planets.length], next = g.planets[(i + 1) % g.planets.length]
  return <motion.div key={g.id + p.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: reduced ? 0 : 0.7 }}>
    <div className="max-w-6xl mx-auto px-6 pt-6"><nav aria-label="Breadcrumb" className="text-sm" style={{ color: 'var(--muted)' }}>
      <Link to="/universe" className="underline">Universe</Link> › <Link to={'/galaxy/' + g.id} className="underline">{g.title}</Link> › {p.title} <span className="ml-2"><StatusBadge s={p.status} /></span>
      {CONTENT_STATUS[p.id] && <span className="ml-2 text-xs font-mono px-2 py-0.5 rounded border" style={{ borderColor: 'var(--line)', color: '#48D6C1' }}>{CONTENT_STATUS[p.id] === 'complete' ? 'Study guide: complete' : 'Study guide: in progress'}</span>}
    </nav></div>
    <div className="max-w-6xl mx-auto px-6 pt-5 flex flex-wrap gap-3">
      <Link to={'/atlas/' + g.id + '/' + p.id} className="inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-sm" style={{ borderColor: 'var(--line)', color: '#35c8b5' }}>Explore this planet’s geographical learning atlas →</Link>
      <Link to={'/atlas/' + g.id} className="inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-sm" style={{ borderColor: 'var(--line)', color: 'var(--muted)' }}>Explore the {g.short} world map →</Link>
    </div>
    {!CONTENT[p.id] && DETAILS[p.id] && <dl className="max-w-6xl mx-auto px-6 pt-6 grid md:grid-cols-3 gap-5 text-sm">
      {([['The idea', DETAILS[p.id].idea], ['How it works', DETAILS[p.id].how], ['Where it is used', DETAILS[p.id].use]] as const).map(([h, t]) => <div key={h} className="border-t pt-3" style={{ borderColor: g.color }}><dt className="font-display text-lg">{h}</dt><dd className="mt-1" style={{ color: 'var(--muted)' }}>{t}</dd></div>)}
    </dl>}
    {CONTENT[p.id] ? <Suspense fallback={<p className="max-w-3xl mx-auto px-6 py-12" style={{ color: 'var(--muted)' }}>Loading…</p>}><Study planetId={p.id} title={p.title} color={g.color} Lab={Lab} /></Suspense> : Lab ? <Lab /> : <section className="max-w-3xl mx-auto px-6 py-12">
      <h1 className="font-display text-4xl mb-3" style={{ color: g.color }}>{p.title}</h1><p style={{ color: 'var(--muted)' }}>{p.blurb}</p>
      <p className="mt-6 border rounded p-4" style={{ borderColor: 'var(--line)', background: 'var(--panel)' }}>This planet has not been built yet. It is tracked on the <Link className="underline" to="/readiness">build status</Link> page and will not be counted as complete until its content and computations exist and are tested.</p>
    </section>}
    <div className="max-w-6xl mx-auto px-6 pb-10 flex justify-between text-sm"><Link className="underline" to={planetPath(g.id, prev.id)}>← {prev.title}</Link><Link className="underline" to={'/galaxy/' + g.id}>Back to {g.short}</Link><Link className="underline" to={planetPath(g.id, next.id)}>{next.title} →</Link></div>
  </motion.div>
}

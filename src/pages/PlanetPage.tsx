import { lazy, Suspense } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useReducedMotion } from '../state/prefs'
import { galaxyById, planetPath } from '../data/universe'
import { LABS } from './labs'
import { StatusBadge } from './GalaxyPage'
import { CONTENT, CONTENT_STATUS } from '../content/registry'
import { DETAILS } from '../data/details'
import { buildPlanetUnits } from '../data/planetCurriculum'
import { KNOWLEDGE_SOURCES, knowledgeForPlanet } from '../data/planetKnowledge'
const Study = lazy(() => import('../components/edu/StudyPlanet'))
export default function PlanetPage() {
  const reduced = useReducedMotion()
  const { gid = '', pid = '' } = useParams(), g = galaxyById(gid), i = g ? g.planets.findIndex(p => p.id === pid) : -1
  if (!g || i < 0) return <Navigate to={g ? '/galaxy/' + g.id : '/'} replace />
  const p = g.planets[i], Lab = p.lab ? LABS[p.lab] : undefined, units = buildPlanetUnits(g, p), knowledge = knowledgeForPlanet(g, p), prev = g.planets[(i + g.planets.length - 1) % g.planets.length], next = g.planets[(i + 1) % g.planets.length]
  return <motion.div key={g.id + p.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: reduced ? 0 : 0.7 }}>
    <div className="max-w-6xl mx-auto px-6 pt-6"><nav aria-label="Breadcrumb" className="text-sm" style={{ color: 'var(--muted)' }}>
      <Link to="/universe" className="underline">Universe</Link> › <Link to={'/galaxy/' + g.id} className="underline">{g.title}</Link> › {p.title} <span className="ml-2"><StatusBadge s={p.status} /></span>
      {CONTENT_STATUS[p.id] && <span className="ml-2 text-xs font-mono px-2 py-0.5 rounded border" style={{ borderColor: 'var(--line)', color: '#48D6C1' }}>{CONTENT_STATUS[p.id] === 'complete' ? 'Study guide: complete' : 'Study guide: in progress'}</span>}
    </nav></div>
    {!CONTENT[p.id] && DETAILS[p.id] && <dl className="max-w-6xl mx-auto px-6 pt-6 grid md:grid-cols-3 gap-5 text-sm">
      {([['The idea', DETAILS[p.id].idea], ['How it works', DETAILS[p.id].how], ['Where it is used', DETAILS[p.id].use]] as const).map(([h, t]) => <div key={h} className="border-t pt-3" style={{ borderColor: g.color }}><dt className="font-display text-lg">{h}</dt><dd className="mt-1" style={{ color: 'var(--muted)' }}>{t}</dd></div>)}
    </dl>}
    {knowledge && <section className="max-w-6xl mx-auto px-6 pt-8">
      <div className="rounded-2xl border p-6 sm:p-8" style={{ borderColor: 'var(--line)', background: 'var(--panel)' }}>
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div><p className="text-xs tracking-[.2em] uppercase" style={{ color: g.color }}>Curated planet dossier</p><h2 className="font-display text-2xl sm:text-3xl mt-1">Knowledge, evidence & practical artifacts</h2></div>
          <span className="text-xs rounded-full border px-3 py-1" style={{ borderColor: 'var(--line)', color: 'var(--muted)' }}>English · source-linked</span>
        </div>
        <div className="grid md:grid-cols-2 gap-5">
          <article className="border-t pt-3" style={{ borderColor: g.color }}><h3 className="font-display text-lg">The question this planet answers</h3><p className="text-sm leading-6 mt-2" style={{ color: 'var(--muted)' }}>{knowledge.question}</p></article>
          <article className="border-t pt-3" style={{ borderColor: g.color }}><h3 className="font-display text-lg">Core concept</h3><p className="text-sm leading-6 mt-2" style={{ color: 'var(--muted)' }}>{knowledge.concept}</p></article>
          <article className="border-t pt-3" style={{ borderColor: g.color }}><h3 className="font-display text-lg">Mathematical foundation</h3><p className="text-sm leading-6 mt-2 font-mono break-words" style={{ color: 'var(--muted)' }}>{knowledge.mathematics}</p></article>
          <article className="border-t pt-3" style={{ borderColor: g.color }}><h3 className="font-display text-lg">Worked investigation</h3><p className="text-sm leading-6 mt-2" style={{ color: 'var(--muted)' }}>{knowledge.workedExample}</p></article>
          <article className="border-t pt-3" style={{ borderColor: g.color }}><h3 className="font-display text-lg">Practical artifact to build</h3><p className="text-sm leading-6 mt-2" style={{ color: 'var(--muted)' }}>{knowledge.practicalArtifact}</p></article>
          <article className="border-t pt-3" style={{ borderColor: g.color }}><h3 className="font-display text-lg">Validation checklist</h3><p className="text-sm leading-6 mt-2" style={{ color: 'var(--muted)' }}>{knowledge.validation}</p></article>
        </div>
        <div className="mt-5 rounded-xl p-4" style={{ background: 'var(--bg)' }}><p className="text-xs uppercase tracking-wider mb-2" style={{ color: g.color }}>Limitations & responsible use</p><p className="text-sm leading-6" style={{ color: 'var(--muted)' }}>{knowledge.limitation}</p></div>
        <div className="mt-5"><p className="text-xs uppercase tracking-wider mb-2" style={{ color: g.color }}>Authoritative references</p><ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm">{knowledge.sourceKeys.map(key => KNOWLEDGE_SOURCES[key]).filter(Boolean).map(source => <li key={source.url}><a href={source.url} target="_blank" rel="noreferrer" className="underline underline-offset-4">{source.publisher}: {source.label} ↗</a></li>)}</ul></div>
      </div>
    </section>}
    {CONTENT[p.id] ? <Suspense fallback={<p className="max-w-3xl mx-auto px-6 py-12" style={{ color: 'var(--muted)' }}>Loading study guide…</p>}><Study planetId={p.id} title={p.title} color={g.color} Lab={Lab} /></Suspense> : <section className="max-w-6xl mx-auto px-6 py-10">
      <div className="rounded-2xl border p-6 sm:p-8 mb-8" style={{ borderColor: 'var(--line)', background: 'var(--panel)' }}>
        <p className="text-xs tracking-[.2em] uppercase mb-2" style={{ color: g.color }}>{g.short} · Planet learning environment</p>
        <h1 className="font-display text-3xl sm:text-4xl mb-3">{p.title}</h1><p className="max-w-3xl" style={{ color: 'var(--muted)' }}>{p.blurb}</p>
        {DETAILS[p.id] && <div className="grid md:grid-cols-3 gap-5 mt-6">{([['Core idea', DETAILS[p.id].idea], ['How it works', DETAILS[p.id].how], ['Applications', DETAILS[p.id].use]] as const).map(([label, value]) => <div key={label} className="border-t pt-3" style={{ borderColor: g.color }}><h2 className="font-display text-lg">{label}</h2><p className="text-sm mt-1" style={{ color: 'var(--muted)' }}>{value}</p></div>)}</div>}
        {Lab && <div className="mt-6"><Lab /></div>}
      </div>
      <div className="flex items-end justify-between gap-4 mb-5"><div><p className="text-xs tracking-[.2em] uppercase" style={{ color: g.color }}>Structured learning path</p><h2 className="font-display text-2xl sm:text-3xl mt-1">Explore this planet</h2></div><span className="text-xs font-mono" style={{ color: 'var(--muted)' }}>{units.length} learning stages</span></div>
      <div className="grid lg:grid-cols-2 gap-4">{units.map((unit, index) => <article key={unit.id} className="rounded-xl border p-5" style={{ borderColor: 'var(--line)', background: 'var(--panel)' }}>
        <div className="flex items-center justify-between gap-3 mb-3"><span className="text-xs font-mono" style={{ color: g.color }}>STAGE {String(index + 1).padStart(2, '0')}</span><span className="text-xs" style={{ color: 'var(--muted)' }}>{unit.focus}</span></div>
        <h3 className="font-display text-xl mb-2">{unit.title}</h3><p className="text-sm leading-6" style={{ color: 'var(--muted)' }}>{unit.explanation}</p>
        <div className="mt-4 rounded-lg p-3 text-sm" style={{ background: 'var(--bg)' }}><p className="text-xs uppercase tracking-wider mb-1" style={{ color: g.color }}>Key mathematical relationship</p><p className="font-mono text-xs leading-6 break-words">{unit.formula}</p></div>
        <div className="mt-4 grid sm:grid-cols-2 gap-3 text-sm"><div><p className="font-semibold mb-1">Try it</p><p style={{ color: 'var(--muted)' }}>{unit.activity}</p></div><div><p className="font-semibold mb-1">Checkpoint</p><p style={{ color: 'var(--muted)' }}>{unit.checkpoint}</p></div></div>
      </article>)}</div>
      <p className="mt-6 text-xs" style={{ color: 'var(--muted)' }}>This is the structured learning framework for this planet. Detailed textbook chapters, computed examples and interactive experiments are added and verified separately; the readiness tracker reflects their actual completion.</p>
    </section>}
    <div className="max-w-6xl mx-auto px-6 pb-10 flex justify-between text-sm"><Link className="underline" to={planetPath(g.id, prev.id)}>← {prev.title}</Link><Link className="underline" to={'/galaxy/' + g.id}>Back to {g.short}</Link><Link className="underline" to={planetPath(g.id, next.id)}>{next.title} →</Link></div>
  </motion.div>
}

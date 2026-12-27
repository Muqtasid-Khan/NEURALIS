import './galaxy-admin-entry.css'
import { lazy } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import { AnimatePresence } from 'framer-motion'
import SceneHost from '../components/SceneHost'
import Hud, { InfoPanel } from '../components/Hud'
import { Fade } from './UniverseHome'
import { galaxyById, planetPath, GALAXIES } from '../data/universe'
import { hasWebGL, useReducedMotion } from '../state/prefs'
import { useQuality } from '../state/quality'
import { useExploration } from '../state/exploration'
const GalaxyScene = lazy(() => import('../three/GalaxyScene'))
export const StatusBadge = ({ s }: { s: string }) => <span className="text-xs font-mono px-2 py-0.5 rounded border" style={{ borderColor: 'var(--line)', color: s === 'planned' ? 'var(--muted)' : '#48D6C1' }}>{s === 'planned' ? 'planned' : s === 'partial' ? 'lab available' : 'complete'}</span>

const GalaxyAdminEntry = ({ gid }: { gid: string }) => (
  <Link
    to={`/admin-preview/galaxy/${gid}`}
    className="galaxy-admin-entry"
    aria-label="Open galaxy admin dashboard preview"
  >
    <span aria-hidden="true">✦</span>
    <span>Galaxy Admin</span>
  </Link>
)

export default function GalaxyPage() {
  const { gid = '' } = useParams(), g = galaxyById(gid)
  if (!g) return <Navigate to="/" replace />
  const { failed } = useQuality()
  return hasWebGL() && !failed ? <Stage key={g.id} gid={g.id} /> : <ListView gid={g.id} />
}
function Stage({ gid }: { gid: string }) {
  const g = galaxyById(gid)!, index = GALAXIES.indexOf(g), nav = useNavigate(), reduced = useReducedMotion(), { tier } = useQuality()
  const ex = useExploration({ reduced, go: pid => nav(planetPath(gid, pid)), back: () => nav('/') })
  const shown = g.planets.find(p => p.id === (ex.hovered ?? ex.selected)), chosen = !!shown && shown.id === ex.selected
  return <main className="stage" aria-label={g.title}>
    <SceneHost><GalaxyScene
      onOpenAdmin={() => nav('/admin-preview/galaxy/' + gid)}
      galaxy={g} index={index} selected={ex.selected} onSelect={ex.select} onHover={ex.hover} onEnter={ex.enter} reduced={reduced} entering={ex.entering} tier={tier} /></SceneHost>
    <Hud crumbs={<><Link to="/" className="underline">Universe</Link> › <span style={{ color: g.color }}>{g.short}</span>{shown ? <> › {shown.title}</> : null}</>} indexTitle="Planets" activeId={ex.selected} onItem={ex.select} reduced={reduced}
      items={g.planets.map(p => ({ id: p.id, label: p.title, color: g.color, note: p.lab ? 'lab' : undefined }))} hint="Drag to orbit · pinch or scroll to zoom · tap a planet" />
    <div className="hidden md:block absolute left-6 top-20 z-10 hud-text pointer-events-none"><h1 className="font-display text-2xl" style={{ color: g.color }}>{g.title}</h1></div>
    <AnimatePresence mode="wait">{shown && !ex.entering && <InfoPanel id={shown.id} reduced={reduced} title={shown.title} color={g.color} text={shown.blurb} chosen={chosen} action={shown.lab ? 'Land on planet →' : 'Open planet →'} onAction={() => ex.enter(shown.id)} idle="Select to approach" eyebrow={<StatusBadge s={shown.status} />} />}</AnimatePresence>
    
    <Link
      to={`/admin-preview/galaxy/${gid}`}
      className="star-admin-hint"
    >
      ✦ Galaxy Admin
    </Link>
    <Fade entering={ex.entering} reduced={reduced} />
  </main>
}
function ListView({ gid }: { gid: string }) {
  const g = galaxyById(gid)!, idx = GALAXIES.indexOf(g), prev = GALAXIES[(idx + GALAXIES.length - 1) % GALAXIES.length], next = GALAXIES[(idx + 1) % GALAXIES.length]
  return <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
    <nav aria-label="Breadcrumb" className="text-sm mb-3" style={{ color: 'var(--muted)' }}><Link to="/" className="underline">Universe</Link> › {g.title}</nav>
    <h1 className="font-display text-4xl" style={{ color: g.color }}>{g.title}</h1><p className="mt-2 max-w-2xl" style={{ color: 'var(--muted)' }}>{g.purpose}</p>
    <GalaxyAdminEntry gid={gid} />
    <ul className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 mt-6">{g.planets.map(x => <li key={x.id}><Link to={planetPath(g.id, x.id)} className="block glass p-4 h-full"><div className="flex justify-between gap-2"><span className="font-semibold">{x.title}</span><StatusBadge s={x.status} /></div><p className="text-sm mt-1" style={{ color: 'var(--muted)' }}>{x.blurb}</p></Link></li>)}</ul>
    <div className="flex justify-between mt-8 text-sm"><Link className="underline" to={'/galaxy/' + prev.id}>← {prev.short}</Link><Link className="underline" to={'/galaxy/' + next.id}>{next.short} →</Link></div>
  </div>
}

import { lazy, useCallback, useEffect, useRef, useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import SceneHost from '../components/SceneHost'
import Hud from '../components/Hud'
import { Fade } from './UniverseHome'
import { galaxyById, planetPath, GALAXIES } from '../data/universe'
import { hasWebGL, isLowPower, useReducedMotion } from '../state/prefs'
const GalaxyScene = lazy(() => import('../three/GalaxyScene'))
export const StatusBadge = ({ s }: { s: string }) => <span className="text-xs font-mono px-2 py-0.5 rounded border" style={{ borderColor: 'var(--line)', color: s === 'planned' ? 'var(--muted)' : '#48D6C1' }}>{s === 'planned' ? 'planned' : s === 'partial' ? 'lab available' : 'complete'}</span>

export default function GalaxyPage() {
  const { gid = '' } = useParams(), g = galaxyById(gid)
  if (!g) return <Navigate to="/" replace />
  return hasWebGL() ? <Stage key={g.id} gid={g.id} /> : <ListView gid={g.id} />
}

function Stage({ gid }: { gid: string }) {
  const g = galaxyById(gid)!, index = GALAXIES.indexOf(g), nav = useNavigate(), reduced = useReducedMotion(), timer = useRef(0), lowPower = useRef(isLowPower()).current
  const [sel, setSel] = useState<string | null>(null), [hov, setHov] = useState<string | null>(null), [entering, setEntering] = useState(false)
  useEffect(() => () => clearTimeout(timer.current), [])
  const open = useCallback((pid: string) => {
    const go = () => nav(planetPath(gid, pid)); if (reduced) { go(); return }
    setEntering(true); timer.current = window.setTimeout(go, 1100)
  }, [gid, reduced, nav])
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key !== 'Escape' || entering) return; if (sel) setSel(null); else nav('/') }; addEventListener('keydown', k); return () => removeEventListener('keydown', k) }, [sel, entering, nav])
  const shown = g.planets.find(p => p.id === (hov ?? sel)), chosen = !!shown && shown.id === sel
  return (
    <main className="stage" aria-label={g.title}>
      <SceneHost><GalaxyScene galaxy={g} index={index} selected={sel} onSelect={setSel} onHover={setHov} reduced={reduced} entering={entering} lowPower={lowPower} /></SceneHost>
      <Hud crumbs={<><Link to="/" className="underline">Universe</Link> › <span style={{ color: g.color }}>{g.short}</span>{shown ? <> › {shown.title}</> : null}</>} indexTitle="Planets" activeId={sel} onItem={setSel} reduced={reduced}
        items={g.planets.map(p => ({ id: p.id, label: p.title, color: g.color, note: p.lab ? 'lab' : undefined }))} hint="Drag to orbit · scroll to zoom · select a planet" />
      <div className="absolute left-6 top-20 z-10 hud-text pointer-events-none"><h1 className="font-display text-2xl" style={{ color: g.color }}>{g.title}</h1></div>
      <AnimatePresence mode="wait">{shown && !entering && (
        <motion.section key={shown.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: reduced ? 0 : 0.3 }}
          className="absolute left-6 bottom-6 z-10 max-w-sm pointer-events-auto info-fade" role="status" aria-live="polite">
          <div className="flex items-center gap-2"><StatusBadge s={shown.status} /></div>
          <h2 className="font-display text-3xl mt-1 hud-text">{shown.title}</h2><p className="text-sm mt-1 hud-text">{shown.blurb}</p>
          {chosen ? <button onClick={() => open(shown.id)} className="mt-3 px-4 py-2 rounded text-sm tracking-wide border hover:bg-white/10" style={{ borderColor: g.color, color: '#F5F3EC' }}>{shown.lab ? 'Land on planet →' : 'Open planet →'}</button>
            : <p className="text-xs mt-2 hud-text" style={{ color: 'var(--muted)' }}>Select to approach</p>}
        </motion.section>)}</AnimatePresence>
      <Link to="/" className="hud-btn absolute right-5 bottom-4 z-10 text-xs hud-text">← Universe</Link>
      <Fade entering={entering} reduced={reduced} />
    </main>
  )
}

// Fallback for devices without WebGL.
function ListView({ gid }: { gid: string }) {
  const g = galaxyById(gid)!, idx = GALAXIES.indexOf(g), prev = GALAXIES[(idx + GALAXIES.length - 1) % GALAXIES.length], next = GALAXIES[(idx + 1) % GALAXIES.length]
  return (
    <div className="max-w-6xl mx-auto px-6 py-8">
      <nav aria-label="Breadcrumb" className="text-sm mb-3" style={{ color: 'var(--muted)' }}><Link to="/" className="underline">Universe</Link> › {g.title}</nav>
      <h1 className="font-display text-4xl" style={{ color: g.color }}>{g.title}</h1><p className="mt-2 max-w-2xl" style={{ color: 'var(--muted)' }}>{g.purpose}</p>
      <ul className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 mt-6">{g.planets.map(x => (
        <li key={x.id}><Link to={planetPath(g.id, x.id)} className="block glass p-4 h-full"><div className="flex justify-between gap-2"><span className="font-semibold">{x.title}</span><StatusBadge s={x.status} /></div>
          <p className="text-sm mt-1" style={{ color: 'var(--muted)' }}>{x.blurb}</p></Link></li>))}</ul>
      <div className="flex justify-between mt-8 text-sm"><Link className="underline" to={`/galaxy/${prev.id}`}>← {prev.short}</Link><Link className="underline" to={`/galaxy/${next.id}`}>{next.short} →</Link></div>
    </div>
  )
}

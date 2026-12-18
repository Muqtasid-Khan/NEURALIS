import { ReactNode, useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { setReducedMotion } from '../state/prefs'
export interface HudItem { id: string; label: string; color?: string; note?: string }
interface Props { crumbs: ReactNode; indexTitle: string; items: HudItem[]; activeId: string | null; onItem: (id: string) => void; reduced: boolean; hint?: string }
// Minimal contextual chrome over the full-screen scene: where you are, an index of destinations, motion toggle, interaction hint.
export default function Hud({ crumbs, indexTitle, items, activeId, onItem, reduced, hint }: Props) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <div className="absolute left-5 top-4 z-10 hud-text pointer-events-none">
        <Link to="/" className="pointer-events-auto font-display text-lg tracking-[.38em]">NEURALIS</Link>
        <nav aria-label="Location" className="mt-1 text-[11px] tracking-[.12em] uppercase font-mono pointer-events-auto" style={{ color: 'var(--muted)' }}>{crumbs}</nav>
      </div>
      <div className="absolute right-4 top-4 z-10 flex gap-2 text-xs hud-text">
        <button className="hud-btn" aria-pressed={reduced} onClick={() => setReducedMotion(!reduced)}>{reduced ? 'Motion off' : 'Motion on'}</button>
        <button className="hud-btn" aria-expanded={open} aria-controls="hud-index" onClick={() => setOpen(o => !o)}>{open ? 'Close' : indexTitle}</button>
      </div>
      <AnimatePresence>{open && (
        <motion.aside id="hud-index" key="idx" initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 16 }} transition={{ duration: reduced ? 0 : 0.25 }}
          className="absolute right-4 top-14 z-10 w-72 max-h-[68vh] overflow-y-auto rounded-md p-2 text-sm" style={{ background: 'rgba(3,8,15,.78)', border: '1px solid rgba(160,185,210,.18)' }}>
          <ul>{items.map(it => (
            <li key={it.id}><button onClick={() => { onItem(it.id); setOpen(false) }} aria-current={activeId === it.id}
              className="w-full text-left px-2 py-1.5 rounded flex items-baseline gap-2 hover:bg-white/10" style={activeId === it.id ? { background: 'rgba(255,255,255,.08)' } : undefined}>
              <span aria-hidden className="inline-block w-2 h-2 rounded-full shrink-0" style={{ background: it.color ?? '#9fb4c8' }} />
              <span className="flex-1">{it.label}</span>{it.note && <span className="text-[10px] font-mono" style={{ color: 'var(--muted)' }}>{it.note}</span>}</button></li>))}</ul>
          <Link to="/readiness" className="block px-2 pt-2 mt-1 border-t text-xs underline" style={{ borderColor: 'var(--line)', color: 'var(--muted)' }}>Build status</Link>
        </motion.aside>)}</AnimatePresence>
      {hint && <motion.p aria-hidden initial={{ opacity: 0 }} animate={{ opacity: reduced ? 0.8 : [0, 0, 0.85, 0.85, 0] }} transition={{ duration: reduced ? 0 : 9, times: [0, 0.3, 0.4, 0.85, 1] }}
        className="absolute bottom-6 left-1/2 -translate-x-1/2 z-10 text-[11px] tracking-[.22em] uppercase hud-text pointer-events-none text-center px-4" style={{ color: 'var(--muted)' }}>{hint}</motion.p>}
    </>
  )
}

import { ReactNode, useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { setReducedMotion } from '../state/prefs'
import { TIER_LABEL, cycleTier, useQuality } from '../state/quality'
import AudioControl from '../audio/AudioControl'
export interface HudItem { id: string; label: string; color?: string; note?: string }
interface Props { crumbs: ReactNode; indexTitle: string; items: HudItem[]; activeId: string | null; onItem: (id: string) => void; reduced: boolean; hint?: string; back?: { label: string; onClick: () => void } }
const blurAfterPointer = (e: React.PointerEvent<HTMLElement>) => { if (e.pointerType !== 'mouse' || e.detail > 0) e.currentTarget.blur() } // after a mouse/touch click, hand Enter back to the scene
// Minimal contextual chrome over the full-screen scene: where you are, an index of destinations, motion toggle, interaction hint.
export default function Hud({ crumbs, indexTitle, items, activeId, onItem, reduced, hint, back }: Props) {
  const [open, setOpen] = useState(false), q = useQuality()
  return (
    <>
      <div className="absolute left-3 sm:left-5 z-10 hud-text pointer-events-none max-w-[calc(100vw-11.5rem)] sm:max-w-[calc(100vw-30rem)]" style={{ top: 'max(1rem, env(safe-area-inset-top))' }}>
        <div className="flex items-center gap-2 sm:gap-3">
          <Link to="/" aria-label="NOOR SITARA home" className="ns-hud-brand brand-lockup pointer-events-auto"><img src="/noesitara-logo.png" alt="" className="brand-mark" /><span className="brand-wordmark">NOOR SITARA</span></Link>
          {back && <button type="button" className="hud-back hud-back-top pointer-events-auto" onPointerUp={blurAfterPointer} onClick={back.onClick} aria-label={`Return to ${back.label}`}><span aria-hidden="true">←</span><span>{back.label}</span></button>}
        </div>
        <nav aria-label="Location" className="mt-1 flex items-center gap-2 text-[10px] sm:text-[11px] tracking-[.1em] sm:tracking-[.12em] uppercase font-mono pointer-events-auto min-w-0" style={{ color: 'var(--muted)' }}>
          {back && <button type="button" className="hud-back hud-back-row pointer-events-auto shrink-0" onPointerUp={blurAfterPointer} onClick={back.onClick} aria-label={`Return to ${back.label}`}><span aria-hidden="true">←</span><span>{back.label}</span></button>}
          <span className="truncate">{crumbs}</span>
        </nav>
      </div>
      <div className="absolute right-2 sm:right-4 z-10 flex items-center gap-1.5 sm:gap-2 text-xs hud-text" style={{ top: 'max(0.9rem, env(safe-area-inset-top))' }}>
        <AudioControl variant="hud" />
        <button className="hud-btn hidden sm:inline-block" title={`Graphics quality (${q.renderer}). Click to change.`} onPointerUp={blurAfterPointer} onClick={cycleTier}>Graphics: {TIER_LABEL[q.tier]}</button>
        <button className="hud-btn" aria-pressed={reduced} onPointerUp={blurAfterPointer} onClick={() => setReducedMotion(!reduced)}>{reduced ? 'Motion off' : 'Motion on'}</button>
        <button className="hud-btn" aria-expanded={open} aria-controls="hud-index" onPointerUp={blurAfterPointer} onClick={() => setOpen(o => !o)}>{open ? 'Close' : indexTitle}</button>
      </div>
      <AnimatePresence>{open && (
        <motion.aside id="hud-index" key="idx" initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: reduced ? 0 : 0.22 }}
          className="absolute right-3 sm:right-4 z-20 w-[min(18rem,calc(100vw-1.5rem))] max-h-[62vh] overflow-y-auto rounded-md p-2 text-sm" style={{ top: 'calc(max(0.9rem, env(safe-area-inset-top)) + 2.6rem)', background: 'rgba(3,8,15,.86)', border: '1px solid rgba(160,185,210,.18)' }}>
          <ul>{items.map(it => (
            <li key={it.id}><button onClick={() => { onItem(it.id); setOpen(false) }} aria-current={activeId === it.id}
              className="w-full text-left px-2 py-2.5 sm:py-1.5 rounded flex items-baseline gap-2 hover:bg-white/10" style={activeId === it.id ? { background: 'rgba(255,255,255,.08)' } : undefined}>
              <span aria-hidden className="inline-block w-2 h-2 rounded-full shrink-0" style={{ background: it.color ?? '#9fb4c8' }} />
              <span className="flex-1">{it.label}</span>{it.note && <span className="text-[10px] font-mono" style={{ color: 'var(--muted)' }}>{it.note}</span>}</button></li>))}</ul>
          <button onClick={cycleTier} className="sm:hidden w-full text-left px-2 py-2.5 mt-1 border-t text-xs" style={{ borderColor: 'var(--line)', color: 'var(--muted)' }}>Graphics: {TIER_LABEL[q.tier]} (tap to change)</button>
        </motion.aside>)}</AnimatePresence>
      {hint && <motion.p aria-hidden initial={{ opacity: 0 }} animate={{ opacity: reduced ? 0.8 : [0, 0, 0.85, 0.85, 0] }} transition={{ duration: reduced ? 0 : 9, times: [0, 0.3, 0.4, 0.85, 1] }}
        className="absolute left-1/2 -translate-x-1/2 z-10 text-[10px] sm:text-[11px] tracking-[.18em] sm:tracking-[.22em] uppercase hud-text pointer-events-none text-center px-4 w-full max-w-md top-20 sm:top-auto sm:bottom-6" style={{ color: 'var(--muted)' }}>{hint}</motion.p>}
    </>
  )
}

interface PanelProps { id: string; eyebrow: ReactNode; title: string; color?: string; text: string; chosen: boolean; action: string; onAction: () => void; idle: string; reduced: boolean }
/** Contextual info on hover, with the Enter control once selected. Bottom sheet on phones, floating panel from `sm` up. */
export function InfoPanel({ id, eyebrow, title, color, text, chosen, action, onAction, idle, reduced }: PanelProps) {
  return (
    <motion.section key={id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: reduced ? 0 : 0.28 }}
      className="absolute z-10 inset-x-0 bottom-0 sm:inset-x-auto sm:left-6 sm:bottom-6 sm:max-w-sm info-fade pointer-events-auto" role="status" aria-live="polite"
      style={{ paddingBottom: 'max(1rem, env(safe-area-inset-bottom))' }}>
      <div className="text-[10px] sm:text-[11px] font-mono tracking-[.18em] uppercase" style={{ color: 'var(--muted)' }}>{eyebrow}</div>
      <h2 className="font-display text-2xl sm:text-3xl mt-1 hud-text" style={color ? { color } : undefined}>{title}</h2>
      <p className="text-sm mt-1 hud-text line-clamp-3 sm:line-clamp-none">{text}</p>
      {chosen
        ? <button onClick={onAction} className="enter-btn mt-3" style={{ borderColor: color ?? 'rgba(255,255,255,.5)' }}>{action}<span aria-hidden className="kbd">Enter ↵</span></button>
        : <p className="text-xs mt-2 hud-text" style={{ color: 'var(--muted)' }}>{idle}</p>}
    </motion.section>
  )
}

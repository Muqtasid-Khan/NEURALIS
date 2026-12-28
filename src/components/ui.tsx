import { ReactNode } from 'react'
import { formatNumber } from '../lib/format'
export const Slider = ({ label, v, set, min, max, step = 1 }: { label: string; v: number; set: (n: number) => void; min: number; max: number; step?: number }) => (
  <label className="block text-sm mb-4 min-w-0"><span className="flex justify-between gap-3 mb-1 min-w-0"><span className="min-w-0 break-words">{label}</span><b className="font-mono shrink-0 tabular-nums">{v}</b></span>
    <input className="w-full accent-teal" type="range" min={min} max={max} step={step} value={v} onChange={e => set(+e.target.value)} /></label>)
/** Professional metric tile: labels may wrap, but numeric values must never split at decimal points. */
export const Stat = ({ k, v }: { k: string; v: string | number }) => (
  <div className="relative flex min-h-[104px] min-w-0 w-full max-w-full flex-col justify-between overflow-hidden rounded-xl border px-4 py-3 shadow-sm"
    style={{ borderColor: 'var(--line)', background: 'linear-gradient(145deg, color-mix(in srgb, var(--panel) 94%, var(--accent) 6%), var(--panel))' }}>
    <span aria-hidden="true" className="absolute inset-x-0 top-0 h-px" style={{ background: 'color-mix(in srgb, var(--accent) 65%, transparent)' }} />
    <div className="min-w-0 text-[0.68rem] font-semibold uppercase leading-snug tracking-[0.09em]"
      style={{ color: 'var(--muted)', overflowWrap: 'anywhere' }}>{k}</div>
    <div className="mt-3 max-w-full overflow-x-auto whitespace-nowrap font-mono text-[clamp(0.9rem,1.8vw,1.3rem)] font-semibold leading-none tracking-tight tabular-nums"
      style={{ color: 'var(--text)', fontVariantNumeric: 'tabular-nums lining-nums', whiteSpace: 'nowrap', scrollbarWidth: 'thin' }}>{typeof v === 'number' ? formatNumber(v) : v}</div>
  </div>)
export const Lab = ({ title, intro, math, controls, children, note }: { title: string; intro: string; math: ReactNode; controls: ReactNode; children: ReactNode; note: string }) => (
  <section className="min-w-0 w-full max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10" data-lab="interactive">
    <h1 className="font-display text-4xl mb-2">{title}</h1><p className="max-w-2xl mb-4" style={{ color: 'var(--muted)' }}>{intro}</p>
    <div className="min-w-0 max-w-full overflow-x-auto font-mono text-sm border-l-2 pl-4 mb-8 border-teal space-y-1">{math}</div>
    <div className="grid min-w-0 lg:grid-cols-[minmax(0,300px)_minmax(0,1fr)] gap-6 lg:gap-8"><div className="min-w-0">{controls}</div><div className="min-w-0 max-w-full overflow-hidden">{children}</div></div>
    <p className="mt-6 text-xs" style={{ color: 'var(--muted)' }}>{note}</p>
  </section>)

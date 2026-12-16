import { ReactNode } from 'react'
export const Slider = ({ label, v, set, min, max, step = 1 }: { label: string; v: number; set: (n: number) => void; min: number; max: number; step?: number }) => (
  <label className="block text-sm mb-4"><span className="flex justify-between mb-1"><span>{label}</span><b className="font-mono">{v}</b></span>
    <input className="w-full accent-teal" type="range" min={min} max={max} step={step} value={v} onChange={e => set(+e.target.value)} /></label>)
export const Stat = ({ k, v }: { k: string; v: string | number }) => (
  <div className="border rounded p-3" style={{ borderColor: 'var(--line)', background: 'var(--panel)' }}><div className="text-xs" style={{ color: 'var(--muted)' }}>{k}</div><div className="font-mono text-xl">{v}</div></div>)
export const Lab = ({ title, intro, math, controls, children, note }: { title: string; intro: string; math: ReactNode; controls: ReactNode; children: ReactNode; note: string }) => (
  <section className="max-w-6xl mx-auto px-6 py-10">
    <h1 className="font-display text-4xl mb-2">{title}</h1><p className="max-w-2xl mb-4" style={{ color: 'var(--muted)' }}>{intro}</p>
    <div className="font-mono text-sm border-l-2 pl-4 mb-8 border-teal space-y-1">{math}</div>
    <div className="grid lg:grid-cols-[300px_1fr] gap-8"><div>{controls}</div><div>{children}</div></div>
    <p className="mt-6 text-xs" style={{ color: 'var(--muted)' }}>{note}</p>
  </section>)

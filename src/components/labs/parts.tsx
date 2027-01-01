import { useEffect, useId, useState } from 'react'
import { Tex } from '../edu/Rich'

/**
 * Shared building blocks for the Batch 7-8 interactive laboratories.
 * Every control is a native input/select; visuals are plain SVG computed from the numbers the lab displays.
 */

export const LAB_COL = ['#13B8A6', '#E8B45B', '#7aa7ff', '#e07a8f', '#91A4B5', '#AED581']

export const num = (x: number, d = 4) => (Number.isFinite(x) ? (Math.abs(x) < 1e-12 ? '0' : x.toFixed(d)) : String(x))
export const pct = (x: number, d = 1) => (Number.isFinite(x) ? (x * 100).toFixed(d) + '%' : '—')

export function Range({ label, v, set, min, max, step }: { label: string; v: number; set: (n: number) => void; min: number; max: number; step: number }) {
  const id = useId()
  return <label htmlFor={id} className="block text-sm mb-3">
    <span className="flex justify-between gap-2"><span>{label}</span><b className="font-mono tabular-nums">{v}</b></span>
    <input id={id} className="w-full accent-teal" type="range" min={min} max={max} step={step} value={v} onChange={e => set(+e.target.value)} />
  </label>
}

export function LabShell({ title, lead, math, controls, children, note }: { title: string; lead: string; math?: React.ReactNode; controls: React.ReactNode; children: React.ReactNode; note?: string }) {
  return <section className="edu-lab-inner" data-lab="interactive" aria-label={title}>
    <div className="edu-lab-head">
      <h3>{title}</h3>
      <p>{lead}</p>
      {math && <div className="edu-lab-eq" dir="ltr">{typeof math === 'string' ? <Tex tex={math} display /> : math}</div>}
    </div>
    <div className="edu-lab-grid">
      <div className="edu-lab-controls">{controls}</div>
      <div className="edu-lab-main">{children}</div>
    </div>
    {note && <p className="edu-caption" style={{ textAlign: 'left' }}>{note}</p>}
  </section>
}

/** Small native-select block used where the choice is categorical (norm family, link function, method). */
export function Picker<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: { id: T; name: string }[]; onChange: (v: T) => void }) {
  const id = useId()
  return <label htmlFor={id} className="block text-sm mb-3">
    <span className="block mb-1">{label}</span>
    <select id={id} className="w-full rounded border px-2 py-1 text-sm" style={{ borderColor: 'var(--line)', background: 'var(--panel)', color: 'var(--text)' }} value={value} onChange={e => onChange(e.target.value as T)}>
      {options.map(o => <option key={o.id} value={o.id}>{o.name}</option>)}
    </select>
  </label>
}

export function StatGrid({ items }: { items: [string, string][] }) {
  return <div className="edu-lab-stats">{items.map(([k, v]) => <div key={k} className="edu-lab-stat"><span>{k}</span><b>{v}</b></div>)}</div>
}

export interface Pt { x: number; y: number }
export interface ScatterSeries { name: string; color: string; pts: Pt[]; kind?: 'scatter' | 'line'; dashed?: boolean; r?: number }
export interface LineSeg { a: Pt; b: Pt; color?: string; dash?: number[]; width?: number }

/** Lightweight SVG scatter/line plot with automatic bounds. */
export function Scatter({ series, xLabel, yLabel, width = 520, height = 320, lines = [], xMin, xMax, yMin, yMax, square = false, aria }: {
  series: ScatterSeries[]; xLabel: string; yLabel: string; width?: number; height?: number; lines?: LineSeg[]; xMin?: number; xMax?: number; yMin?: number; yMax?: number; square?: boolean; aria: string
}) {
  const all = series.flatMap(s => s.pts)
  const xs = all.map(p => p.x), ys = all.map(p => p.y)
  for (const l of lines) { xs.push(l.a.x, l.b.x); ys.push(l.a.y, l.b.y) }
  let x0 = xMin ?? Math.min(...xs), x1 = xMax ?? Math.max(...xs), y0 = yMin ?? Math.min(...ys), y1 = yMax ?? Math.max(...ys)
  if (!Number.isFinite(x0) || !Number.isFinite(x1)) { x0 = 0; x1 = 1 }
  if (!Number.isFinite(y0) || !Number.isFinite(y1)) { y0 = 0; y1 = 1 }
  if (x0 === x1) { x0 -= 1; x1 += 1 }
  if (y0 === y1) { y0 -= 1; y1 += 1 }
  const padX = (x1 - x0) * 0.05, padY = (y1 - y0) * 0.08
  if (xMin === undefined) { x0 -= padX; x1 += padX }
  if (yMin === undefined) { y0 -= padY; y1 += padY }
  if (yMax === undefined) { y1 += padY }
  const W = width, H = height, L = 52, R = 14, T = 12, B = 40
  const sx = (x: number) => L + ((x - x0) / (x1 - x0)) * (W - L - R)
  const sy = (y: number) => H - B - ((y - y0) / (y1 - y0)) * (H - T - B)
  const xt = Array.from({ length: 5 }, (_, i) => x0 + (i / 4) * (x1 - x0))
  const yt = Array.from({ length: 4 }, (_, i) => y0 + (i / 3) * (y1 - y0))
  const f = (v: number) => (Math.abs(v) >= 100 ? v.toFixed(0) : Math.abs(v) >= 1 ? v.toFixed(1) : v.toFixed(2))
  const style = square ? { maxWidth: 420, margin: '0 auto' } : undefined
  return <figure className="edu-fig" data-float="chart" style={{ margin: '0.6rem 0' }}>
    <div dir="ltr" style={style}>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={aria} className="w-full h-auto edu-chart">
        {yt.map((v, i) => <g key={'y' + i}>{sy(v) >= T - 0.5 && sy(v) <= H - B + 0.5 && <line x1={L} x2={W - R} y1={sy(v)} y2={sy(v)} stroke="var(--line)" />}<text x={L - 6} y={Math.min(H - B - 2, Math.max(T + 10, sy(v) + 4))} textAnchor="end" className="ct">{f(v)}</text></g>)}
        {xt.map(v => <g key={'x' + v}><line x1={sx(v)} x2={sx(v)} y1={T} y2={H - B} stroke="var(--line)" /><text x={sx(v)} y={H - B + 16} textAnchor="middle" className="ct">{f(v)}</text></g>)}
        <line x1={L} x2={W - R} y1={H - B} y2={H - B} stroke="var(--muted)" /><line x1={L} x2={L} y1={T} y2={H - B} stroke="var(--muted)" />
        {lines.map((l, i) => <line key={'l' + i} x1={sx(l.a.x)} y1={sy(l.a.y)} x2={sx(l.b.x)} y2={sy(l.b.y)} stroke={l.color ?? '#F5F3EC'} strokeWidth={l.width ?? 1.6} strokeDasharray={l.dash?.join(' ')} />)}
        {series.map((s, i) => {
          const c = s.color ?? LAB_COL[i % LAB_COL.length]
          if (s.kind === 'line') return <polyline key={i} className={s.dashed ? undefined : 'ns-series-line'} pathLength={s.dashed ? undefined : 1} fill="none" stroke={c} strokeWidth={2.4} strokeDasharray={s.dashed ? '6 5' : undefined} strokeLinejoin="round" points={s.pts.map(p => `${sx(p.x).toFixed(1)},${sy(p.y).toFixed(1)}`).join(' ')} />
          return <g key={i}>{s.pts.map((p, j) => <circle key={j} cx={sx(p.x)} cy={sy(p.y)} r={s.r ?? 3.4} fill={c} opacity={0.88} />)}</g>
        })}
        <text x={(L + W - R) / 2} y={H - 6} textAnchor="middle" className="cl">{xLabel}</text>
        <text transform={`translate(13 ${(T + H - B) / 2}) rotate(-90)`} textAnchor="middle" className="cl">{yLabel}</text>
      </svg>
    </div>
    {series.length > 1 && <ul className="edu-legend">{series.map((s, i) => <li key={i}><i style={{ background: s.color ?? LAB_COL[i % LAB_COL.length], opacity: s.dashed ? 0.55 : 1 }} />{s.name}</li>)}</ul>}
  </figure>
}

/** Lightweight SVG bar chart for funnels, histograms and schedules. Labels should be short. */
export function Bars({ items, yLabel, width = 520, height = 220, aria, max }: { items: { label: string; value: number; color?: string }[]; yLabel: string; width?: number; height?: number; aria: string; max?: number }) {
  const W = width, H = height, L = 46, R = 10, T = 16, B = 44
  const hi = max ?? Math.max(1e-12, ...items.map(i => i.value))
  const bw = (W - L - R) / Math.max(1, items.length)
  const sy = (v: number) => H - B - (v / hi) * (H - T - B)
  const ticks = Array.from({ length: 4 }, (_, i) => (i / 3) * hi)
  const tf = (v: number) => (Math.abs(v) >= 100 ? v.toFixed(0) : Math.abs(v) >= 1 ? v.toFixed(1) : v.toFixed(2))
  return <figure className="edu-fig" data-float="chart" style={{ margin: '0.6rem 0' }}>
    <div dir="ltr">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={aria} className="w-full h-auto edu-chart">
        {ticks.map((v, i) => <g key={i}><line x1={L} x2={W - R} y1={sy(v)} y2={sy(v)} stroke="var(--line)" /><text x={L - 6} y={sy(v) + 4} textAnchor="end" className="ct">{tf(v)}</text></g>)}
        {items.map((it, i) => {
          const x = L + i * bw + bw * 0.15, w = bw * 0.7
          return <g key={i}>
            <rect className="ns-bar" style={{ '--j': i } as React.CSSProperties} x={x} y={sy(it.value)} width={w} height={Math.max(0, H - B - sy(it.value))} fill={it.color ?? LAB_COL[i % LAB_COL.length]} opacity={0.88} rx={2} />
            <text x={L + (i + 0.5) * bw} y={H - B + 14} textAnchor="middle" className="ct">{it.label}</text>
            <text x={L + (i + 0.5) * bw} y={Math.max(T + 8, sy(it.value) - 4)} textAnchor="middle" className="ct">{Number.isInteger(it.value) ? it.value : it.value.toFixed(2)}</text>
          </g>
        })}
        <line x1={L} x2={W - R} y1={H - B} y2={H - B} stroke="var(--muted)" /><line x1={L} x2={L} y1={T} y2={H - B} stroke="var(--muted)" />
        <text transform={`translate(12 ${(T + H - B) / 2}) rotate(-90)`} textAnchor="middle" className="cl">{yLabel}</text>
      </svg>
    </div>
  </figure>
}

/** Deterministic table. Cells may contain inline $math$. */
export function DataTable({ head, rows, caption }: { head: string[]; rows: React.ReactNode[][]; caption?: string }) {
  return <div className="edu-tablewrap" style={{ margin: '0.7rem 0' }}>
    {caption && <div className="edu-tcap">{caption}</div>}
    <div className="edu-scroll"><table className="edu-table"><thead><tr>{head.map((h, i) => <th key={i}>{h}</th>)}</tr></thead>
      <tbody>{rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j}>{c}</td>)}</tr>)}</tbody></table></div>
  </div>
}

/** Frame ticker for the play buttons: returns (tick, setActive). Effect-free loops are avoided so tests stay deterministic. */
export function useTicker(ms = 420): { tick: number; active: boolean; toggle: () => void; reset: () => void } {
  const [tick, setTick] = useState(0)
  const [active, setActive] = useState(false)
  useEffect(() => {
    if (!active) return
    const id = setInterval(() => setTick(t => t + 1), ms)
    return () => clearInterval(id)
  }, [active, ms])
  return { tick, active, toggle: () => setActive(a => !a), reset: () => { setActive(false); setTick(0) } }
}

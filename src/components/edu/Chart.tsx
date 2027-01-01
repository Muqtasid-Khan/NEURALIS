import { useEffect, useRef, useState, type CSSProperties } from 'react'
import type { ChartSpec, Series } from '../../content/types'
import { useReducedMotion } from '../../state/prefs'
import Rich from './Rich'

const COL = ['#13B8A6', '#E8B45B', '#7aa7ff', '#e07a8f', '#91A4B5', '#AED581']
function ticks(lo: number, hi: number, n = 6) {
  const span = hi - lo || 1, raw = span / n, mag = Math.pow(10, Math.floor(Math.log10(raw))), f = raw / mag, step = (f < 1.5 ? 1 : f < 3 ? 2 : f < 7 ? 5 : 10) * mag
  const out: number[] = []; for (let v = Math.ceil(lo / step - 1e-9) * step; v <= hi + 1e-9; v += step) out.push(+v.toFixed(10)); return out
}
const fmt = (v: number) => Math.abs(v) >= 1000 || (Math.abs(v) > 0 && Math.abs(v) < 0.01) ? v.toExponential(0) : String(+v.toPrecision(3))

/** Two chart datasets can be tweened only when every series, kind and point count matches. */
export function sameSeriesShape(a: Series[], b: Series[]): boolean {
  return a.length === b.length && a.every((s, i) => (s.kind ?? 'line') === (b[i].kind ?? 'line') && s.pts.length === b[i].pts.length)
}

/** Linear interpolation between two same-shaped chart datasets; `t` is clamped to 0..1. */
export function interpolateSeries(from: Series[], to: Series[], t: number): Series[] {
  if (!sameSeriesShape(from, to)) return to
  const k = Math.min(1, Math.max(0, t))
  return to.map((s, i) => ({
    ...s,
    pts: s.pts.map((p, j) => {
      const q = from[i].pts[j]
      return [q[0] + (p[0] - q[0]) * k, q[1] + (p[1] - q[1]) * k] as [number, number]
    }),
  }))
}

export default function Chart({ spec }: { spec: ChartSpec }) {
  const [pv, setPv] = useState<Record<string, number>>(() => Object.fromEntries((spec.params ?? []).map(p => [p.id, p.init])))
  const target: Series[] = spec.build ? spec.build(pv) : spec.series ?? []
  const sig = target.map(s => `${s.kind ?? 'line'}:${s.pts.map(p => `${p[0]},${p[1]}`).join(';')}`).join('|')
  const reduced = useReducedMotion()
  const [series, setSeries] = useState<Series[]>(target)
  const fromRef = useRef<Series[]>(target)
  const sigRef = useRef(sig)
  const rafRef = useRef(0)

  // Recompute the chart with a short eased tween so sliders feel continuous instead of snapping.
  useEffect(() => {
    const to = target
    const from = fromRef.current
    if (reduced || sig === sigRef.current) {
      sigRef.current = sig
      fromRef.current = to
      if (reduced) setSeries(to)
      return
    }
    sigRef.current = sig
    if (!sameSeriesShape(from, to)) {
      fromRef.current = to
      setSeries(to)
      return
    }
    const start = performance.now(), duration = 280
    cancelAnimationFrame(rafRef.current)
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration)
      const eased = 1 - Math.pow(1 - t, 3)
      const next = interpolateSeries(from, to, eased)
      fromRef.current = next
      setSeries(next)
      if (t < 1) rafRef.current = requestAnimationFrame(tick)
      else { fromRef.current = to; setSeries(to) }
    }
    rafRef.current = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafRef.current)
    // `sig` captures the target dataset; `target` is rebuilt from the same spec on each render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sig, reduced])

  const W = spec.square ? 420 : 560, H = spec.square ? 420 : 360, L = 58, R = 14, T = 16, B = 54
  const all = series.flatMap(s => s.pts), xs = all.map(p => p[0]), ys = all.map(p => p[1])
  const bar = series.some(s => s.kind === 'bar')
  let x0 = spec.xMin ?? Math.min(...xs), x1 = spec.xMax ?? Math.max(...xs), y0 = spec.yMin ?? Math.min(...ys), y1 = spec.yMax ?? Math.max(...ys)
  if (bar) { x0 = spec.xMin ?? -0.6; x1 = spec.xMax ?? (spec.xCats?.length ?? 1) - 0.4; y0 = Math.min(0, y0) }
  if (x0 === x1) { x0 -= 1; x1 += 1 } if (y0 === y1) { y0 -= 1; y1 += 1 }
  if (spec.yMin === undefined && !bar) { const pad = (y1 - y0) * 0.06; y0 -= pad } if (spec.yMax === undefined) y1 += (y1 - y0) * 0.06
  const sx = (v: number) => L + (v - x0) / (x1 - x0) * (W - L - R), sy = (v: number) => H - B - (v - y0) / (y1 - y0) * (H - T - B)
  const xt = bar ? (spec.xCats ?? []).map((_, i) => i) : ticks(x0, x1), yt = ticks(y0, y1)
  return (
    <figure className="edu-fig" data-float="chart">
      <figcaption className="edu-figtitle"><Rich text={spec.title} /></figcaption>
      <div dir="ltr" className={spec.square ? 'max-w-md mx-auto' : ''}>
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={spec.title.replace(/\$/g, "")} className="w-full h-auto edu-chart">
          {yt.map(v => <g key={'y' + v}><line x1={L} x2={W - R} y1={sy(v)} y2={sy(v)} stroke="var(--line)" /><text x={L - 6} y={sy(v) + 4} textAnchor="end" className="ct">{fmt(v)}</text></g>)}
          {xt.map(v => <g key={'x' + v}><line x1={sx(v)} x2={sx(v)} y1={T} y2={H - B} stroke="var(--line)" /><text x={sx(v)} y={H - B + 17} textAnchor="middle" className="ct">{bar ? spec.xCats![v] : fmt(v)}</text></g>)}
          <line x1={L} x2={W - R} y1={H - B} y2={H - B} stroke="var(--muted)" /><line x1={L} x2={L} y1={T} y2={H - B} stroke="var(--muted)" />
          {x0 < 0 && x1 > 0 && !bar && <line x1={sx(0)} x2={sx(0)} y1={T} y2={H - B} stroke="var(--muted)" strokeDasharray="2 3" />}
          {y0 < 0 && y1 > 0 && <line x1={L} x2={W - R} y1={sy(0)} y2={sy(0)} stroke="var(--muted)" strokeDasharray="2 3" />}
          {series.map((s, i) => { const c = COL[i % COL.length], kind = s.kind ?? 'line'
            if (kind === 'bar') { const bw = (W - L - R) / (x1 - x0) * 0.6 / series.filter(q => q.kind === 'bar').length, k = series.filter(q => q.kind === 'bar').indexOf(s)
              return <g key={i}>{s.pts.map((p, j) => <rect key={j} className="ns-bar" style={{ '--j': j } as CSSProperties} x={sx(p[0]) - bw * series.filter(q => q.kind === 'bar').length / 2 + k * bw} y={sy(Math.max(p[1], 0))} width={bw} height={Math.abs(sy(p[1]) - sy(0))} fill={c} opacity={0.85} />)}</g> }
            if (kind === 'scatter') return <g key={i}>{s.pts.map((p, j) => <circle key={j} className="ns-dot" style={{ '--j': Math.min(j, 30) } as CSSProperties} cx={sx(p[0])} cy={sy(p[1])} r={3.2} fill={c} opacity={0.85} />)}</g>
            return <polyline key={i} className={s.dashed ? undefined : 'ns-series-line'} pathLength={s.dashed ? undefined : 1} fill="none" stroke={c} strokeWidth={s.dashed ? 1.6 : 2.4} strokeDasharray={s.dashed ? '6 5' : undefined} strokeLinejoin="round" points={s.pts.map(p => `${sx(p[0]).toFixed(1)},${sy(p[1]).toFixed(1)}`).join(' ')} /> })}
          <text x={(L + W - R) / 2} y={H - 8} textAnchor="middle" className="cl">{spec.xLabel}</text>
          <text transform={`translate(14 ${(T + H - B) / 2}) rotate(-90)`} textAnchor="middle" className="cl">{spec.yLabel}</text>
        </svg>
      </div>
      <ul className="edu-legend">{target.map((s, i) => <li key={i}><i style={{ background: COL[i % COL.length], opacity: s.dashed ? 0.55 : 1 }} /><Rich text={s.name} /></li>)}</ul>
      {spec.params?.length ? <div className="edu-params" dir="rtl">{spec.params.map(p => (
        <label key={p.id}><span><span>{p.label}</span><b dir="ltr">{pv[p.id]}</b></span>
          <input type="range" min={p.min} max={p.max} step={p.step} value={pv[p.id]} onChange={e => setPv({ ...pv, [p.id]: +e.target.value })} /></label>))}</div> : null}
      <p className="edu-caption"><Rich text={spec.caption} /></p>
    </figure>)
}

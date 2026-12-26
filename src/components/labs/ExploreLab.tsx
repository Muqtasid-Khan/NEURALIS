import { useMemo, useState } from 'react'
import { LabShell, Range, Picker, StatGrid, LAB_COL } from './parts'
import { LABS_SPEC } from '../../ml/explore'
export default function ExploreLab({ id }: { id: string }) {
  const spec = LABS_SPEC[id]
  const [v, setV] = useState(() => spec.controls.map(c => (c.length === 5 ? c[4] : 0)))
  const set = (i: number) => (n: number) => setV(p => p.map((x, j) => (j === i ? n : x)))
  const d = useMemo(() => spec.run(v), [spec, v])
  const all = [...d.dots, ...d.cells, ...d.lines.flat()]
  const bounds = [0, 1].map(k => { const n = all.map(p => p[k]), lo = Math.min(...n), hi = Math.max(...n); return { lo, hi, span: hi - lo || 1 } })
  const [bx, by] = bounds, unit = Math.min(266 / bx.span, 250 / by.span)
  const X = (q: number) => 44 + (q - bx.lo) * (d.equal ? unit : 266 / bx.span), Y = (q: number) => 265 - (q - by.lo) * (d.equal ? unit : 250 / by.span)
  const tick = (n: number) => String(Number(n.toPrecision(3))), shade = (c: number) => (c === 0 ? LAB_COL[0] : LAB_COL[1])
  return <LabShell title={spec.title} lead={spec.lead} note="Synthetic data." controls={<>{spec.controls.map((c, i) => c.length === 5 ? <Range key={c[0]} label={c[0]} v={v[i]} set={set(i)} min={c[1]} max={c[2]} step={c[3]} /> : <Picker key={c[0]} label={c[0]} value={String(v[i])} options={c[1].map((name, k) => ({ id: String(k), name }))} onChange={k => set(i)(Number(k))} />)}</>}>
    <svg viewBox="0 0 320 300" role="img" aria-label={`${spec.title}: ${d.y} against ${d.x}`} style={{ width: '100%', maxWidth: 560, height: 'auto', display: 'block', margin: '0 auto' }}>
      {d.cells.map((c, i) => <rect key={i} x={X(c[0]) - 6.4} y={Y(c[1]) - 6} width="12.8" height="12" fill={c[2] === 0 || c[2] === 1 ? shade(c[2]) : LAB_COL[2]} opacity={c[2] === 0 || c[2] === 1 ? 0.22 : 0.08 + 0.8 * Math.max(0, Math.min(1, c[2]))} />)}
      {d.lines.map((l, i) => <polyline key={i} fill="none" strokeWidth="2" stroke={LAB_COL[i % 6]} points={l.map(p => `${X(p[0])},${Y(p[1])}`).join(' ')} />)}
      {d.dots.map((p, i) => <circle key={i} cx={X(p[0])} cy={Y(p[1])} r={p[2] >= 10 ? 7 : 2.8} fill={p[2] >= 10 ? 'none' : LAB_COL[p[2] % 6]} stroke={p[2] >= 10 ? LAB_COL[(p[2] - 10) % 6] : 'none'} strokeWidth="3" />)}
      <g fontSize="11" fill="currentColor" opacity="0.8"><text x={X(bx.lo)} y="280">{tick(bx.lo)}</text><text x={X(bx.hi)} y="280" textAnchor="end">{tick(bx.hi)}</text><text x="40" y={Y(by.lo)} textAnchor="end">{tick(by.lo)}</text><text x="40" y={Y(by.hi) + 4} textAnchor="end">{tick(by.hi)}</text></g>
      <text x="170" y="294" textAnchor="middle" fontSize="12" fill="currentColor">{d.x}</text><text x="9" y="140" textAnchor="middle" fontSize="12" fill="currentColor" transform="rotate(-90 9 140)">{d.y}</text>
    </svg>
    <StatGrid items={d.stats} />
  </LabShell>
}

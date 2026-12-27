import { useState } from 'react'
import { LabShell, Range, Picker, StatGrid, DataTable, LAB_COL } from './parts'
import { CASES, optimum, simplex } from '../../ml/lp'
const f = (v: number) => String(Number(v.toFixed(4)))
export default function SimplexLab() {
  const [k, setK] = useState(0), [c, setC] = useState(CASES[0].lp.c), [step, setStep] = useState(0)
  const lp = { ...CASES[k].lp, c }, r = optimum(lp), s = lp.b.every(v => v >= 0) ? simplex(lp) : null
  const t = s?.steps[Math.min(step, s.steps.length - 1)], names = ['x1', 'x2', ...lp.b.map((_, i) => `s${i + 1}`)]
  const top = Math.max(8, ...r.v.flat()) * 1.1, X = (x: number) => 35 + 270 * x / top, Y = (y: number) => 270 - 255 * y / top
  const mid = r.v.reduce((a, p) => [a[0] + p[0] / r.v.length, a[1] + p[1] / r.v.length], [0, 0])
  const hull = [...r.v].sort((p, q) => Math.atan2(p[1] - mid[1], p[0] - mid[0]) - Math.atan2(q[1] - mid[1], q[0] - mid[0]))
  const line = (a: number, b: number, rhs: number) => (Math.abs(b) > 1e-9 ? [[0, rhs / b], [top, (rhs - a * top) / b]] : [[rhs / a, 0], [rhs / a, top]])
  return <LabShell title="Linear programming and simplex" lead="Maximise c1·x1 + c2·x2 with x1, x2 ≥ 0. Follow the pivots and see them as corner points." controls={<>
    <Picker label="Problem" value={String(k)} options={CASES.map((x, i) => ({ id: String(i), name: x.name }))} onChange={v => { setK(Number(v)); setC(CASES[Number(v)].lp.c); setStep(0) }} />
    <Range label="c1" v={c[0]} set={v => { setC([v, c[1]]); setStep(0) }} min={0} max={10} step={0.5} />
    <Range label="c2" v={c[1]} set={v => { setC([c[0], v]); setStep(0) }} min={0} max={10} step={0.5} />
    {s && <Range label="Simplex step" v={step} set={setStep} min={0} max={Math.max(1, s.steps.length - 1)} step={1} />}
  </>}>
    <svg viewBox="0 0 320 300" role="img" aria-label={`Feasible region, ${r.status}`} style={{ width: '100%', maxWidth: 520, height: 'auto', display: 'block', margin: '0 auto' }}>
      <svg x="0" y="0" width="320" height="300" viewBox="0 0 320 300">
        <clipPath id="lpclip"><rect x="35" y="15" width="270" height="255" /></clipPath>
        <g clipPath="url(#lpclip)">
          {r.status !== 'unbounded' && <polygon points={hull.map(p => `${X(p[0])},${Y(p[1])}`).join(' ')} fill={LAB_COL[0]} opacity="0.25" />}
          {lp.A.map((a, i) => { const [p, q] = line(a[0], a[1], lp.b[i]); return <line key={i} x1={X(p[0])} y1={Y(p[1])} x2={X(q[0])} y2={Y(q[1])} stroke={LAB_COL[(i + 1) % 6]} strokeWidth="1.5" /> })}
          {r.best.length > 0 && (c[0] || c[1]) ? (([p, q]) => <line x1={X(p[0])} y1={Y(p[1])} x2={X(q[0])} y2={Y(q[1])} stroke="currentColor" strokeDasharray="5" />)(line(c[0], c[1], r.z)) : null}
        </g>
        {r.v.map((p, i) => <circle key={i} cx={X(p[0])} cy={Y(p[1])} r="3.5" fill="currentColor" />)}
        {r.best.map((p, i) => <circle key={i} cx={X(p[0])} cy={Y(p[1])} r="8" fill="none" stroke={LAB_COL[1]} strokeWidth="2.5" />)}
        <g fontSize="11" fill="currentColor"><text x="35" y="285">0</text><text x="305" y="285" textAnchor="end">x1 = {f(top)}</text><text x="30" y="20" textAnchor="end">x2</text></g>
      </svg>
    </svg>
    <StatGrid items={[['status', r.status], ['maximum z', Number.isFinite(r.z) ? f(r.z) : '—']]} />
    <DataTable head={['x1', 'x2', 'z']} rows={r.v.map(p => [f(p[0]), f(p[1]), f(c[0] * p[0] + c[1] * p[1])])} caption="Feasible corner points (dashed line: objective at the optimum)." />
    {t ? <><p>{t.note}</p><DataTable head={['basic', ...names, 'rhs']} rows={t.rows.map((row, i) => [i < t.basis.length ? names[t.basis[i]] : 'z', ...row.map(f)])} caption={`Tableau ${Math.min(step, s!.steps.length - 1) + 1} of ${s!.steps.length}. Final status: ${s!.status}.`} /></> : <p>A negative right-hand side has no slack-only starting basis. This needs Phase I, which the lab does not implement.</p>}
  </LabShell>
}

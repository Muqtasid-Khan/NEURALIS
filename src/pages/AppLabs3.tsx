import { useMemo, useState } from 'react'
import { Lab, Slider, Stat } from '../components/ui'
import { formatNumber } from '../lib/format'
import { churnModel, breakEven, cloud, project, scoreMap, windowAt, COLS, ROWS } from '../ml/apps3'
import { FW, FH } from '../ml/apps'
const f = (v: number) => formatNumber(v, 4)
const svg = 'w-full h-auto rounded-xl border'
export function ChurnLab() {
  const [tenure, setTenure] = useState(12), [calls, setCalls] = useState(4), [charge, setCharge] = useState(70), [cost, setCost] = useState(10), [value, setValue] = useState(100)
  const m = useMemo(churnModel, []), p = m.prob([tenure, calls, charge]), t = breakEven(cost, value, 0.5), c = m.matrix(t)
  return <Lab title="Customer churn demonstrator" intro="Logistic regression estimates churn risk; costs decide whom to contact." math={<div>contact if p &gt; cost / (success × value), success = 0.5</div>} note="Synthetic customers. Metrics are from 100 held-out rows and say nothing about a real business."
    controls={<><Slider label="Tenure (months)" v={tenure} set={setTenure} min={0} max={72} /><Slider label="Support calls" v={calls} set={setCalls} min={0} max={8} /><Slider label="Monthly charge" v={charge} set={setCharge} min={20} max={120} /><Slider label="Offer cost" v={cost} set={setCost} min={0} max={50} /><Slider label="Customer value" v={value} set={setValue} min={20} max={300} step={10} /></>}>
    <div className="h-4 rounded-full border overflow-hidden relative" role="img" aria-label="Churn probability against the break-even threshold"><div style={{ width: `${p * 100}%`, height: '100%', background: '#f59e0b' }} /><div className="absolute inset-y-0" style={{ left: `${Math.min(1, t) * 100}%`, width: 2, background: 'var(--text)' }} /></div>
    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mt-4"><Stat k="Churn probability" v={f(p)} /><Stat k="Break-even threshold" v={f(t)} /><Stat k="Decision" v={p > t ? 'contact' : 'do not contact'} /><Stat k="Precision" v={f(c.precision)} /><Stat k="Recall" v={f(c.recall)} /><Stat k="AUC" v={f(m.auc)} /></div>
  </Lab>
}
export function DimRedLab() {
  const [angle, setAngle] = useState(0), [noise, setNoise] = useState(0.4), [ring, setRing] = useState(0)
  const X = useMemo(() => cloud(ring ? 'ring' : 'line', noise, 6), [ring, noise]), r = project(X, angle)
  const px = (v: number) => 60 + v * 8, py = (v: number) => 60 - v * 8
  return <Lab title="Dimensionality reduction studio" intro="Choose a direction, project 2D points onto it and compare with the best linear choice." math={<div>share = Var(vᵀ(x − mean)) / total variance ≤ λ₁ / (λ₁ + λ₂)</div>} note="Synthetic points. Only linear projections are shown."
    controls={<><Slider label="Direction (degrees)" v={angle} set={setAngle} min={0} max={180} /><Slider label="Noise" v={noise} set={setNoise} min={0} max={1.5} step={0.1} /><Slider label="Shape (0 line, 1 ring)" v={ring} set={setRing} min={0} max={1} /></>}>
    <svg viewBox="0 0 120 120" className={svg} role="img" aria-label="Points and their projections onto the chosen direction">
      <line x1={px(r.mean[0] - 7 * r.v[0])} y1={py(r.mean[1] - 7 * r.v[1])} x2={px(r.mean[0] + 7 * r.v[0])} y2={py(r.mean[1] + 7 * r.v[1])} stroke="var(--muted)" />
      {X.map((q, i) => <g key={i}><circle cx={px(q[0])} cy={py(q[1])} r="0.9" fill="#2dd4bf" /><circle cx={px(r.mean[0] + r.t[i] * r.v[0])} cy={py(r.mean[1] + r.t[i] * r.v[1])} r="0.7" fill="#f59e0b" /></g>)}
    </svg>
    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mt-4"><Stat k="Variance kept" v={f(r.share)} /><Stat k="Best possible (PCA)" v={f(r.best)} /><Stat k="Reconstruction error" v={f(r.error)} /></div>
  </Lab>
}
export function FaceDemoLab() {
  const [i, setI] = useState(135), [noise, setNoise] = useState(0)
  const m = useMemo(() => scoreMap(noise / 100), [noise]), w = windowAt(i), best = m.scores.indexOf(Math.max(...m.scores))
  const grey = (v: number) => { const c = Math.round(255 * Math.min(1, Math.max(0, v))); return `rgb(${c},${c},${c})` }
  return <Lab title="Face detection scanner" intro="Move one window across the image and watch its live score. The map shows the score at every position." math={<div>{COLS} × {ROWS} = {COLS * ROWS} windows of 8 × 8 pixels</div>} note="Schematic synthetic image and hand-written features; not a trained detector and not recognition."
    controls={<><Slider label="Window number" v={i} set={setI} min={0} max={COLS * ROWS - 1} /><Slider label="Noise (%)" v={noise} set={setNoise} min={0} max={15} /></>}>
    <svg viewBox={`0 0 ${FW} ${FH}`} className={svg} role="img" aria-label="Image with the scanning window">
      {m.img.flatMap((row, y) => row.map((v, x) => <rect key={`${x}-${y}`} x={x} y={y} width="1.05" height="1.05" fill={grey(v)} />))}
      <rect x={w.x} y={w.y} width="8" height="8" fill="none" stroke="#2dd4bf" strokeWidth="0.4" />
    </svg>
    <svg viewBox={`0 0 ${COLS} ${ROWS}`} className={svg + ' mt-3'} role="img" aria-label="Score map">
      {m.scores.map((s, k) => <rect key={k} x={k % COLS} y={Math.floor(k / COLS)} width="1.05" height="1.05" fill={grey(s)} />)}
      <rect x={w.x} y={w.y} width="1" height="1" fill="none" stroke="#f59e0b" strokeWidth="0.3" />
    </svg>
    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mt-4"><Stat k="Score here" v={f(m.scores[i])} /><Stat k="Position (x, y)" v={`${w.x}, ${w.y}`} /><Stat k="Highest score" v={f(m.scores[best])} /></div>
  </Lab>
}

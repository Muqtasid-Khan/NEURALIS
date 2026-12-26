import { useMemo, useState } from 'react'
import { Lab, Slider, Stat } from '../components/ui'
import { formatNumber } from '../lib/format'
import { FW, FH, scene, detect, students, fitLinear, predict, errors, segment } from '../ml/apps'
const C = ['#2dd4bf', '#f59e0b', '#a78bfa', '#f472b6', '#60a5fa']
const svg = 'w-full h-auto rounded-xl border'
const f = (v: number) => formatNumber(v, 4)
export function FaceLab() {
  const [t, setT] = useState(0.6), [noise, setNoise] = useState(4)
  const img = useMemo(() => scene(noise / 100, 3), [noise]), r = useMemo(() => detect(img, t), [img, t])
  return <Lab title="Face detection demonstrator" intro="Slide an 8 by 8 window, score two brightness contrasts, keep scores above a threshold and remove overlaps." math={<div>score = (cheeks − eyes) + (bridge − eyes)</div>} note="Schematic synthetic pattern and hand-written features. Not a trained face detector and not face recognition."
    controls={<><Slider label="Threshold" v={t} set={setT} min={0.2} max={0.9} step={0.05} /><Slider label="Noise (%)" v={noise} set={setNoise} min={0} max={15} /></>}>
    <svg viewBox={`0 0 ${FW} ${FH}`} className={svg} role="img" aria-label={`${r.kept.length} boxes detected`}>
      {img.flatMap((row, y) => row.map((v, x) => { const c = Math.round(255 * Math.min(1, Math.max(0, v))); return <rect key={`${x}-${y}`} x={x} y={y} width="1.05" height="1.05" fill={`rgb(${c},${c},${c})`} /> }))}
      {r.kept.map(b => <rect key={`${b.x}-${b.y}`} x={b.x} y={b.y} width="8" height="8" fill="none" stroke={C[0]} strokeWidth="0.35" />)}
    </svg>
    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mt-4"><Stat k="Windows passing" v={r.candidates} /><Stat k="Boxes after suppression" v={r.kept.length} /><Stat k="Best score" v={r.kept.length ? f(r.kept[0].score) : '—'} /></div>
  </Lab>
}
export function StudentLab() {
  const [h, setH] = useState(5), [a, setA] = useState(80), [p, setP] = useState(65), [noise, setNoise] = useState(5)
  const m = useMemo(() => { const d = students(120, noise, 11), tr = d.slice(0, 90), te = d.slice(90), w = fitLinear(tr.map(s => s.x), tr.map(s => s.y)); const y = te.map(s => s.y), yh = te.map(s => predict(w, s.x)); return { w, y, yh, e: errors(y, yh) } }, [noise])
  return <Lab title="Student performance predictor" intro="Fit a linear model to 90 synthetic students and check it on 30 others." math={<div>ŷ = w₀ + w₁·hours + w₂·attendance + w₃·prior</div>} note="Synthetic data. A demonstration only: never use it to judge a real student."
    controls={<><Slider label="Study hours per week" v={h} set={setH} min={0} max={10} /><Slider label="Attendance (%)" v={a} set={setA} min={50} max={100} /><Slider label="Prior score" v={p} set={setP} min={30} max={95} /><Slider label="Data noise" v={noise} set={setNoise} min={0} max={15} /></>}>
    <svg viewBox="0 0 120 120" className={svg} role="img" aria-label="Actual against predicted scores on test data">
      <line x1="10" y1="110" x2="110" y2="10" stroke="var(--muted)" strokeDasharray="2" />
      {m.y.map((v, i) => <circle key={i} cx={10 + m.yh[i]} cy={110 - v} r="1.4" fill={C[0]} />)}
      <text x="60" y="118" fontSize="4" textAnchor="middle" fill="var(--muted)">predicted (0 to 100)</text><text x="3" y="60" fontSize="4" textAnchor="middle" transform="rotate(-90 3 60)" fill="var(--muted)">actual</text>
    </svg>
    <div className="grid grid-cols-2 gap-3 mt-4"><Stat k="Predicted score" v={f(predict(m.w, [h, a, p]))} /><Stat k="Test MAE" v={f(m.e.mae)} /><Stat k="Test RMSE" v={f(m.e.rmse)} /><Stat k="Test R²" v={f(m.e.r2)} /></div>
  </Lab>
}
export function SegmentLab() {
  const [k, setK] = useState(3), [spread, setSpread] = useState(1), [seed, setSeed] = useState(2), [spend, setSpend] = useState(80), [visits, setVisits] = useState(8)
  const m = useMemo(() => segment(k, spread, seed), [k, spread, seed]), mine = m.assign([spend, visits])
  const px = (v: number) => 10 + Math.min(200, v) / 2, py = (v: number) => 110 - Math.min(20, v) * 5
  return <Lab title="Customer segmentation studio" intro="k-Means on standardised spend and visits. Move the diamond to see which segment a customer joins." math={<div>z = (x − mean) / sd, then assign to the nearest centroid</div>} note="Synthetic customers. Segments are descriptions of this sample, not facts about people."
    controls={<><Slider label="Segments k" v={k} set={setK} min={2} max={5} /><Slider label="Data spread" v={spread} set={setSpread} min={0.5} max={2} step={0.1} /><Slider label="Seed" v={seed} set={setSeed} min={1} max={20} /><Slider label="Customer spend" v={spend} set={setSpend} min={0} max={200} /><Slider label="Customer visits" v={visits} set={setVisits} min={0} max={20} /></>}>
    <svg viewBox="0 0 120 120" className={svg} role="img" aria-label="Customers coloured by segment">
      {m.raw.map((r, i) => <circle key={i} cx={px(r[0])} cy={py(r[1])} r="1" fill={C[m.labels[i]]} />)}
      {m.cents.map((c, i) => <circle key={i} cx={px(c[0])} cy={py(c[1])} r="3" fill={C[i]} stroke="var(--text)" />)}
      <rect x={px(spend) - 2} y={py(visits) - 2} width="4" height="4" transform={`rotate(45 ${px(spend)} ${py(visits)})`} fill={C[mine]} stroke="var(--text)" />
      <text x="60" y="118" fontSize="4" textAnchor="middle" fill="var(--muted)">spend (0 to 200)</text><text x="3" y="60" fontSize="4" textAnchor="middle" transform="rotate(-90 3 60)" fill="var(--muted)">visits (0 to 20)</text>
    </svg>
    <ul className="mt-4 text-sm space-y-1">{m.cents.map((c, i) => <li key={i} style={{ fontWeight: i === mine ? 700 : 400 }}><span style={{ color: C[i] }}>●</span> Segment {i + 1}: spend {f(c[0])}, visits {f(c[1])}: {m.describe(c)}</li>)}</ul>
  </Lab>
}

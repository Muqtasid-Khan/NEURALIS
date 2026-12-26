import { useMemo, useState } from 'react'
import { Lab, Slider } from '../ui'
import { formatNumber } from '../../lib/format'
import { predict } from '../../ml/apps'
import { NAMES, effects, studentModel } from '../../ml/studentExplain'

const f = (v: number) => formatNumber(v, 3)
const signed = (v: number) => `${v < 0 ? '−' : '+'}${f(Math.abs(v))}`
const UP = '#2dd4bf', DOWN = '#f59e0b'
const RANGE = [[0, 10, 0.5], [50, 100, 1], [30, 95, 1]]
function Bars({ values }: { values: number[] }) {
  const max = Math.max(1, ...values.map(Math.abs))
  return <ul className="text-sm space-y-2">{values.map((v, i) => <li key={i}>
    <div className="flex justify-between"><span>{NAMES[i]}</span><span>{signed(v)} points</span></div>
    <div className="relative h-3 rounded" style={{ background: 'var(--line)' }} aria-hidden="true">
      <span className="absolute h-3" style={{ left: `${v < 0 ? 50 - 50 * Math.abs(v) / max : 50}%`, width: `${50 * Math.abs(v) / max}%`, background: v < 0 ? DOWN : UP }} />
      <span className="absolute h-3 w-px left-1/2" style={{ background: 'var(--text)' }} />
    </div></li>)}</ul>
}
function Scatter({ x, y, label, zero }: { x: number[]; y: number[]; label: string; zero?: boolean }) {
  const all = zero ? x : [...x, ...y], lo = Math.min(...all), hi = Math.max(...all), ym = Math.max(1, ...y.map(Math.abs))
  const px = (v: number) => 8 + 104 * (v - lo) / (hi - lo || 1)
  const py = (v: number) => zero ? 55 - 48 * v / ym : 104 - 96 * (v - lo) / (hi - lo || 1)
  return <figure className="text-sm"><figcaption>{label}</figcaption>
    <svg viewBox="0 0 120 112" className="w-full h-auto rounded-xl border" role="img" aria-label={label}>
      <line x1="8" x2="112" y1={zero ? 55 : 104} y2={zero ? 55 : 8} stroke="var(--muted)" strokeDasharray="2" />
      {x.map((v, i) => <circle key={i} cx={px(v)} cy={py(y[i])} r="1.6" fill={UP} />)}
    </svg><span>{zero ? `Predicted ${f(lo)} to ${f(hi)}; residuals within ±${f(ym)}` : `Both axes ${f(lo)} to ${f(hi)}`}</span></figure>
}
export default function StudentExplainLab() {
  const [a, setA] = useState([5, 80, 65]), [b, setB] = useState([8, 80, 65]), [noise, setNoise] = useState(5), [set, setSet] = useState<'test' | 'train'>('test')
  const m = useMemo(() => studentModel(noise), [noise])
  const ya = predict(m.w, a), yb = predict(m.w, b), d = m[set]
  const sliders = (who: string, v: number[], put: (n: number[]) => void) => RANGE.map(([lo, hi, step], i) =>
    <Slider key={who + i} label={`${who}: ${NAMES[i]}`} v={v[i]} set={n => put(v.map((o, j) => j === i ? n : o))} min={lo} max={hi} step={step} />)
  return <Lab title="Student performance predictor" intro="See how a linear model builds a score, term by term, and how far off it is."
    math={<><div>ŷ = w₀ + w₁·hours + w₂·attendance + w₃·prior</div><div>residual e = y − ŷ</div><div>MAE = mean |e|, MSE = mean e², R² = 1 − Σe² / Σ(y − ȳ)²</div></>}
    note="Synthetic data: 90 training and 30 test students from a known linear rule plus noise. A demonstration only: never use it to judge a real student."
    controls={<>{sliders('Profile A', a, setA)}<Slider label="Data noise (refits the model)" v={noise} set={setNoise} min={0} max={15} /></>}>
    <p className="text-lg" aria-live="polite">Predicted score for profile A: <strong className="text-3xl">{f(ya)}</strong></p>
    {(ya > 100 || ya < 0) && <p className="text-sm">A linear model is not limited to 0 to 100, so this value is outside the score scale.</p>}
    <h3 className="mt-4 font-semibold">Compared with the average training student ({f(m.baseline)})</h3>
    <Bars values={effects(m.w, m.mean, a)} />
    <p className="text-sm mt-2">Teal raises the score, amber lowers it. Averages: {m.mean.map((v, i) => `${NAMES[i]} ${f(v)}`).join(', ')}.</p>
    <h3 className="mt-5 font-semibold">Exact calculation</h3>
    <table className="text-sm w-full"><thead><tr className="text-left"><th>Term</th><th>Coefficient × value</th><th>Points</th></tr></thead><tbody>
      <tr><td>Intercept w₀</td><td>{f(m.w[0])}</td><td>{f(m.w[0])}</td></tr>
      {NAMES.map((n, i) => <tr key={n}><td>{n}</td><td>{f(m.w[i + 1])} × {a[i]}</td><td>{f(m.w[i + 1] * a[i])}</td></tr>)}
      <tr className="font-semibold"><td>Total ŷ</td><td /><td>{f(ya)}</td></tr></tbody></table>
    <p className="text-sm mt-1">Shown values are rounded, so adding them by hand may differ in the last digit. A coefficient is the change in predicted score for one more unit, holding the others fixed. It is not proof of cause.</p>
    <h3 className="mt-5 font-semibold">What if? Profile A against profile B</h3>
    {sliders('Profile B', b, setB)}
    <p className="text-sm my-2">B scores {f(yb)}, A scores {f(ya)}: a difference of {signed(yb - ya)} points (B − A).</p>
    <Bars values={effects(m.w, a, b)} />
    <h3 className="mt-5 font-semibold">How far off is the model?</h3>
    <table className="text-sm w-full"><thead><tr className="text-left"><th>Metric</th><th>Train (90)</th><th>Test (30)</th></tr></thead><tbody>
      {(['mae', 'mse', 'rmse', 'r2'] as const).map(k => <tr key={k}><td>{k === 'r2' ? 'R²' : k.toUpperCase()}</td><td>{f(m.train[k])}</td><td>{f(m.test[k])}</td></tr>)}</tbody></table>
    <p className="text-sm mt-1">MAE is the typical miss in score points. MSE squares each miss, so large misses count more (units: points²); RMSE returns to points. R² is the share of score variation explained compared with always guessing the mean; it can be negative on test data.</p>
    <button className="px-3 py-2 rounded border my-3" style={{ borderColor: 'var(--line)' }} onClick={() => setSet(set === 'test' ? 'train' : 'test')}>Plotting {set} data (switch)</button>
    <div className="grid sm:grid-cols-2 gap-3">
      <Scatter x={d.yh} y={d.y} label="Actual (up) against predicted (across)" />
      <Scatter x={d.yh} y={d.residuals} label="Residual (up) against predicted (across)" zero />
    </div>
    <p className="text-sm mt-3">Residuals scattered evenly around zero are what a suitable linear model looks like. Limits: the data is linear by construction, so results are optimistic; there are only three features and 30 test students; predictions outside the slider ranges seen in training are unreliable.</p>
  </Lab>
}

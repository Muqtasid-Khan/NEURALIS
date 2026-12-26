import { useMemo, useState } from 'react'
import { Lab, Slider, Stat } from '../components/ui'
import { formatNumber } from '../lib/format'
import { predict } from '../ml/apps'
import { houseModel, CORPUS, textNB, rows, impute, confusion, auc } from '../ml/apps2'
const f = (v: number) => formatNumber(v, 4)
const svg = 'w-full h-auto rounded-xl border'
export function HouseLab() {
  const [area, setArea] = useState(120), [beds, setBeds] = useState(3), [age, setAge] = useState(10), [noise, setNoise] = useState(20)
  const m = useMemo(() => houseModel(noise), [noise]), hi = Math.max(...m.y, ...m.yh), lo = Math.min(...m.y, ...m.yh, 0)
  const p = (v: number) => 10 + 100 * (v - lo) / (hi - lo)
  return <Lab title="House price estimator" intro="Linear regression fitted to 90 synthetic houses and tested on 30." math={<div>price = w₀ + w₁·area + w₂·bedrooms + w₃·age</div>} note="Synthetic data in arbitrary thousands. Not a valuation of any real property."
    controls={<><Slider label="Area (m²)" v={area} set={setArea} min={50} max={250} /><Slider label="Bedrooms" v={beds} set={setBeds} min={1} max={5} /><Slider label="Age (years)" v={age} set={setAge} min={0} max={40} /><Slider label="Data noise" v={noise} set={setNoise} min={0} max={60} /></>}>
    <svg viewBox="0 0 120 120" className={svg} role="img" aria-label="Actual against predicted test prices; the dashed line is a perfect prediction">
      <line x1={p(lo)} y1={120 - p(lo)} x2={p(hi)} y2={120 - p(hi)} stroke="var(--muted)" strokeDasharray="2" />
      {m.y.map((v, i) => <circle key={i} cx={p(m.yh[i])} cy={120 - p(v)} r="1.4" fill="#2dd4bf" />)}
      <text x="60" y="118" fontSize="4" textAnchor="middle" fill="var(--muted)">predicted price</text><text x="4" y="60" fontSize="4" textAnchor="middle" transform="rotate(-90 4 60)" fill="var(--muted)">actual price</text>
    </svg>
    <div className="grid grid-cols-2 gap-3 mt-4"><Stat k="Estimate (thousands)" v={f(predict(m.w, [area, beds, age]))} /><Stat k="Test MAE" v={f(m.e.mae)} /><Stat k="Test RMSE" v={f(m.e.rmse)} /><Stat k="Test R²" v={f(m.e.r2)} /></div>
  </Lab>
}
export function TextLab() {
  const [text, setText] = useState('free prize at noon'), [alpha, setAlpha] = useState(1)
  const r = textNB(CORPUS, text, alpha)
  return <Lab title="Spam classification tool" intro="Type a message. Naive Bayes counts its known words." math={<div>P(word | class) = (count + α) / (total + α·|V|)</div>} note="Trained on eight hand-written messages. A teaching demonstration, not a spam filter. Text stays in your browser."
    controls={<><label className="block text-sm mb-4">Your message<textarea className="w-full mt-1 rounded-lg border p-2 bg-transparent" rows={3} maxLength={500} value={text} onChange={e => setText(e.target.value)} /></label><Slider label="Smoothing α" v={alpha} set={setAlpha} min={0.1} max={5} step={0.1} /></>}>
    <div className="grid grid-cols-2 gap-3"><Stat k="P(spam)" v={f(r.spam)} /><Stat k="Decision at 0.5" v={r.spam > 0.5 ? 'spam' : 'not spam'} /></div>
    <div className="h-3 mt-4 rounded-full border overflow-hidden" role="img" aria-label="Spam probability bar"><div style={{ width: `${r.spam * 100}%`, height: '100%', background: '#f59e0b' }} /></div>
    <p className="mt-4 text-sm break-words">Known words used: {r.known.join(', ') || 'none, so the result is the class prior'}</p>
  </Lab>
}
export function EvalLab() {
  const [t, setT] = useState(0.5), [spread, setSpread] = useState(0.15), [missing, setMissing] = useState(10)
  const m = useMemo(() => { const run = (s: number) => { const d = rows(s, missing / 100, 9); return impute(d.slice(0, 200), d.slice(200)) }; const a = run(spread), b = run(spread * 2); return { a, aucA: auc(a.scores, a.y), aucB: auc(b.scores, b.y), roc: Array.from({ length: 101 }, (_, i) => confusion(a.scores, a.y, 1.5 - i / 50)) } }, [spread, missing])
  const c = confusion(m.a.scores, m.a.y, t)
  return <Lab title="Model evaluation workbench" intro="Fill missing values using training rows, then judge model A on test rows and compare it with a noisier model B." math={<div>precision = TP/(TP+FP), recall = TP/(TP+FN)</div>} note="Synthetic scores. A dash means the metric is undefined."
    controls={<><Slider label="Threshold" v={t} set={setT} min={0} max={1} step={0.01} /><Slider label="Model A noise" v={spread} set={setSpread} min={0.05} max={0.3} step={0.01} /><Slider label="Missing values (%)" v={missing} set={setMissing} min={0} max={60} /></>}>
    <svg viewBox="0 0 120 120" className={svg} role="img" aria-label="ROC curve of model A with the current threshold marked">
      <line x1="10" y1="110" x2="110" y2="10" stroke="var(--muted)" strokeDasharray="2" />
      <polyline fill="none" stroke="#2dd4bf" strokeWidth="1.2" points={m.roc.map(q => `${10 + 100 * q.fp / (q.fp + q.tn)},${110 - 100 * q.recall}`).join(' ')} />
      <circle cx={10 + 100 * c.fp / (c.fp + c.tn)} cy={110 - 100 * c.recall} r="2.5" fill="#f59e0b" />
      <text x="60" y="118" fontSize="4" textAnchor="middle" fill="var(--muted)">false positive rate</text><text x="4" y="60" fontSize="4" textAnchor="middle" transform="rotate(-90 4 60)" fill="var(--muted)">recall</text>
    </svg>
    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mt-4"><Stat k="TP / FP" v={`${c.tp} / ${c.fp}`} /><Stat k="FN / TN" v={`${c.fn} / ${c.tn}`} /><Stat k="Accuracy" v={f(c.accuracy)} /><Stat k="Precision" v={f(c.precision)} /><Stat k="Recall" v={f(c.recall)} /><Stat k="F1" v={f(c.f1)} /><Stat k="AUC model A" v={f(m.aucA)} /><Stat k="AUC model B" v={f(m.aucB)} /><Stat k="Imputed value" v={f(m.a.fill)} /></div>
  </Lab>
}

import { formatNumber, formatPercent } from '../lib/format'
import { useEffect, useMemo, useState } from 'react'
import { Lab, Slider, Stat } from '../components/ui'
import { Kind, svmData, svmFit, scores, svmEvaluation } from '../ml/svm'

const COL = ['#E8B45B', '#7aa7ff'], pc = (v: number) => formatPercent(v, 4), N = 36, R = 3.5
const px = (v: number) => ((v + R) / (2 * R)) * 360
const QUIZ: [string, string][] = [
  ['What happens to the margin, typically, as C increases?', 'It narrows or stays the same: slack is penalised more heavily.'],
  ['Which training points affect the decision function?', 'Only those with αᵢ > 0, the support vectors.'],
  ['w = (3, 4). What is the margin width?', '2/‖w‖ = 2/5 = 0.4.'],
  ['What does a very large RBF γ risk?', 'Overfitting: each point gets a very local influence.'],
]

export default function SvmLab() {
  const [shape, setShape] = useState<'blobs' | 'circles'>('blobs'), [kind, setKind] = useState<Kind>('linear')
  const [logC, setC] = useState(0), [g, setG] = useState(1), [noise, setNoise] = useState(0.7), [seed, setSeed] = useState(3)
  const [step, setStep] = useState<number | null>(null), [play, setPlay] = useState(false), [rot, setRot] = useState(35), [zoom, setZoom] = useState(1)
  const C = +(10 ** logC).toPrecision(2)
  const data = useMemo(() => svmData(shape, noise, seed), [shape, noise, seed])
  const full = useMemo(() => svmFit(data.train, C, kind, g), [data, C, kind, g])
  const m = useMemo(() => (step === null ? full : svmFit(data.train, C, kind, g, step)), [data, C, kind, g, step, full])
  const evaluation = useMemo(() => svmEvaluation(data, C, g), [data, C, g])
  useEffect(() => { setStep(null); setPlay(false) }, [data, C, kind, g])
  useEffect(() => {
    if (!play) return
    const t = setInterval(() => setStep(s => { const n = (s ?? 0) + Math.max(1, Math.ceil(full.iter / 60)); if (n >= full.iter) { setPlay(false); return null } return n }), 200)
    return () => clearInterval(t)
  }, [play, full])
  const tr = scores(m.f, data.train), va = scores(m.f, data.val), finalTest = evaluation.test
  // 3D: height is the decision value f(x), clipped to [-2, 2]
  const P = (x: number, y: number, z: number) => { const a = rot * Math.PI / 180, u = x * Math.cos(a) - y * Math.sin(a), v = x * Math.sin(a) + y * Math.cos(a), h = Math.max(-2, Math.min(2, z)); return [180 + 36 * zoom * u, 140 + 18 * zoom * v - 34 * zoom * h] }
  const line = (pts: number[][], i: number) => <polyline key={i} points={pts.map(p => p.join(',')).join(' ')} fill="none" stroke="#5c7f99" strokeWidth=".8" />
  const axis = Array.from({ length: 15 }, (_, i) => -R + (i * R) / 7)
  const pick = (label: string, v: string, opts: string[], set: (s: string) => void) => <label className="block text-sm mb-4">{label}
    <select className="w-full mt-1 border rounded p-2" style={{ background: 'var(--panel)', borderColor: 'var(--line)' }} value={v} onChange={e => set(e.target.value)}>{opts.map(o => <option key={o}>{o}</option>)}</select></label>
  const btn = (t: string, f: () => void) => <button className="border rounded px-3 py-2 text-sm" style={{ borderColor: 'var(--line)' }} onClick={f}>{t}</button>
  return <Lab title="Support Vector Machines" intro="An SVM chooses the boundary with the widest margin between two classes. C sets the price of margin violations; a kernel allows curved boundaries."
    math={<><div>primal: min ½‖w‖² + C Σξᵢ  s.t. yᵢ(wᵀφ(xᵢ)+b) ≥ 1−ξᵢ, ξᵢ ≥ 0</div><div>dual: max Σαᵢ − ½ ΣΣ αᵢαⱼyᵢyⱼK(xᵢ,xⱼ),  0 ≤ αᵢ ≤ C, Σαᵢyᵢ = 0</div><div>f(x) = Σαᵢyᵢ K(xᵢ,x) + b;  class = sign f(x)</div><div>K: xᵀz · (γxᵀz+1)² · exp(−γ‖x−z‖²)</div></>}
    note="Data: synthetic (100 points split 60/20/20 into training, validation and test), generated in your browser. Solver: SMO written from scratch. Ringed points are support vectors; hollow points are test data; validation points are used for kernel selection and are not plotted. Each candidate kernel is fitted on training data only and selected by validation accuracy; the final test metrics are reported for the selected kernel."
    controls={<>{pick('Dataset', shape, ['blobs', 'circles'], s => setShape(s as 'blobs' | 'circles'))}{pick('Kernel', kind, ['linear', 'poly', 'rbf'], s => setKind(s as Kind))}
      <Slider label={`log₁₀ C (C = ${C})`} v={logC} set={setC} min={-2} max={2} step={0.25} />{kind !== 'linear' && <Slider label="γ" v={g} set={setG} min={0.1} max={5} step={0.1} />}
      <Slider label="Noise" v={noise} set={setNoise} min={0.1} max={1.4} step={0.1} /><Slider label="Seed" v={seed} set={setSeed} min={1} max={30} />
      <div className="flex flex-wrap gap-2">{btn(play ? 'Pause' : 'Play training', () => setPlay(!play))}{btn('Step', () => { setPlay(false); setStep(s => Math.min(full.iter, (s ?? 0) + 1)) })}{btn('Reset', () => { setPlay(false); setStep(0) })}{btn('Final', () => { setPlay(false); setStep(null) })}</div>
      <p className="text-sm mt-2 font-mono">iteration {m.iter}/{full.iter} · KKT gap {formatNumber(m.gap, 6)}{step === null && !m.converged ? ' (not converged)' : ''}</p></>}>
    <svg viewBox="0 0 360 360" className="w-full" role="img" aria-label="Decision regions, margin band and support vectors">
      {Array.from({ length: N * N }, (_, i) => { const a = i % N, b = Math.floor(i / N), v = m.f([-R + ((a + .5) * 2 * R) / N, R - ((b + .5) * 2 * R) / N]); return <rect key={i} x={a * 10} y={b * 10} width="10.3" height="10.3" fill={COL[v >= 0 ? 1 : 0]} opacity={Math.abs(v) < 1 ? .1 : .32} /> })}
      {[...data.train.X, ...data.test.X].map((p, i) => { const train = i < data.train.X.length, c = COL[train ? data.train.y[i] : data.test.y[i - data.train.X.length]]; return <g key={i}><circle cx={px(p[0])} cy={360 - px(p[1])} r="3.5" fill={train ? c : 'none'} stroke={c} />{train && m.sv.includes(i) && <circle cx={px(p[0])} cy={360 - px(p[1])} r="6.5" fill="none" stroke="#fff" />}</g> })}
    </svg>
    <p className="text-xs mb-3">Faint band: |f(x)| &lt; 1 (inside the margin).</p>
    <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
      <Stat k="Train accuracy (viewer kernel)" v={pc(tr.acc)} />
      <Stat k="Validation accuracy (viewer kernel)" v={pc(va.acc)} />
      <Stat k="Selected kernel (validation)" v={evaluation.selected.k} />
      <Stat k="Selected validation accuracy" v={pc(evaluation.selected.val.acc)} />
      <Stat k="Final test accuracy (selected)" v={pc(finalTest.acc)} />
      <Stat k="Final test precision / recall (selected)" v={`${pc(finalTest.precision)} / ${pc(finalTest.recall)}`} />
      <Stat k="Final test TP FP FN TN (selected)" v={`${finalTest.tp} ${finalTest.fp} ${finalTest.fn} ${finalTest.tn}`} />
      <Stat k="Support vectors (viewer kernel)" v={m.sv.length} />
      <Stat k="Margin 2/‖w‖ (viewer kernel)" v={isFinite(m.width) ? formatNumber(m.width, 6) : '—'} />
    </div>
    <h2 className="font-display text-2xl mt-6">3D decision surface</h2>
    <svg viewBox="0 0 360 280" className="w-full" role="img" aria-label="Rotatable surface of the decision value">
      {axis.map((u, i) => {
        const points = axis.map((v) => {
          const z = m.f([u, v])
          return P(u, v, z).join(',')
        }).join(' ')
        return <polyline key={i} points={points} fill="none" stroke="#5c7f99" strokeWidth=".8" />
      })}
      {axis.map((v, i) => {
        const points = axis.map((u) => {
          const z = m.f([u, v])
          return P(u, v, z).join(',')
        }).join(' ')
        return <polyline key={i + 20} points={points} fill="none" stroke="#5c7f99" strokeWidth=".8" />
      })}
      {data.train.X.map((p, i) => { const [x, y] = P(p[0], p[1], m.f(p)); return <circle key={i} cx={x} cy={y} r="3" fill={COL[data.train.y[i]]} /> })}
    </svg>
    <p className="text-xs mb-2">Horizontal axes: x₁, x₂. Height: f(x), clipped to ±2.</p>
    <Slider label="Rotate (degrees)" v={rot} set={setRot} min={0} max={360} /><Slider label="Zoom" v={zoom} set={setZoom} min={0.6} max={1.8} step={0.1} />
    <h2 className="font-display text-2xl mt-4">Kernel selection (validation accuracy, same C and γ)</h2>
    {evaluation.candidates.map(c => <p key={c.k} className="font-mono text-sm">{c.k}: validation {pc(c.val.acc)}, {c.model.sv.length} support vectors{c.k === evaluation.selected.k ? ' · selected' : ''}</p>)}
    <p className="text-sm mt-2">Each candidate kernel is fitted on training data only and ranked by validation accuracy; ties keep the order linear, poly, rbf. Final test metrics are reported only for the selected kernel, so switching the viewed kernel does not change them. C and γ should also be chosen on validation data or by cross-validation.</p>
    <h2 className="font-display text-2xl mt-6">Understand it</h2>
    <p className="text-sm mb-2"><b>Worked example.</b> Points (1,1) with y=+1 and (−1,−1) with y=−1. Σαy=0 gives α₁=α₂=α. The dual is 2α − 4α², maximised at α=¼. So w=Σαᵢyᵢxᵢ=(½,½), b=0, margin 2/‖w‖=2√2.</p>
    <p className="text-sm mb-2"><b>When to use.</b> Small or medium datasets, many features (text classification), image and bioinformatics tasks. <b>Limitations.</b> Scale features first; kernel training grows at least quadratically with sample size; outputs are not probabilities; C and γ need tuning.</p>
    <pre className="overflow-x-auto text-xs border rounded p-3" style={{ borderColor: 'var(--line)' }}>{`from sklearn.svm import SVC
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
model = make_pipeline(StandardScaler(), SVC(C=1.0, kernel="rbf", gamma=1.0))
model.fit(X_train, y_train)
print(model.score(X_test, y_test))`}</pre>
    {QUIZ.map(([q, a]) => <details key={q} className="mt-2 text-sm"><summary>{q}</summary>{a}</details>)}
  </Lab>
}

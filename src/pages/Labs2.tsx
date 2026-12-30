import { formatNumber, formatPercent, formatProbability } from '../lib/format'
import { useMemo, useState } from 'react'
import DecisionTreeStory from '../components/story/DecisionTreeStory'
import Plot from '../components/Plot'
import { Lab, Slider, Stat } from '../components/ui'
import { Tex } from '../components/edu/Rich'
import { blobs, moons, split, accuracy } from '../ml/core'
import { split3, evaluateValidationThreshold } from '../ml/evaluation'
import { regressionData, evaluateRegression } from '../ml/regression'
import { nbFit, nbLogJoint, nbPosterior, logFit, treeFit, treePredict, leaves } from '../ml/more'
const pc = (v: number) => formatPercent(v, 4)
const SYN = 'Data: synthetic, generated in your browser with a seeded generator (not real-world data). All numbers are computed live.'
export function NaiveBayesLab() {
  const [sep, setSep] = useState(2.5), [sd, setSd] = useState(1), [seed, setSeed] = useState(4), [px, setPx] = useState(1.2), [py, setPy] = useState(0.8)
  const r = useMemo(() => { const { train, test } = split(blobs(240, [[0, 0], [sep, sep * 0.7]], sd, seed), 0.3, seed); const m = nbFit(train)
    return { m, train, test, acc: accuracy(test.X.map(x => nbPosterior(m, x).indexOf(Math.max(...nbPosterior(m, x)))), test.y) } }, [sep, sd, seed])
  const query = [px, py]
  const post = nbPosterior(r.m, query)
  const logScores = nbLogJoint(r.m, query)
  const predictedClass = r.m[post.indexOf(Math.max(...post))]?.c
  return <Lab title="Naive Bayes" intro="Combine class priors with per-feature Gaussian likelihoods, assuming features are independent given the class. Move the query point to inspect the class-conditional parameters, log-joint scores and normalised posterior."
    math={<><Tex tex={String.raw`P(Y=c\mid\mathbf x)\propto P(Y=c)\prod_{j=1}^{d}\mathcal N(x_j;\mu_{cj},\sigma_{cj}^{2})`} display /><p className="mt-2 text-xs" style={{ color: 'var(--muted)' }}>Conditional-independence assumption: features are independent after conditioning on the class.</p></>} note={SYN}
    controls={<><Slider label="Class separation" v={sep} set={setSep} min={0.5} max={5} step={0.5} /><Slider label="Spread σ" v={sd} set={setSd} min={0.4} max={2} step={0.1} /><Slider label="Seed" v={seed} set={setSeed} min={1} max={30} />
      <Slider label="Query x₁" v={px} set={setPx} min={-3} max={7} step={0.1} /><Slider label="Query x₂" v={py} set={setPy} min={-3} max={7} step={0.1} /></>}>
    <Plot pts={[...r.train.X, query]} lab={[...r.train.y, 2]} region={(x, y) => { const q = nbPosterior(r.m, [x, y]); return q[1] > q[0] ? 1 : 0 }} />
    <section className="mt-5 overflow-hidden rounded-xl border" style={{ borderColor: 'var(--line)', background: 'var(--panel)' }}>
      <div className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3" style={{ borderColor: 'var(--line)' }}>
        <h2 className="font-display text-lg">Class-wise calculation</h2>
        <span className="font-mono text-xs tabular-nums" style={{ color: 'var(--muted)' }}>Query: ({formatNumber(px, 6)}, {formatNumber(py, 6)})</span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[44rem] border-collapse text-sm">
          <thead><tr className="text-left" style={{ color: 'var(--muted)' }}>
            {['Class','Prior','Mean vector μ','Variance vector σ²','Log-joint score','Posterior'].map(h => <th key={h} className="whitespace-nowrap px-3 py-3 text-xs font-semibold uppercase tracking-wide">{h}</th>)}
          </tr></thead>
          <tbody>{r.m.map((model, i) => <tr key={model.c} className="border-t" style={{ borderColor: 'var(--line)' }}>
            <th scope="row" className="whitespace-nowrap px-3 py-3 text-left font-semibold">Class {model.c}</th>
            <td className="whitespace-nowrap px-3 py-3 font-mono tabular-nums">{formatNumber(model.prior, 6)}</td>
            <td className="whitespace-nowrap px-3 py-3 font-mono tabular-nums">[{model.mu.map(v => formatNumber(v, 6)).join(', ')}]</td>
            <td className="whitespace-nowrap px-3 py-3 font-mono tabular-nums">[{model.va.map(v => formatNumber(v, 6)).join(', ')}]</td>
            <td className="whitespace-nowrap px-3 py-3 font-mono tabular-nums">{formatNumber(logScores[i], 6)}</td>
            <td className="whitespace-nowrap px-3 py-3 font-mono font-semibold tabular-nums">{formatProbability(post[i])}</td>
          </tr>)}</tbody>
        </table>
      </div>
      <p className="border-t px-4 py-2 text-xs" style={{ borderColor: 'var(--line)', color: 'var(--muted)' }}>Posterior probabilities are normalised from the log-joint class scores using log-sum-exp.</p>
    </section>
    <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-3">
      <Stat k="Predicted class" v={predictedClass === undefined ? '—' : `Class ${predictedClass}`} />
      <Stat k="Posterior of selected class" v={post.length ? formatProbability(Math.max(...post)) : '—'} />
      <Stat k="Held-out test accuracy" v={pc(r.acc)} />
    </div></Lab></>
}
export function LinRegLab() {
  const [noise, setNoise] = useState(1.5), [lr, setLr] = useState(0.02), [steps, setSteps] = useState(100), [seed, setSeed] = useState(3)
  const data = useMemo(() => regressionData(noise, seed), [noise, seed])
  const fit = useMemo(() => evaluateRegression(data, lr, steps), [data, lr, steps])
  const { ols: o, gd: d, metrics: met } = fit
  const L = (a: number, b: number) => ({ a: [0, b], b: [10, 10 * a + b] })
  const gdFinalLoss = d.loss[d.loss.length - 1]
  const diverged = !Number.isFinite(d.a) || !Number.isFinite(d.b) || Math.abs(d.a) > 1e6 || !Number.isFinite(gdFinalLoss)
  return <Lab title="Linear regression" intro="Compare the exact ordinary-least-squares reference fit with an iterative gradient-descent estimate, both fitted on the training split. Adjust noise, step size and iteration count to inspect convergence and divergence, and compare training, validation and final test metrics."
    math={<><Tex tex={String.raw`J(a,b)=\frac{1}{n}\sum_{i=1}^{n}(ax_i+b-y_i)^2`} display /><Tex tex={String.raw`\hat a=\frac{S_{xy}}{S_{xx}},\qquad \hat b=\bar y-\hat a\bar x`} display /><Tex tex={String.raw`\begin{bmatrix}a_{t+1}\\b_{t+1}\end{bmatrix}=\begin{bmatrix}a_t\\b_t\end{bmatrix}-\eta\nabla J(a_t,b_t)`} display /></>} note={SYN + ' Data-generating line: y = 2x + 1 plus Gaussian noise; 60 points split 60/20/20 into training, validation and test.'}
    controls={<><Slider label="Noise σ" v={noise} set={setNoise} min={0} max={5} step={0.5} /><Slider label="Learning rate η" v={lr} set={setLr} min={0.001} max={0.06} step={0.001} /><Slider label="GD steps" v={steps} set={setSteps} min={1} max={500} /><Slider label="Seed" v={seed} set={setSeed} min={1} max={30} /></>}>
    <Plot pts={data.all.x.map((v, i) => [v, data.all.y[i]])} lab={data.all.x.map(() => 0)} lines={diverged ? [L(o.a, o.b)] : [L(o.a, o.b), { ...L(d.a, d.b), c: '#e07a8f' }]} />
    <section className="mt-5 space-y-4">
      <p className="text-xs" style={{ color: 'var(--muted)' }}>Both models are fitted on the training split only. Training, validation and final test metrics are evaluated on their respective disjoint sets; test data are never used to fit coefficients or select settings.</p>
      <div className="rounded-xl border p-4" style={{ borderColor: 'var(--line)', background: 'var(--panel)' }}>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-lg">Ordinary least squares · reference solution</h2>
          <span className="text-xs uppercase tracking-wider" style={{ color: 'var(--muted)' }}>Closed form</span>
        </div>
        <div className="mb-4 overflow-x-auto"><Tex tex={String.raw`\hat y = ${formatNumber(o.b, 6)} + ${formatNumber(o.a, 6)}x`} display /></div>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <Stat k="Slope estimate" v={formatNumber(o.a, 6)} />
          <Stat k="Intercept estimate" v={formatNumber(o.b, 6)} />
          <Stat k="Training MSE" v={formatNumber(met.ols.train.mse, 6)} />
          <Stat k="Training R²" v={formatNumber(met.ols.train.r2, 6)} />
          <Stat k="Validation MSE" v={formatNumber(met.ols.val.mse, 6)} />
          <Stat k="Validation R²" v={formatNumber(met.ols.val.r2, 6)} />
          <Stat k="Final test MSE" v={formatNumber(met.ols.test.mse, 6)} />
          <Stat k="Final test R²" v={formatNumber(met.ols.test.r2, 6)} />
        </div>
      </div>
      <div className="rounded-xl border p-4" style={{ borderColor: 'var(--line)', background: 'var(--panel)' }}>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-lg">Gradient descent · iterative estimate</h2>
          <span className="text-xs uppercase tracking-wider" style={{ color: diverged ? '#e07a8f' : 'var(--muted)' }}>{diverged ? 'Diverged / non-finite' : `${steps} updates completed`}</span>
        </div>
        {!diverged && <div className="mb-4 overflow-x-auto"><Tex tex={String.raw`\hat y = ${formatNumber(d.b, 6)} + ${formatNumber(d.a, 6)}x`} display /></div>}
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <Stat k="Estimated slope" v={diverged ? '—' : formatNumber(d.a, 6)} />
          <Stat k="Estimated intercept" v={diverged ? '—' : formatNumber(d.b, 6)} />
          <Stat k="Initial training objective" v={formatNumber(d.loss[0], 6)} />
          <Stat k="Final training objective" v={diverged ? 'Diverged' : formatNumber(gdFinalLoss, 6)} />
          <Stat k="Validation MSE" v={diverged ? '—' : formatNumber(met.gd.val.mse, 6)} />
          <Stat k="Validation R²" v={diverged ? '—' : formatNumber(met.gd.val.r2, 6)} />
          <Stat k="Final test MSE" v={diverged ? '—' : formatNumber(met.gd.test.mse, 6)} />
          <Stat k="Final test R²" v={diverged ? '—' : formatNumber(met.gd.test.r2, 6)} />
        </div>
        <p className="mt-3 text-xs" style={{ color: 'var(--muted)' }}>The objective history records the training objective before optimisation and after every completed update; the final training objective corresponds to the displayed final coefficients.</p>
      </div>
    </section></Lab>
}
export function LogRegLab() {
  const [lr, setLr] = useState(0.1), [ep, setEp] = useState(300), [th, setTh] = useState(0.5), [gap, setGap] = useState(2), [seed, setSeed] = useState(5)
  const r = useMemo(() => {
    const { train, val, test } = split3(blobs(240, [[0, 0], [gap, gap]], 1, seed), 0.2, 0.2, seed)
    const m = logFit(train, lr, ep)
    return { train, val, test, m, valScores: val.X.map(m.prob), testScores: test.X.map(m.prob) }
  }, [lr, ep, gap, seed])
  const e = evaluateValidationThreshold(r.valScores, r.val.y, r.testScores, r.test.y, th)
  const pred = (p: number[]) => (r.m.prob(p) >= th ? 1 : 0)
  const pr = (v: number) => (Number.isFinite(v) ? pc(v) : 'n/a')
  return <Lab title="Logistic regression" intro="A linear score is squashed by the sigmoid into a probability and trained by gradient descent on cross-entropy. The model is fitted on the training split; the threshold slider explores validation data, and test metrics are reported at the threshold selected on validation."
    math={<><div>p(x) = σ(wᵀx + b) = 1 / (1 + e^−(wᵀx+b))</div><div>L = −(1/n) Σ [y log p + (1−y) log(1−p)]</div></>} note={SYN}
    controls={<><Slider label="Learning rate η" v={lr} set={setLr} min={0.01} max={1} step={0.01} /><Slider label="Epochs" v={ep} set={setEp} min={1} max={1000} /><Slider label="Threshold t" v={th} set={setTh} min={0.05} max={0.95} step={0.05} /><Slider label="Class gap" v={gap} set={setGap} min={0.5} max={4} step={0.5} /><Slider label="Seed" v={seed} set={setSeed} min={1} max={30} /></>}>
    <Plot pts={[...r.train.X, ...r.val.X, ...r.test.X]} lab={[...r.train.y, ...r.val.y, ...r.test.y]} hollow={r.test.X} region={(x, y) => pred([x, y])} />
    <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-4">
      <Stat k="Validation accuracy (slider t)" v={pc(e.validation.accuracy)} />
      <Stat k="Validation precision (slider t)" v={pr(e.validation.precision)} />
      <Stat k="Validation recall (slider t)" v={pr(e.validation.recall)} />
      <Stat k="Selected threshold (validation)" v={formatNumber(e.selected, 6)} />
      <Stat k="Test accuracy (selected t)" v={pc(e.test.accuracy)} />
      <Stat k="Test precision (selected t)" v={pr(e.test.precision)} />
      <Stat k="Test recall (selected t)" v={pr(e.test.recall)} />
      <Stat k="Train log-loss" v={formatNumber(r.m.loss, 6)} />
    </div></Lab>
}
export function TreeLab() {
  const [depth, setDepth] = useState(3), [noise, setNoise] = useState(0.25), [seed, setSeed] = useState(7)
  const r = useMemo(() => { const { train, test } = split(moons(240, noise, seed), 0.3, seed); const sw = [1, 2, 3, 4, 6, 8, 12].map(d => { const t = treeFit(train.X, train.y, d); return [d, accuracy(train.X.map(x => treePredict(t, x)), train.y), accuracy(test.X.map(x => treePredict(t, x)), test.y)] }); const t = treeFit(train.X, train.y, depth)
    return { train, test, t, sw } }, [depth, noise, seed])
  return <><DecisionTreeStory /><Lab title="Decision tree" intro="The tree greedily picks the axis-aligned split that most reduces Gini impurity, then recurses. Deeper trees fit training data better and eventually memorize noise."
    math={<><div>Gini(S) = 1 − Σ_c p_c²</div><div>choose split minimizing (|L|/|S|)·Gini(L) + (|R|/|S|)·Gini(R)</div></>} note={SYN}
    controls={<><Slider label="Max depth" v={depth} set={setDepth} min={1} max={12} /><Slider label="Noise σ" v={noise} set={setNoise} min={0} max={0.6} step={0.05} /><Slider label="Seed" v={seed} set={setSeed} min={1} max={30} /></>}>
    <Plot pts={[...r.train.X, ...r.test.X]} lab={[...r.train.y, ...r.test.y]} hollow={r.test.X} region={(x, y) => treePredict(r.t, [x, y])} />
    <div className="grid grid-cols-3 gap-3 mt-4"><Stat k="Train accuracy" v={pc(accuracy(r.train.X.map(x => treePredict(r.t, x)), r.train.y))} /><Stat k="Test accuracy" v={pc(accuracy(r.test.X.map(x => treePredict(r.t, x)), r.test.y))} /><Stat k="Leaves" v={leaves(r.t)} /></div>
    <div className="flex gap-2 flex-wrap font-mono text-sm mt-4">{r.sw.map(s => <span key={s[0]} className="border rounded px-2 py-1" style={{ borderColor: 'var(--line)' }}>d={s[0]}: train {pc(s[1])}, test {pc(s[2])}</span>)}</div></Lab>
}

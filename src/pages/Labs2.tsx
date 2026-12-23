import { formatNumber, formatPercent, formatProbability } from '../lib/format'
import { useMemo, useState } from 'react'
import Plot from '../components/Plot'
import { Lab, Slider, Stat } from '../components/ui'
import { Tex } from '../components/edu/Rich'
import { blobs, moons, split, accuracy, rng, gauss } from '../ml/core'
import { nbFit, nbLogJoint, nbPosterior, olsFit, gdFit, mse, r2, logFit, treeFit, treePredict, leaves, pca2 } from '../ml/more'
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
    </div></Lab>
}
export function LinRegLab() {
  const [noise, setNoise] = useState(1.5), [lr, setLr] = useState(0.02), [steps, setSteps] = useState(100), [seed, setSeed] = useState(3)
  const r = useMemo(() => { const g = rng(seed), x = Array.from({ length: 60 }, () => g() * 10), y = x.map(v => 2 * v + 1 + noise * gauss(g)); const o = olsFit(x, y), d = gdFit(x, y, lr, steps); return { x, y, o, d } }, [noise, lr, steps, seed])
  const L = (a: number, b: number) => ({ a: [0, b], b: [10, 10 * a + b] })
  const gdFinalLoss = r.d.loss[r.d.loss.length - 1]
  const diverged = !Number.isFinite(r.d.a) || !Number.isFinite(r.d.b) || Math.abs(r.d.a) > 1e6 || !Number.isFinite(gdFinalLoss)
  const olsMse = mse(r.x, r.y, r.o.a, r.o.b)
  const olsR2 = r2(r.x, r.y, r.o.a, r.o.b)
  return <Lab title="Linear regression" intro="Compare the exact ordinary-least-squares reference fit with an iterative gradient-descent estimate. Adjust noise, step size and iteration count to inspect convergence and divergence."
    math={<><Tex tex={String.raw`J(a,b)=\frac{1}{n}\sum_{i=1}^{n}(ax_i+b-y_i)^2`} display /><Tex tex={String.raw`\hat a=\frac{S_{xy}}{S_{xx}},\qquad \hat b=\bar y-\hat a\bar x`} display /><Tex tex={String.raw`\begin{bmatrix}a_{t+1}\\b_{t+1}\end{bmatrix}=\begin{bmatrix}a_t\\b_t\end{bmatrix}-\eta\nabla J(a_t,b_t)`} display /></>} note={SYN + ' Data-generating line: y = 2x + 1 plus Gaussian noise.'}
    controls={<><Slider label="Noise σ" v={noise} set={setNoise} min={0} max={5} step={0.5} /><Slider label="Learning rate η" v={lr} set={setLr} min={0.001} max={0.06} step={0.001} /><Slider label="GD steps" v={steps} set={setSteps} min={1} max={500} /><Slider label="Seed" v={seed} set={setSeed} min={1} max={30} /></>}>
    <Plot pts={r.x.map((v, i) => [v, r.y[i]])} lab={r.x.map(() => 0)} lines={diverged ? [L(r.o.a, r.o.b)] : [L(r.o.a, r.o.b), { ...L(r.d.a, r.d.b), c: '#e07a8f' }]} />
    <section className="mt-5 space-y-4">
      <div className="rounded-xl border p-4" style={{ borderColor: 'var(--line)', background: 'var(--panel)' }}>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-lg">Ordinary least squares · reference solution</h2>
          <span className="text-xs uppercase tracking-wider" style={{ color: 'var(--muted)' }}>Closed form</span>
        </div>
        <div className="mb-4 overflow-x-auto"><Tex tex={String.raw`\hat y = ${formatNumber(r.o.b, 6)} + ${formatNumber(r.o.a, 6)}x`} display /></div>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <Stat k="Slope estimate" v={formatNumber(r.o.a, 6)} />
          <Stat k="Intercept estimate" v={formatNumber(r.o.b, 6)} />
          <Stat k="Training MSE" v={formatNumber(olsMse, 6)} />
          <Stat k="Training R²" v={formatNumber(olsR2, 6)} />
        </div>
      </div>
      <div className="rounded-xl border p-4" style={{ borderColor: 'var(--line)', background: 'var(--panel)' }}>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-lg">Gradient descent · iterative estimate</h2>
          <span className="text-xs uppercase tracking-wider" style={{ color: diverged ? '#e07a8f' : 'var(--muted)' }}>{diverged ? 'Diverged / non-finite' : `${steps} updates completed`}</span>
        </div>
        {!diverged && <div className="mb-4 overflow-x-auto"><Tex tex={String.raw`\hat y = ${formatNumber(r.d.b, 6)} + ${formatNumber(r.d.a, 6)}x`} display /></div>}
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <Stat k="Estimated slope" v={diverged ? '—' : formatNumber(r.d.a, 6)} />
          <Stat k="Estimated intercept" v={diverged ? '—' : formatNumber(r.d.b, 6)} />
          <Stat k="Initial objective" v={formatNumber(r.d.loss[0], 6)} />
          <Stat k="Final objective" v={diverged ? 'Diverged' : formatNumber(gdFinalLoss, 6)} />
        </div>
        <p className="mt-3 text-xs" style={{ color: 'var(--muted)' }}>The objective history records the value before optimisation and after every completed update; the final objective corresponds to the displayed final coefficients.</p>
      </div>
    </section></Lab>
}
export function LogRegLab() {
  const [lr, setLr] = useState(0.1), [ep, setEp] = useState(300), [th, setTh] = useState(0.5), [gap, setGap] = useState(2), [seed, setSeed] = useState(5)
  const r = useMemo(() => { const { train, test } = split(blobs(240, [[0, 0], [gap, gap]], 1, seed), 0.3, seed); return { train, test, m: logFit(train, lr, ep) } }, [lr, ep, gap, seed])
  const pred = (p: number[]) => (r.m.prob(p) >= th ? 1 : 0), yh = r.test.X.map(pred)
  const tp = yh.filter((v, i) => v === 1 && r.test.y[i] === 1).length, fp = yh.filter((v, i) => v === 1 && r.test.y[i] === 0).length, fn = yh.filter((v, i) => v === 0 && r.test.y[i] === 1).length
  return <Lab title="Logistic regression" intro="A linear score is squashed by the sigmoid into a probability and trained by gradient descent on cross-entropy. The decision threshold is yours to change."
    math={<><div>p(x) = σ(wᵀx + b) = 1 / (1 + e^−(wᵀx+b))</div><div>L = −(1/n) Σ [y log p + (1−y) log(1−p)]</div></>} note={SYN}
    controls={<><Slider label="Learning rate η" v={lr} set={setLr} min={0.01} max={1} step={0.01} /><Slider label="Epochs" v={ep} set={setEp} min={1} max={1000} /><Slider label="Threshold t" v={th} set={setTh} min={0.05} max={0.95} step={0.05} /><Slider label="Class gap" v={gap} set={setGap} min={0.5} max={4} step={0.5} /><Slider label="Seed" v={seed} set={setSeed} min={1} max={30} /></>}>
    <Plot pts={[...r.train.X, ...r.test.X]} lab={[...r.train.y, ...r.test.y]} hollow={r.test.X} region={(x, y) => pred([x, y])} />
    <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-4"><Stat k="Test accuracy" v={pc(accuracy(yh, r.test.y))} /><Stat k="Precision" v={tp + fp ? pc(tp / (tp + fp)) : 'n/a'} /><Stat k="Recall" v={tp + fn ? pc(tp / (tp + fn)) : 'n/a'} /><Stat k="Train log-loss" v={formatNumber(r.m.loss, 6)} /></div></Lab>
}
export function TreeLab() {
  const [depth, setDepth] = useState(3), [noise, setNoise] = useState(0.25), [seed, setSeed] = useState(7)
  const r = useMemo(() => { const { train, test } = split(moons(240, noise, seed), 0.3, seed); const sw = [1, 2, 3, 4, 6, 8, 12].map(d => { const t = treeFit(train.X, train.y, d); return [d, accuracy(train.X.map(x => treePredict(t, x)), train.y), accuracy(test.X.map(x => treePredict(t, x)), test.y)] }); const t = treeFit(train.X, train.y, depth)
    return { train, test, t, sw } }, [depth, noise, seed])
  return <Lab title="Decision tree" intro="The tree greedily picks the axis-aligned split that most reduces Gini impurity, then recurses. Deeper trees fit training data better and eventually memorize noise."
    math={<><div>Gini(S) = 1 − Σ_c p_c²</div><div>choose split minimizing (|L|/|S|)·Gini(L) + (|R|/|S|)·Gini(R)</div></>} note={SYN}
    controls={<><Slider label="Max depth" v={depth} set={setDepth} min={1} max={12} /><Slider label="Noise σ" v={noise} set={setNoise} min={0} max={0.6} step={0.05} /><Slider label="Seed" v={seed} set={setSeed} min={1} max={30} /></>}>
    <Plot pts={[...r.train.X, ...r.test.X]} lab={[...r.train.y, ...r.test.y]} hollow={r.test.X} region={(x, y) => treePredict(r.t, [x, y])} />
    <div className="grid grid-cols-3 gap-3 mt-4"><Stat k="Train accuracy" v={pc(accuracy(r.train.X.map(x => treePredict(r.t, x)), r.train.y))} /><Stat k="Test accuracy" v={pc(accuracy(r.test.X.map(x => treePredict(r.t, x)), r.test.y))} /><Stat k="Leaves" v={leaves(r.t)} /></div>
    <div className="flex gap-2 flex-wrap font-mono text-sm mt-4">{r.sw.map(s => <span key={s[0]} className="border rounded px-2 py-1" style={{ borderColor: 'var(--line)' }}>d={s[0]}: train {pc(s[1])}, test {pc(s[2])}</span>)}</div></Lab>
}
export function PcaLab() {
  const [ang, setAng] = useState(35), [ratio, setRatio] = useState(4), [seed, setSeed] = useState(2)
  const r = useMemo(() => { const g = rng(seed), th = ang * Math.PI / 180, X = Array.from({ length: 200 }, () => { const u = ratio * gauss(g), v = gauss(g); return [u * Math.cos(th) - v * Math.sin(th), u * Math.sin(th) + v * Math.cos(th)] }); const p = pca2(X)
    const err = X.reduce((s, q) => { const d = [q[0] - p.mean[0], q[1] - p.mean[1]], t = d[0] * p.v1[0] + d[1] * p.v1[1]; return s + (d[0] - t * p.v1[0]) ** 2 + (d[1] - t * p.v1[1]) ** 2 }, 0) / (X.length - 1); return { X, p, err } }, [ang, ratio, seed])
  const { p } = r, ln = (v: number[], s: number, c: string) => ({ a: [p.mean[0] - v[0] * s, p.mean[1] - v[1] * s], b: [p.mean[0] + v[0] * s, p.mean[1] + v[1] * s], c })
  return <Lab title="Principal component analysis" intro="PCA finds orthogonal directions of greatest variance: the eigenvectors of the covariance matrix. Rotate the cloud and the principal axes follow."
    math={<><div>Σ = (1/(n−1)) Σᵢ (xᵢ−x̄)(xᵢ−x̄)ᵀ,   Σv = λv</div><div>explained variance ratio = λ₁ / (λ₁ + λ₂)</div></>} note={SYN + ' Amber = PC1, red = PC2.'}
    controls={<><Slider label="Rotation (degrees)" v={ang} set={setAng} min={0} max={90} /><Slider label="Spread ratio" v={ratio} set={setRatio} min={1} max={8} step={0.5} /><Slider label="Seed" v={seed} set={setSeed} min={1} max={30} /></>}>
    <Plot pts={r.X} lab={r.X.map(() => 0)} lines={[ln(p.v1, 2 * Math.sqrt(p.l1), '#E8B45B'), ln(p.v2, 2 * Math.sqrt(p.l2), '#e07a8f')]} />
    <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-4"><Stat k="λ₁ / λ₂" v={`${formatNumber(p.l1, 6)} / ${formatNumber(p.l2, 6)}`} /><Stat k="PC1 explains" v={pc(p.l1 / (p.l1 + p.l2))} /><Stat k="PC1 angle" v={formatNumber(Math.atan2(p.v1[1], p.v1[0]) * 180 / Math.PI, 6) + '°'} /><Stat k="1-D recon. error" v={formatNumber(r.err, 6)} /></div>
    <p className="text-sm mt-3" style={{ color: 'var(--muted)' }}>Check: the reconstruction error after keeping one component equals λ₂ ({formatNumber(p.l2, 6)}), the variance discarded.</p></Lab>
}

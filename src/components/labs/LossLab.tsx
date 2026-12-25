import { useEffect, useMemo, useState } from 'react'
import { Tex } from '../edu/Rich'
import { LAB_COL, LabShell, Picker, Range, Scatter, StatGrid, num, type ScatterSeries } from './parts'
import { logLoss, mseLoss, sigmoid } from '../../ml/foundations'

type LossId = 'squared' | 'absolute' | 'huber' | 'binary'
type LinkId = 'identity' | 'sigmoid'

const lossOf = (which: LossId, predIn: number, y: number, delta: number, eps: number) => {
  const pred = which === 'binary' ? sigmoid(predIn) : predIn
  const r = pred - y
  if (which === 'absolute') return Math.abs(r)
  if (which === 'huber') { const a = Math.abs(r); return a <= delta ? 0.5 * r * r : delta * (a - 0.5 * delta) }
  if (which === 'binary') return -(y * Math.log(pred + eps) + (1 - y) * Math.log(1 - pred + eps))
  return r * r
}

export default function LossLab() {
  const [which, setWhich] = useState<LossId>('squared')
  const [link, setLink] = useState<LinkId>('identity')
  const [y, setY] = useState(1)
  const [delta, setDelta] = useState(1)
  const [pred, setPred] = useState(2)
  const [w, setW] = useState(0.5)
  const [b, setB] = useState(0.5)

  const data = useMemo(() => { const xs = [-2, -1, -0.5, 0.5, 1, 2]; const ys = xs.map(x => 0.6 * x * x - 0.5 + 0.25 * Math.sin(3 * x)); return { xs, ys } }, [])

  const eps = 1e-9
  const curve = useMemo(() => {
    if (which === 'binary') {
      const pts = Array.from({ length: 201 }, (_, i) => { const z = -6 + i * 0.06; return { x: z, y: lossOf('binary', z, y, delta, eps) } })
      return pts
    }
    const half = which === 'squared' ? 3 : 13.5
    return Array.from({ length: 221 }, (_, i) => { const pred = y - half + (i / 220) * 2 * half; return { x: pred, y: lossOf(which, pred, y, delta, eps) } })
  }, [which, y, delta])

  const phi = (z: number) => (link === 'sigmoid' ? sigmoid(z) : z)
  const model = (x: number) => phi(w * x + b)
  const modelPts = data.xs.map(x => ({ x, y: model(x) }))
  const dataPts = data.xs.map((x, i) => ({ x, y: data.ys[i] }))
  const resPts = data.xs.map((x, i) => ({ x: model(x), y: model(x) - data.ys[i] }))
  const one = lossOf(which, pred, y, delta, eps)
  const cap = which === 'binary' ? 6 : Math.max(12, which === 'huber' ? 1.05 * delta + 0.5 : 13.5)

  // A short 1-parameter GD trace on the empirical risk (fixed number of steps) so the user sees the fitted curve move.
  const [iters, setIters] = useState(0)
  useEffect(() => setIters(0), [link])
  const traced = useMemo(() => {
    let ww = 0, bb = 0
    const n = data.xs.length
    for (let k = 0; k < iters; k++) {
      let gw = 0, gb = 0
      for (let i = 0; i < n; i++) {
        const z = ww * data.xs[i] + bb
        if (link === 'sigmoid') { const p = sigmoid(z), t = data.ys[i] > 0 ? 1 : 0; gw += (p - t) * data.xs[i] / n; gb += (p - t) / n }
        else { const e = z - data.ys[i]; gw += 2 * e * data.xs[i] / n; gb += 2 * e / n }
      }
      ww -= 0.08 * gw; bb -= 0.08 * gb
    }
    return { ww, bb }
  }, [iters, link, data])

  const binaryCurve = useMemo(() => link === 'sigmoid', [link])
  const risk = (ww: number, bb: number) => {
    if (link === 'sigmoid') return logLoss(data.xs.map(x => [1, x]), data.ys.map(v => (v > 0 ? 1 : 0)), [bb, ww], 0)
    return data.xs.reduce((s, x, i) => s + (ww * x + bb - data.ys[i]) ** 2, 0) / data.xs.length
  }

  return <LabShell
    title="Loss functions laboratory"
    lead="Choose a loss, the link function and a data value y, then move the prediction ŷ. The left plot is the loss curve itself; the right plot shows the model on the data and the residuals it is charged for."
    math={<Tex tex={String.raw`\ell(\hat y,y)=(\hat y-y)^2,\quad |\hat y-y|,\quad \rho_\delta(r),\quad -[\,y\log\hat y+(1-y)\log(1-\hat y)\,]`} display />}
    note="The data set is a fixed synthetic curve y = 0.6x² − 0.5 + 0.25 sin(3x). For the sigmoid link, labels are the sign of y and the objective is the average binary cross-entropy."
    controls={<>
      <Picker label="Loss" value={which} onChange={setWhich} options={[{ id: 'squared', name: 'Squared error (ŷ − y)²' }, { id: 'absolute', name: 'Absolute error |ŷ − y|' }, { id: 'huber', name: 'Huber (δ = ' + delta + ')' }, { id: 'binary', name: 'Binary cross-entropy' }]} />
      <Picker label="Link function" value={link} onChange={setLink} options={[{ id: 'identity', name: 'Identity: ŷ = wx + b' }, { id: 'sigmoid', name: 'Sigmoid: ŷ = σ(wx + b)' }]} />
      {which !== 'binary' && <Range label="Target y" v={y} set={setY} min={-3} max={3} step={0.25} />}
      <Range label={which === 'binary' ? 'Logit of prediction z (ŷ = σ(z))' : 'Prediction ŷ'} v={pred} set={setPred} min={-3} max={3} step={0.1} />
      {which === 'binary' && <Range label="Label y (0 or 1)" v={y} set={setY} min={0} max={1} step={1} />}
      {which === 'huber' && <Range label="Huber threshold δ" v={delta} set={setDelta} min={0.25} max={3} step={0.25} />}
      <Range label="Weight w" v={w} set={setW} min={-3} max={3} step={0.05} />
      <Range label="Bias b" v={b} set={setB} min={-3} max={3} step={0.05} />
      <Range label="GD steps at η = 0.08 (from w = b = 0)" v={iters} set={setIters} min={0} max={30} step={1} />
      <div className="edu-lab-actions"><button type="button" onClick={() => { setW(0.5); setB(0.5); setIters(0); setPred(2); setY(1) }}>Reset</button></div>
    </>}>
    <div className="edu-lab-grid2">
      <div>
        <Scatter aria="Loss as a function of the prediction" series={[{ name: 'loss ℓ(ŷ, y)', color: LAB_COL[0], pts: binaryCurve ? curve.map(p => ({ x: p.x, y: p.y })) : curve.filter(p => Math.abs(p.y) <= cap + 0.5), kind: 'line' }]}
          xLabel={which === 'binary' ? 'logit z (prediction is σ(z))' : 'prediction ŷ'} yLabel="loss" width={440} height={250}
          lines={which === 'binary' ? [{ a: { x: -6, y: one }, b: { x: 6, y: one }, color: LAB_COL[3], dash: [4, 4] }] : [{ a: { x: curve[0].x, y: one }, b: { x: curve[curve.length - 1].x, y: one }, color: LAB_COL[3], dash: [4, 4] }]} />
        <p className="edu-caption" style={{ textAlign: 'left' }}>Dashed red line: the loss actually charged for your ŷ. Huber is quadratic near zero and linear beyond δ, so one outlier cannot pull the fit arbitrarily far. Cross-entropy is convex in z and asymptotically linear; it penalises confident wrong predictions heavily.</p>
      </div>
      <div>
        <Scatter aria="Data, model curve and residuals" series={[
          { name: 'data', color: LAB_COL[0], pts: dataPts },
          { name: link === 'sigmoid' ? 'model σ(wx+b)' : 'model wx+b', color: LAB_COL[1], pts: modelPts.map(p => ({ x: p.x, y: p.y })) },
          { name: 'residuals', color: LAB_COL[3], pts: resPts.map(p => ({ x: p.x, y: p.y })) },
        ]} xLabel="x" yLabel="y" width={440} height={250} />
        <StatGrid items={[
          [which === 'binary' ? 'loss at (z, y), ŷ = σ(z)' : 'loss at (ŷ, y)', num(one, 4)],
          ['empirical risk at (w, b)', num(risk(w, b), 4)],
          ['empirical risk after traced GD', `${num(risk(traced.ww, traced.bb), 4)} at (w,b)=(${num(traced.ww, 3)}, ${num(traced.bb, 3)})`],
          [link === 'sigmoid' ? 'log loss (labels sign(y))' : 'MSE via mseLoss helper', link === 'sigmoid' ? num(logLoss(data.xs.map(x => [1, x]), data.ys.map(v => (v > 0 ? 1 : 0)), [b, w]), 4) : num(mseLoss(data.xs.map(x => [1, x]), data.ys, [b, w]), 4)],
          ['largest residual', num(Math.max(...resPts.map(p => Math.abs(p.y))), 4)],
          ['residual sum (zero ⇒ no systematic bias)', num(resPts.reduce((s, p) => s + p.y, 0), 4)],
        ]} />
      </div>
    </div>
    <p className="edu-caption" style={{ textAlign: 'left' }}>Sweep w and b for the identity link: a straight line with two parameters cannot fit the six points exactly, so the residuals stay non-zero and the empirical risk has a positive minimum — lower it until the residuals are balanced around zero.</p>
  </LabShell>
}

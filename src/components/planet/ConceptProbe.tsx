import { useMemo, useState, type ReactNode } from 'react'
import type { ProbeDef } from '../../data/conceptProbes'
import {
  KERNELS, arrayProbe, clamp, compound, convolve, curveProbe, descend, drawSamples, fitPolynomial, lossOf, matrixMap,
  retention, round, runKMeans, sampleImage, thresholdMetrics, type ArrayOp, type CurveShape, type DistId, type KernelId,
} from './probes'

const GOLD = '#e7b45b', BLUE = '#7aa7ff', MUTED = '#91a4b5', PALETTE = ['#4f9e96', '#e7b45b', '#7aa7ff', '#e06c75', '#b58cf0']
const X0 = 44, X1 = 404, Y0 = 16, Y1 = 214
const f2 = (x: number) => (Math.abs(x) >= 100 ? x.toFixed(0) : Math.abs(x) >= 10 ? x.toFixed(1) : x.toFixed(2))

type Control = { key: string; label: string; min: number; max: number; step: number; fmt?: (v: number) => string }

function controlsFor(def: ProbeDef): { list: Control[]; initial: Record<string, number>; kernel?: KernelId } {
  const c = def.config ?? {}
  switch (def.engine) {
    case 'matrix': return { initial: { a: 1.1, b: 0.6, c: -0.3, d: 0.9 }, list: [
      { key: 'a', label: 'a (top-left)', min: -2, max: 2, step: 0.1 }, { key: 'b', label: 'b (top-right)', min: -2, max: 2, step: 0.1 },
      { key: 'c', label: 'c (bottom-left)', min: -2, max: 2, step: 0.1 }, { key: 'd', label: 'd (bottom-right)', min: -2, max: 2, step: 0.1 }] }
    case 'curve': return { initial: { p: 1, x0: 1.2 }, list: [{ key: 'p', label: 'curve parameter p', min: -2, max: 2, step: 0.05 }, { key: 'x0', label: 'evaluation point x₀', min: -3, max: 3, step: 0.1 }] }
    case 'samples': {
      const dist = (c.dist ?? 'normal') as DistId
      const param = dist === 'normal' ? { label: 'centre μ', min: -2, max: 2, step: 0.1, def: 0.4 } : dist === 'uniform' ? { label: 'half-width a', min: 0.5, max: 3, step: 0.1, def: 1.2 } : dist === 'exponential' ? { label: 'rate λ', min: 0.5, max: 3, step: 0.05, def: 1.2 } : { label: 'trials per sample n', min: 2, max: 30, step: 1, def: 8 }
      return { initial: { n: 120, param: param.def }, list: [{ key: 'n', label: 'sample size', min: 20, max: 600, step: 10 }, { key: 'param', label: param.label, min: param.min, max: param.max, step: param.step }] }
    }
    case 'fit': return { initial: { degree: Number(c.degree ?? 3), noise: Number(c.noise ?? 0.3), train: Number(c.train ?? 0.65) }, list: [
      { key: 'degree', label: 'polynomial degree', min: 1, max: 7, step: 1 }, { key: 'noise', label: 'noise σ', min: 0, max: 0.8, step: 0.02 }, { key: 'train', label: 'training share', min: 0.4, max: 0.9, step: 0.05 }] }
    case 'descent': return { initial: { lr: Number(c.lr ?? 0.12), steps: Number(c.steps ?? 14), w0: Number(c.w0 ?? -1.6) }, list: [
      { key: 'lr', label: 'learning rate η', min: 0.01, max: 1.2, step: 0.01 }, { key: 'steps', label: 'iterations', min: 1, max: 40, step: 1 }, { key: 'w0', label: 'starting weight w₀', min: -2.5, max: 3, step: 0.1 }] }
    case 'kmeans': return { initial: { k: Number(c.k ?? 3), iter: Number(c.iter ?? 6) }, list: [{ key: 'k', label: 'clusters k', min: 2, max: 5, step: 1 }, { key: 'iter', label: 'Lloyd iterations', min: 1, max: 10, step: 1 }] }
    case 'threshold': return { initial: { t: Number(c.threshold ?? 0.5) }, list: [{ key: 't', label: 'decision threshold', min: 0.05, max: 0.95, step: 0.01 }] }
    case 'retention': return { initial: { days: Number(c.days ?? 30), reviews: Number(c.reviews ?? 3) }, list: [{ key: 'days', label: 'days since first study', min: 1, max: 60, step: 1 }, { key: 'reviews', label: 'spaced reviews', min: 0, max: 5, step: 1 }] }
    case 'growth': return { initial: { rate: Number(c.rate ?? 8), years: Number(c.years ?? 15), n: Number(c.n ?? 12) }, list: [{ key: 'rate', label: 'nominal rate %', min: 0, max: 30, step: 0.5 }, { key: 'years', label: 'years', min: 1, max: 40, step: 1 }, { key: 'n', label: 'compounds per year', min: 1, max: 12, step: 1 }] }
    case 'conv': return { initial: {}, list: [], kernel: (c.kernel ?? 'edge') as KernelId }
    case 'array': { const op = (c.op ?? 'broadcast') as ArrayOp; return { initial: { scalar: Number(c.scalar ?? 2) }, list: op === 'broadcast' ? [{ key: 'scalar', label: 'scalar multiplier', min: 0.25, max: 4, step: 0.25 }] : [] } }
    default: return { initial: {}, list: [] }
  }
}

const sx = (x: number, lo: number, hi: number) => X0 + ((x - lo) / (hi - lo || 1)) * (X1 - X0)
const sy = (y: number, lo: number, hi: number) => Y1 - ((y - lo) / (hi - lo || 1)) * (Y1 - Y0)
const line = (pts: { x: number; y: number }[], xl: number, xh: number, yl: number, yh: number) => pts.map(p => `${sx(p.x, xl, xh).toFixed(1)},${sy(p.y, yl, yh).toFixed(1)}`).join(' ')

function Axes({ xl, xh, yl, yh, xLabel, yLabel }: { xl: number; xh: number; yl: number; yh: number; xLabel: string; yLabel: string }) {
  return <>
    <path d={`M${X0} ${Y0} V${Y1} H${X1}`} stroke="rgba(190,207,220,.55)" strokeWidth="1.2" fill="none" />
    <text x={(X0 + X1) / 2} y={244} textAnchor="middle" fill={MUTED} fontSize="9" letterSpacing="1.5">{xLabel}</text>
    <text x={12} y={(Y0 + Y1) / 2} textAnchor="middle" fill={MUTED} fontSize="9" letterSpacing="1.5" transform={`rotate(-90 12 ${(Y0 + Y1) / 2})`}>{yLabel}</text>
    <text x={X0} y={Y1 + 12} fill={MUTED} fontSize="8">{f2(xl)}</text>
    <text x={X1} y={Y1 + 12} textAnchor="end" fill={MUTED} fontSize="8">{f2(xh)}</text>
    <text x={X0 - 4} y={Y1 + 3} textAnchor="end" fill={MUTED} fontSize="8">{f2(yl)}</text>
    <text x={X0 - 4} y={Y0 + 8} textAnchor="end" fill={MUTED} fontSize="8">{f2(yh)}</text>
  </>
}

function Chart({ children }: { children: ReactNode }) {
  return <svg viewBox="0 0 420 250" role="img" aria-label="Computed concept model" className="pw-plot">
    <defs><pattern id="pw-grid" width="24" height="24" patternUnits="userSpaceOnUse"><path d="M24 0H0V24" fill="none" stroke="rgba(160,184,205,.12)" strokeWidth="1" /></pattern></defs>
    <rect x="0" y="0" width="420" height="250" fill="url(#pw-grid)" rx="10" />
    {children}
  </svg>
}

function Metric({ k, v }: { k: string; v: string }) { return <div><dt>{k}</dt><dd>{v}</dd></div> }

export default function ConceptProbe({ planetId, def, accent }: { planetId: string; def: ProbeDef; accent: string }) {
  const meta = useMemo(() => controlsFor(def), [def])
  const [vals, setVals] = useState<Record<string, number>>(meta.initial)
  const [kernel, setKernel] = useState<KernelId>(meta.kernel ?? 'edge')
  const set = (k: string, v: number) => setVals(s => ({ ...s, [k]: v }))
  const reset = () => { setVals(meta.initial); if (meta.kernel) setKernel(meta.kernel) }

  const view = useMemo((): { chart: ReactNode; metrics: [string, string][]; readout: string } => {
    switch (def.engine) {
      case 'matrix': {
        const r = matrixMap(vals.a, vals.b, vals.c, vals.d)
        const dom = 3, tr = (x: number, y: number) => [vals.a * x + vals.b * y, vals.c * x + vals.d * y] as const
        const seg = (x1: number, y1: number, x2: number, y2: number) => { const [u1, v1] = tr(x1, y1), [u2, v2] = tr(x2, y2); return <line key={`${x1},${y1},${x2},${y2}`} x1={sx(u1, -dom, dom)} y1={sy(v1, -dom, dom)} x2={sx(u2, -dom, dom)} y2={sy(v2, -dom, dom)} stroke={accent} strokeWidth="0.9" opacity=".38" /> }
        const lines: ReactNode[] = []
        for (let i = -2; i <= 2; i++) { lines.push(seg(i, -2, i, 2)); lines.push(seg(-2, i, 2, i)) }
        const [e1x, e1y] = tr(1, 0), [e2x, e2y] = tr(0, 1)
        return { chart: <Chart><Axes xl={-dom} xh={dom} yl={-dom} yh={dom} xLabel="OUTPUT COORDINATE u" yLabel="OUTPUT COORDINATE v" />
          <line x1={sx(-dom, -dom, dom)} y1={sy(0, -dom, dom)} x2={sx(dom, -dom, dom)} y2={sy(0, -dom, dom)} stroke="rgba(190,207,220,.28)" />
          <line x1={sx(0, -dom, dom)} y1={sy(-dom, -dom, dom)} x2={sx(0, -dom, dom)} y2={sy(dom, -dom, dom)} stroke="rgba(190,207,220,.28)" />
          {lines}
          <line x1={sx(0, -dom, dom)} y1={sy(0, -dom, dom)} x2={sx(e1x, -dom, dom)} y2={sy(e1y, -dom, dom)} stroke={GOLD} strokeWidth="2.4" />
          <line x1={sx(0, -dom, dom)} y1={sy(0, -dom, dom)} x2={sx(e2x, -dom, dom)} y2={sy(e2y, -dom, dom)} stroke={BLUE} strokeWidth="2.4" />
          <circle cx={sx(e1x, -dom, dom)} cy={sy(e1y, -dom, dom)} r="4" fill={GOLD} /><circle cx={sx(e2x, -dom, dom)} cy={sy(e2y, -dom, dom)} r="4" fill={BLUE} />
        </Chart>, metrics: [['determinant det A', f2(r.det)], ['area scale |det A|', f2(r.areaScale)], ['trace', f2(r.trace)], ['eigenvalues', r.eigen]], readout: `e₁ → (${f2(e1x)}, ${f2(e1y)}), e₂ → (${f2(e2x)}, ${f2(e2y)})` }
      }
      case 'curve': {
        const shape = (def.config?.shape ?? 'wave') as CurveShape
        const r = curveProbe(shape, vals.p, vals.x0)
        const ys = [...r.points.map(p => p.y), 0, r.f], yl = Math.min(...ys) - 0.4, yh = Math.max(...ys) + 0.4
        const tan = [{ x: vals.x0 - 0.9, y: r.f - r.slope * 0.9 }, { x: vals.x0 + 0.9, y: r.f + r.slope * 0.9 }]
        const areaPts = r.points.filter(p => (vals.x0 >= 0 ? p.x >= 0 && p.x <= vals.x0 : p.x <= 0 && p.x >= vals.x0))
        return { chart: <Chart><Axes xl={-3.2} xh={3.2} yl={yl} yh={yh} xLabel="INPUT x" yLabel="OUTPUT f(x)" />
          <line x1={X0} y1={sy(0, yl, yh)} x2={X1} y2={sy(0, yl, yh)} stroke="rgba(190,207,220,.3)" strokeDasharray="3 4" />
          {areaPts.length > 1 && <polygon points={`${sx(areaPts[0].x, -3.2, 3.2)},${sy(0, yl, yh)} ${line(areaPts, -3.2, 3.2, yl, yh)} ${sx(areaPts[areaPts.length - 1].x, -3.2, 3.2)},${sy(0, yl, yh)}`} fill={accent} opacity=".2" />}
          <polyline points={line(r.points, -3.2, 3.2, yl, yh)} fill="none" stroke={accent} strokeWidth="2.4" strokeLinecap="round" />
          <line x1={sx(clamp(tan[0].x, -3.2, 3.2), -3.2, 3.2)} y1={sy(tan[0].y, yl, yh)} x2={sx(clamp(tan[1].x, -3.2, 3.2), -3.2, 3.2)} y2={sy(tan[1].y, yl, yh)} stroke={GOLD} strokeWidth="1.8" strokeDasharray="5 4" />
          <circle cx={sx(vals.x0, -3.2, 3.2)} cy={sy(r.f, yl, yh)} r="5" fill={GOLD} stroke="#071522" strokeWidth="1.5" />
        </Chart>, metrics: [['f(x₀)', f2(r.f)], ['slope f′(x₀)', f2(r.slope)], ['curvature f″(x₀)', f2(r.curvature)], ['signed area from 0 to x₀', f2(r.area)]], readout: r.slope > 0 ? 'positive slope — the function rises locally' : r.slope < 0 ? 'negative slope — the function falls locally' : 'zero slope — a stationary point' }
      }
      case 'samples': {
        const dist = (def.config?.dist ?? 'normal') as DistId
        const r = drawSamples(dist, Math.round(vals.n), vals.param)
        const yh = Math.max(...r.bins.map(b => b.count)) * 1.12 || 1, xl = r.lo - (r.hi - r.lo) * 0.05, xh = r.hi + (r.hi - r.lo) * 0.05
        const bw = ((X1 - X0) / r.bins.length) - 1.5
        return { chart: <Chart><Axes xl={xl} xh={xh} yl={0} yh={yh} xLabel="VALUE" yLabel="COUNT" />
          {r.bins.map((b, i) => { const x = sx(b.x0, xl, xh), h = Math.max(0, sy(0, 0, yh) - sy(b.count, 0, yh)); return <rect key={i} x={x} y={sy(b.count, 0, yh)} width={Math.max(1, bw)} height={h} fill={i % 2 ? accent : GOLD} opacity=".78" rx="1" /> })}
          <line x1={sx(r.mean, xl, xh)} y1={Y0} x2={sx(r.mean, xl, xh)} y2={Y1} stroke="#fff" strokeWidth="1.2" strokeDasharray="4 4" />
          <text x={sx(r.mean, xl, xh) + 5} y={Y0 + 12} fill="#fff" fontSize="8">mean {f2(r.mean)}</text>
        </Chart>, metrics: [['sample mean x̄', f2(r.mean)], ['sample standard deviation s', f2(r.sd)], ['standard error s/√n', f2(r.se)], ['observed range', `${f2(r.lo)} – ${f2(r.hi)}`]], readout: `${r.values.length} seeded draws · mean ± 2·SE ≈ ${f2(r.mean - 2 * r.se)} to ${f2(r.mean + 2 * r.se)}` }
      }
      case 'fit': {
        const r = fitPolynomial(Math.round(vals.degree), vals.noise, vals.train)
        const ys = [...r.points.map(p => p.y), ...r.curve.map(p => p.y)], yl = Math.min(...ys) - 0.3, yh = Math.max(...ys) + 0.3
        return { chart: <Chart><Axes xl={-1.05} xh={1.05} yl={yl} yh={yh} xLabel="INPUT x" yLabel="TARGET y" />
          {r.points.map((p, i) => <circle key={i} cx={sx(p.x, -1.05, 1.05)} cy={sy(p.y, yl, yh)} r="4" fill={p.train ? accent : GOLD} stroke="#071522" strokeWidth="1.2" />)}
          <polyline points={line(r.curve, -1.05, 1.05, yl, yh)} fill="none" stroke="#f5f3ec" strokeWidth="2" strokeLinecap="round" />
        </Chart>, metrics: [['training MSE', f2(r.trainMse)], ['validation MSE', f2(r.valMse)], ['best degree on validation', `${r.bestDegree} (MSE ${f2(r.valByDegree[r.bestDegree])})`], ['generalisation gap', f2(r.valMse - r.trainMse)]], readout: `${r.points.filter(p => p.train).length} training points · ${r.points.filter(p => !p.train).length} validation points · degree ${Math.round(vals.degree)}` }
      }
      case 'descent': {
        const r = descend(vals.lr, Math.round(vals.steps), vals.w0)
        const curve = Array.from({ length: 141 }, (_, i) => { const w = -2.5 + (7 * i) / 140; return { x: w, y: lossOf(w) } })
        const yh = Math.min(60, Math.max(4, ...r.path.map(p => p.loss)) * 1.15)
        const pts = r.path.filter(p => p.loss <= yh)
        return { chart: <Chart><Axes xl={-2.5} xh={4.5} yl={0} yh={yh} xLabel="WEIGHT w" yLabel="LOSS L(w)" />
          <polyline points={line(curve.filter(p => p.y <= yh), -2.5, 4.5, 0, yh)} fill="none" stroke="rgba(190,207,220,.5)" strokeWidth="1.6" />
          <polyline points={pts.map(p => `${sx(p.w, -2.5, 4.5)},${sy(p.loss, 0, yh)}`).join(' ')} fill="none" stroke={accent} strokeWidth="1.4" opacity=".8" />
          {pts.map((p, i) => <circle key={i} cx={sx(p.w, -2.5, 4.5)} cy={sy(p.loss, 0, yh)} r={i === 0 ? 4.5 : 3} fill={i === 0 ? BLUE : GOLD} stroke="#071522" strokeWidth="1" />)}
        </Chart>, metrics: [['final weight', f2(r.finalW)], ['final loss', f2(r.finalLoss)], ['steps taken', String(r.path.length - 1)], ['status', r.status]], readout: r.status === 'converged' ? 'gradient near zero — the iteration has settled' : r.status === 'diverged' ? 'the step size is too large for this curvature — iterates blow up' : r.status === 'oscillating' ? 'loss is rising again — the step size overshoots the minimum' : 'loss is still falling — more iterations or a larger step may help' }
      }
      case 'kmeans': {
        const r = runKMeans(Math.round(vals.k), Math.round(vals.iter))
        return { chart: <Chart><Axes xl={-1.5} xh={1.5} yl={-1.5} yh={1.5} xLabel="FEATURE 1" yLabel="FEATURE 2" />
          {r.points.map((p, i) => <circle key={i} cx={sx(p.x, -1.5, 1.5)} cy={sy(p.y, -1.5, 1.5)} r="5" fill={PALETTE[p.c % PALETTE.length]} opacity=".9" />)}
          {r.centroids.map((c, i) => <g key={i} stroke="#fff" strokeWidth="2"><line x1={sx(c.x, -1.5, 1.5) - 7} y1={sy(c.y, -1.5, 1.5)} x2={sx(c.x, -1.5, 1.5) + 7} y2={sy(c.y, -1.5, 1.5)} /><line x1={sx(c.x, -1.5, 1.5) - 7} y1={sy(c.y, -1.5, 1.5) + 7} x2={sx(c.x, -1.5, 1.5) + 7} y2={sy(c.y, -1.5, 1.5) - 7} /></g>)}
        </Chart>, metrics: [['within-cluster inertia', f2(r.inertia)], ['cluster sizes', r.sizes.join(' · ')], ['iterations run', String(Math.round(vals.iter))], ['clusters k', String(Math.round(vals.k))]], readout: r.sizes.some(s => s === 0) ? 'a cluster has no members — k is larger than the data support' : 'every cluster has members; each centroid sits at its members’ mean' }
      }
      case 'threshold': {
        const r = thresholdMetrics(vals.t)
        return { chart: <Chart><Axes xl={0} xh={1} yl={0} yh={1} xLabel="FALSE POSITIVE RATE" yLabel="TRUE POSITIVE RATE" />
          <line x1={X0} y1={Y1} x2={X1} y2={Y0} stroke="rgba(190,207,220,.35)" strokeDasharray="4 4" />
          <polyline points={r.roc.map(p => `${sx(p.fpr, 0, 1)},${sy(p.tpr, 0, 1)}`).join(' ')} fill="none" stroke={GOLD} strokeWidth="2.2" />
          <circle cx={sx(r.fpr, 0, 1)} cy={sy(r.tpr, 0, 1)} r="5.5" fill={accent} stroke="#fff" strokeWidth="1.5" />
        </Chart>, metrics: [['precision', f2(r.precision)], ['recall (TPR)', f2(r.recall)], ['F1 score', f2(r.f1)], ['accuracy', f2(r.accuracy)], ['ROC AUC', f2(r.auc)], ['confusion matrix', `TP ${r.tp} · FP ${r.fp} · TN ${r.tn} · FN ${r.fn}`]], readout: `threshold ${f2(vals.t)} · ${r.tp + r.fn} positives and ${r.tn + r.fp} negatives in the seeded test set` }
      }
      case 'retention': {
        const r = retention(vals.days, Math.round(vals.reviews))
        const gaps = [1, 3, 7, 14, 30]; let t = 0; const marks: number[] = []
        for (let i = 0; i < Math.round(vals.reviews); i++) { t += gaps[i]; if (t <= vals.days) marks.push(t) }
        return { chart: <Chart><Axes xl={0} xh={vals.days} yl={0} yh={1} xLabel="DAYS" yLabel="RECALL PROBABILITY" />
          {marks.map(m => <line key={m} x1={sx(m, 0, vals.days)} y1={Y0} x2={sx(m, 0, vals.days)} y2={Y1} stroke={GOLD} strokeWidth="1.2" strokeDasharray="3 4" />)}
          <polyline points={r.curve.map(p => `${sx(p.d, 0, vals.days)},${sy(p.r, 0, 1)}`).join(' ')} fill="none" stroke={accent} strokeWidth="2.4" />
          <circle cx={sx(vals.days, 0, vals.days)} cy={sy(r.retention, 0, 1)} r="5" fill={GOLD} stroke="#071522" strokeWidth="1.5" />
        </Chart>, metrics: [['recall at day ' + Math.round(vals.days), `${Math.round(r.retention * 100)}%`], ['reviews completed', `${r.reviews} of ${Math.round(vals.reviews)}`], ['memory stability S', `${f2(r.stability)} days`], ['next review gap', `${r.nextGap} days`]], readout: `${Math.round(r.retention * 100)}% recall on day ${Math.round(vals.days)} — ${r.due ? 'below 90%, a review is due now' : 'still above 90%, the next review can wait'}` }
      }
      case 'growth': {
        const r = compound(vals.rate, vals.years, Math.round(vals.n))
        const yh = Math.max(r.final, ...r.curve.map(p => p.linear)) * 1.06
        return { chart: <Chart><Axes xl={0} xh={vals.years} yl={0} yh={yh} xLabel="YEARS" yLabel="VALUE (PRINCIPAL 1000)" />
          <polyline points={r.curve.map(p => `${sx(p.t, 0, vals.years)},${sy(p.linear, 0, yh)}`).join(' ')} fill="none" stroke={GOLD} strokeWidth="1.6" strokeDasharray="5 4" />
          <polyline points={r.curve.map(p => `${sx(p.t, 0, vals.years)},${sy(p.a, 0, yh)}`).join(' ')} fill="none" stroke={accent} strokeWidth="2.4" />
        </Chart>, metrics: [['final value', f2(r.final)], ['total growth', f2(r.growth)], ['effective annual rate', `${(r.effective * 100).toFixed(2)}%`], ['doubling time', Number.isFinite(r.doubling) ? `${f2(r.doubling)} years` : 'never']], readout: `${Math.round(vals.n)} compounding period(s) per year at ${f2(vals.rate)}% nominal · dashed line is simple linear growth` }
      }
      case 'conv': {
        const img = sampleImage(), K = KERNELS[kernel], out = convolve(img, K.k), flat = out.flat()
        const lo = Math.min(...flat), hi = Math.max(...flat), span = hi - lo || 1, cell = 19, n = img.length, m = out.length
        const tone = (v: number) => { const t = clamp((v - lo) / span, 0, 1); return `rgb(${Math.round(10 + 235 * t)},${Math.round(28 + 190 * t)},${Math.round(45 + 150 * t)})` }
        return { chart: <Chart>
          <text x={X0 + (n * cell) / 2} y={26} textAnchor="middle" fill={MUTED} fontSize="9" letterSpacing="1.5">INPUT {n}×{n}</text>
          <text x={X1 - (m * cell) / 2} y={26} textAnchor="middle" fill={MUTED} fontSize="9" letterSpacing="1.5">OUTPUT {m}×{m}</text>
          {img.map((row, y) => row.map((v, x) => <rect key={`i${x}-${y}`} x={X0 + 18 + x * cell} y={40 + y * cell} width={cell - 2} height={cell - 2} rx="2" fill={`rgba(190,215,235,${0.12 + 0.8 * v})`} />))}
          {out.map((row, y) => row.map((v, x) => <rect key={`o${x}-${y}`} x={X1 - m * cell - 2 + x * cell} y={40 + 9 + y * cell} width={cell - 2} height={cell - 2} rx="2" fill={tone(v)} stroke="rgba(255,255,255,.08)" />))}
        </Chart>, metrics: [['kernel', K.name], ['kernel sum', f2(K.k.reduce((s, v) => s + v, 0))], ['output range', `${f2(lo)} to ${f2(hi)}`], ['output size', `${m}×${m} (valid convolution)`]], readout: kernel === 'blur' ? 'kernel sums to 1 — average brightness is preserved' : kernel === 'edge' ? 'kernel sums to 0 — flat areas cancel, edges survive' : kernel === 'sharpen' ? 'centre is boosted while neighbours are subtracted — contrast increases' : 'asymmetric weights respond to direction, like a relief lighting effect' }
      }
      case 'array': {
        const op = (def.config?.op ?? 'broadcast') as ArrayOp
        const r = arrayProbe(op, vals.scalar)
        const shown = op === 'standardise' ? r.out : r.out
        const yl = Math.min(0, ...shown) * 1.15, yh = Math.max(0, ...shown) * 1.15 || 1, bw = (X1 - X0) / shown.length - 3
        const title = op === 'cumsum' ? 'RUNNING TOTAL' : op === 'standardise' ? 'Z-SCORES' : op === 'stats' ? 'SORTED COLUMN' : 'ARRAY × SCALAR'
        return { chart: <Chart><Axes xl={0} xh={shown.length} yl={yl} yh={yh} xLabel="ELEMENT INDEX" yLabel={title} />
          <line x1={X0} y1={sy(0, yl, yh)} x2={X1} y2={sy(0, yl, yh)} stroke="rgba(190,207,220,.4)" />
          {shown.map((v, i) => { const y0 = sy(Math.max(0, v), yl, yh), y1 = sy(Math.min(0, v), yl, yh); return <rect key={i} x={X0 + 4 + i * ((X1 - X0) / shown.length)} y={y0} width={bw} height={Math.max(1.5, y1 - y0)} rx="2" fill={v < 0 ? GOLD : accent} opacity=".85" /> })}
        </Chart>, metrics: [['elements', String(r.raw.length)], ['column mean', f2(r.mean)], ['column standard deviation', f2(r.sd)], ['min · median · max', `${f2(r.min)} · ${f2(r.median)} · ${f2(r.max)}`]], readout: op === 'standardise' ? 'z = (x − mean) / sd gives mean 0 and standard deviation 1' : op === 'cumsum' ? 'each bar is the running total of the sequence up to that index' : op === 'stats' ? 'bars show the column sorted, so the shape and spread are visible at a glance' : `every element is multiplied by ${f2(vals.scalar)} in one vectorised operation` }
      }
      default: return { chart: null, metrics: [], readout: '' }
    }
  }, [def, vals, kernel, accent])

  const config = def.config ?? {}
  return <div className="pw-probe" data-probe={def.engine} data-planet={planetId} data-float="chart">
    <div className="pw-visual-top"><span>{def.title.toUpperCase()}</span><span>COMPUTED LIVE · SEEDED DATA</span></div>
    {(meta.list.length > 0 || def.engine === 'conv') && <div className="pw-probe-controls">
      {meta.list.map(c => <label key={c.key}><span>{c.label}</span><input type="range" min={c.min} max={c.max} step={c.step} value={vals[c.key]} onChange={e => set(c.key, Number(e.target.value))} /><output>{c.fmt ? c.fmt(vals[c.key]) : c.step < 1 ? f2(vals[c.key]) : String(Math.round(vals[c.key]))}</output></label>)}
      {def.engine === 'conv' && <div className="pw-probe-kernels" role="group" aria-label="Convolution kernel">{(Object.keys(KERNELS) as KernelId[]).map(k => <button key={k} type="button" aria-pressed={kernel === k} onClick={() => setKernel(k)}>{k}</button>)}</div>}
    </div>}
    {view.chart}
    <p className="pw-probe-readout" aria-live="polite">{view.readout}</p>
    <dl className="pw-probe-metrics">{view.metrics.map(([k, v]) => <Metric key={k} k={k} v={v} />)}</dl>
    <p className="pw-visual-note">{def.note} <span className="pw-probe-hint">Seeded synthetic data · not a measured dataset. {Object.keys(config).length > 0 ? '' : ''}<button type="button" className="pw-probe-reset" onClick={reset}>Reset</button></span></p>
  </div>
}

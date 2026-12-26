import { useMemo, useState } from 'react'
import { Tex } from '../edu/Rich'
import { LAB_COL, LabShell, Picker, Range, Scatter, StatGrid, num, type ScatterSeries } from './parts'
import { dot, forwardStagewise, inverse, matMul, matVec, transpose, type Mat } from '../../ml/foundations'

const XS = [0.4, 0.9, 1.3, 1.8, 2.2, 2.7, 3.1, 3.6, 4.0]
const YS = [1.6, 2.3, 2.0, 3.4, 3.8, 4.0, 5.1, 5.8, 6.0]

/** Ridge solution (X^T X + lambda I)^-1 X^T y for an already centred interpolated problem. */
function ridgeFit(X: Mat, y: number[], lambda: number): number[] {
  const p = X[0].length
  const XtX = matMul(transpose(X), X).map((row, i) => row.map((v, j) => v + (i === j ? lambda : 0)))
  const Xty = matVec(transpose(X), y)
  try { return matVec(inverse(XtX), Xty) } catch { return new Array(p).fill(NaN) }
}

export default function RegularizationLab() {
  const [reg, setReg] = useState<'ridge' | 'lasso'>('ridge')
  const [lambda, setLambda] = useState(0.1)
  const [eps, setEps] = useState(0.05)

  const poly = useMemo(() => {
    // Vandermonde design for a cubic on centred, scaled x
    // The response is centred on its mean 3.8, which becomes the (unpenalised) intercept; only the three polynomial coefficients are penalised.
    const xs = XS.map(x => (x - 2.2) / 1.5), ys = YS.map(y => y - 3.8)
    const X: Mat = xs.map(x => [x, x * x, x * x * x])
    const b = reg === 'ridge' ? ridgeFit(X, ys, lambda) : forwardStagewise(X, ys, Math.max(eps, 0.005), 120).slice(-1)[0].alphas
    const coef = [3.8, ...b]
    const fit = (xx: number) => { const t = (xx - 2.2) / 1.5; return 3.8 + b[0] * t + b[1] * t * t + b[2] * t * t * t }
    const ss = ys.reduce((s, y, i) => s + (dot(X[i], b) - y) ** 2, 0)
    return { xs: XS, ys: YS, X, coef, fit, mse: ss / xs.length, train: XS.map((x, i) => ({ x, y: YS[i] })), line: Array.from({ length: 81 }, (_, i) => { const x = 0 + i * 0.05; return { x, y: fit(x) } }) }
  }, [reg, lambda, eps])

  const pathData = useMemo(() => {
    const pts: { name: string; color: string; pts: { x: number; y: number }[]; kind: 'line' }[] = []
    const Xc = XS.map(x => (x - 2.2) / 1.5), yc = YS.map(y => y - 3.8)
    const lam = Array.from({ length: 41 }, (_, i) => Math.pow(10, -2 + i * 0.1))
    for (let j = 1; j <= 3; j++) {
      pts.push({ name: `β${j} (ridge)`, color: LAB_COL[(j + 1) % 5], kind: 'line', pts: lam.map(l => { const X: Mat = Xc.map(x => [x, x * x, x * x * x]); const c = ridgeFit(X, yc, l); return { x: -Math.log10(l), y: c[j - 1] } }) })
    }
    return pts
  }, [])

  const series: ScatterSeries[] = [
    { name: 'data', color: LAB_COL[0], pts: poly.train.map(p => ({ x: p.x, y: p.y })) },
    { name: reg === 'ridge' ? `ridge fit (λ=${lambda})` : `stagewise path (ε=${eps})`, color: LAB_COL[2], pts: poly.line, kind: 'line' },
  ]

  return <LabShell
    title="Regularization laboratory"
    lead="Fit a cubic to nine noisy points. Ridge shrinks the three polynomial coefficients smoothly, damping each direction of the design by dᵢ²/(dᵢ²+λ); the stagewise (lasso-style) path moves one coefficient at a time in steps of ε, producing sparse solutions. The coefficient path shows every coefficient on a logarithmic scale as the penalty strength changes."
    math={<Tex tex={String.raw`\hat\beta_{\text{ridge}}=\arg\min_\beta\ \lVert y-X\beta\rVert_2^2+\lambda\lVert\beta\rVert_2^2,\qquad \hat\beta_{\text{lasso}}=\arg\min_\beta\ \tfrac{1}{2n}\lVert y-X\beta\rVert_2^2+\lambda\lVert\beta\rVert_1`} display />}
    note="The nine points are a fixed synthetic sample; the cubic design matrix is centred and scaled, and the response is centred so that its mean 3.8 acts as the unpenalised intercept. Ridge coefficients are computed by solving the regularised normal equations exactly (matrix inverse); the lasso-style coefficients are produced by forward stagewise steps of size ε (an approximation to the L1 path, not coordinate descent)."
    controls={<>
      <Picker label="Penalty" value={reg} onChange={setReg} options={[{ id: 'ridge', name: 'L2 (ridge): closed-form normal equations' }, { id: 'lasso', name: 'L1-style: forward stagewise path' }]} />
      {reg === 'ridge'
        ? <Range label="Ridge penalty λ" v={lambda} set={setLambda} min={0} max={5} step={0.05} />
        : <Range label="Stagewise step ε" v={eps} set={setEps} min={0.01} max={0.25} step={0.01} />}
      <div className="edu-lab-actions"><button type="button" onClick={() => { setLambda(0.1); setEps(0.05); setReg('ridge') }}>Reset</button></div>
      <p className="text-xs" style={{ color: 'var(--muted)' }}>Coefficients β (intercept, linear, quadratic, cubic): {poly.coef.map(c => num(c, 3)).join(', ')}</p>
    </>}>
    <div className="edu-lab-grid2">
      <div>
        <Scatter aria="Cubic fit with regularisation" series={series} xLabel="x" yLabel="y" width={440} height={250} xMin={0} xMax={4.2} />
        <p className="edu-caption" style={{ textAlign: 'left' }}>With λ = 0 the cubic least-squares fit follows the noisy points closely and can swing between them. Increasing λ shrinks the coefficients toward zero and flattens the curve; the training error rises while the wiggliness (and variance) falls.</p>
      </div>
      <div>
        <StatGrid items={[
          ['Training MSE', num(poly.mse, 4)],
          ['β₁ (linear)', num(poly.coef[1], 4)],
          ['β₂ (quadratic)', num(poly.coef[2], 4)],
          ['β₃ (cubic)', num(poly.coef[3], 4)],
          ['‖β‖₂', num(Math.hypot(...poly.coef.slice(1)), 4)],
          ['‖β‖₁', num(poly.coef.slice(1).reduce((s, v) => s + Math.abs(v), 0), 4)],
          ['Non-zero coefficients', String(poly.coef.slice(1).filter(v => Math.abs(v) > 1e-9).length)],
        ]} />
        <p className="edu-caption" style={{ textAlign: 'left' }}>For a design with orthonormal columns the ridge estimate is simply βⱼ/(1+λ): larger λ shrinks more. The quadratic penalty spreads shrinkage evenly, whereas the L1-style path sets coefficients to exactly zero — the source of sparsity.</p>
      </div>
    </div>
    <Scatter aria="Coefficient path for ridge regression" series={pathData} xLabel="−log10 λ (larger = weaker penalty)" yLabel="coefficient" width={520} height={220} />
    <p className="edu-caption" style={{ textAlign: 'left' }}>As λ → 0 the coefficients approach their unregularised values; as λ → ∞ they all tend to zero like (XᵀX)⁻¹-scaled 1/λ. The path has no kinks (L2 is smooth); an L1 path would show coefficients hitting zero one at a time.</p>
  </LabShell>
}

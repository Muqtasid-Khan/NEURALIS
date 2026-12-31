import { useEffect, useMemo, useState } from 'react'
import { Tex } from '../edu/Rich'
import { LAB_COL, LabShell, Picker, Range, Scatter, StatGrid, num } from './parts'
import { exactLineSearch, jacobiEigen, type Mat } from '../../ml/foundations'

/** f(x, y) = 1/2 [ax x² + 2b xy + cy y²] + d x + e y (a 2-parameter quadratic). */
interface Quad { ax: number; b: number; cy: number; d: number; e: number }

const f = (q: Quad, x: number, y: number) => 0.5 * (q.ax * x * x + 2 * q.b * x * y + q.cy * y * y) + q.d * x + q.e * y
const grad = (q: Quad, x: number, y: number): [number, number] => [q.ax * x + q.b * y + q.d, q.b * x + q.cy * y + q.e]

interface Config { name: string; q: Quad; notes: string }
const CONFIGS: Config[] = [
  { name: 'Ill-conditioned', q: { ax: 1.02, b: 0.98, cy: 1.02, d: -2.82, e: -3.18 }, notes: 'Hessian eigenvalues 0.04 and 2.0, condition number 50 (minimum at (−3, 6)): a narrow valley where steepest descent zig-zags.' },
  { name: 'Well-conditioned', q: { ax: 2, b: 0.3, cy: 3, d: -2, e: -1 }, notes: 'Hessian eigenvalues ≈ 1.92 and 3.08, condition number ≈ 1.61: descent is almost aligned with the minimum.' },
  { name: 'Diagonal (separable)', q: { ax: 3, b: 0, cy: 0.5, d: -3, e: 0.5 }, notes: 'No cross term: each coordinate converges independently at its own rate.' },
  { name: 'Isotropic', q: { ax: 2, b: 0, cy: 2, d: -4, e: 2 }, notes: 'Hessian = 2I: gradient descent with step 1/L reaches the minimum in one step.' },
]

type Method = 'gd' | 'momentum' | 'newton'

interface RunPoint { x: number; y: number; f: number; gn: number }

function run(q: Quad, method: Method, eta: number, momentum: number, x0: [number, number], iters: number): RunPoint[] {
  const H: Mat = [[q.ax, q.b], [q.b, q.cy]]
  const g0 = grad(q, x0[0], x0[1])
  // For the step-stability threshold: optimal constant step for steepest descent is 2 / (L + μ)
  const e = jacobiEigen(H)
  const L = Math.max(...e.values), mu = Math.min(...e.values)
  const etaOpt = 2 / (L + Math.max(mu, 0))
  let x = x0[0], y = x0[1], vx = 0, vy = 0
  const out: RunPoint[] = [{ x, y, f: f(q, x, y), gn: Math.hypot(...grad(q, x, y)) }]
  for (let k = 0; k < iters; k++) {
    const g = grad(q, x, y)
    const gnorm = Math.hypot(g[0], g[1])
    if (gnorm < 1e-12 || !Number.isFinite(gnorm) || gnorm > 1e12) { out.push({ x, y, f: f(q, x, y), gn: gnorm }); break }
    if (method === 'newton') {
      const alpha = exactLineSearch(g, [-g[0], -g[1]], H)
      x -= alpha * g[0]; y -= alpha * g[1]
    } else if (method === 'momentum') {
      vx = momentum * vx - eta * g[0]; vy = momentum * vy - eta * g[1]
      x += vx; y += vy
    } else {
      x -= eta * g[0]; y -= eta * g[1]
    }
    out.push({ x, y, f: f(q, x, y), gn: Math.hypot(...grad(q, x, y)) })
  }
  return out
}

export default function GradientDescentLab() {
  const [cfg, setCfg] = useState(0)
  const q = CONFIGS[cfg].q
  const [method, setMethod] = useState<Method>('gd')
  const [eta, setEta] = useState(0.9)
  const [mom, setMom] = useState(0.5)
  const [x0, setX0] = useState<[number, number]>([-4, 4])
  const [iters, setIters] = useState(0)

  useEffect(() => { setIters(0) }, [cfg, method, eta, mom, x0])

  const H: Mat = [[q.ax, q.b], [q.b, q.cy]]
  const eig = useMemo(() => jacobiEigen(H), [cfg])
  const L = Math.max(...eig.values), mu = Math.min(...eig.values)
  const kappa = mu > 0 ? L / mu : NaN
  const etaOpt = 2 / (L + mu)
  const etaMax = 2 / L
  const star: [number, number] = useMemo(() => { const det = q.ax * q.cy - q.b * q.b; return [(-q.d * q.cy + q.b * q.e) / det, (q.b * q.d - q.ax * q.e) / det] }, [cfg])

  const gdFull = useMemo(() => run(q, 'gd', etaOpt, 0, x0, 60), [cfg, x0])
  const userRun = useMemo(() => run(q, method, eta, mom, x0, Math.min(200, iters === 0 ? 1 : iters)), [cfg, method, eta, mom, x0, iters])

  // Contour grid in data coordinates
  const W = 440, Hh = 380, AR = W / Hh
  const [xmin, xmax, ymin, ymax] = useMemo(() => {
    const all = [...gdFull.slice(0, 25), ...userRun, { x: star[0], y: star[1], f: 0, gn: 0 }]
    const xs = all.map(p => p.x), ys = all.map(p => p.y)
    let a = Math.min(...xs), b = Math.max(...xs), c = Math.min(...ys), d = Math.max(...ys)
    const pad = Math.max(b - a, d - c) * 0.15 + 0.5
    a -= pad; b += pad; c -= pad; d += pad
    const cx = (a + b) / 2, cy = (c + d) / 2
    const halfW = Math.max((b - a) / 2, ((d - c) / 2) * AR)
    const halfH = halfW / AR
    return [cx - halfW, cx + halfW, cy - halfH, cy + halfH]
  }, [gdFull, userRun, star])
  const sx = (x: number) => ((x - xmin) / (xmax - xmin)) * W
  const sy = (y: number) => Hh - ((y - ymin) / (ymax - ymin)) * Hh

  // contour paths via marching squares at a few levels
  const levels = useMemo(() => {
    const G = 46
    const vals: number[][] = []
    for (let i = 0; i <= G; i++) { vals.push([]); for (let j = 0; j <= G; j++) vals[i].push(f(q, xmin + (i / G) * (xmax - xmin), ymin + (j / G) * (ymax - ymin))) }
    const lo = Math.min(...vals.flat()), hi = Math.max(...vals.flat())
    const lv = Array.from({ length: 7 }, (_, k) => lo + ((k + 0.7) / 7) * (hi - lo))
    const segs: { x1: number; y1: number; x2: number; y2: number }[][] = []
    for (const c of lv) {
      const out: { x1: number; y1: number; x2: number; y2: number }[] = []
      for (let i = 0; i < G; i++) for (let j = 0; j < G; j++) {
        const a = vals[i][j], b = vals[i + 1][j], d = vals[i + 1][j + 1], e = vals[i][j + 1]
        const pts: [number, number][] = []
        const edge = (v1: number, v2: number, p1: [number, number], p2: [number, number]) => { if ((v1 - c) * (v2 - c) < 0) { const t = (c - v1) / (v2 - v1); pts.push([p1[0] + t * (p2[0] - p1[0]), p1[1] + t * (p2[1] - p1[1])]) } }
        const X = (i / G) * (xmax - xmin) + xmin, X2 = ((i + 1) / G) * (xmax - xmin) + xmin, Y = (j / G) * (ymax - ymin) + ymin, Y2 = ((j + 1) / G) * (ymax - ymin) + ymin
        edge(a, b, [X, Y], [X2, Y]); edge(b, d, [X2, Y], [X2, Y2]); edge(d, e, [X2, Y2], [X, Y2]); edge(e, a, [X, Y2], [X, Y])
        if (pts.length >= 2) out.push({ x1: sx(pts[0][0]), y1: sy(pts[0][1]), x2: sx(pts[1][0]), y2: sy(pts[1][1]) })
      }
      segs.push(out)
    }
    return segs
  }, [cfg, xmin, xmax, ymin, ymax])

  const pt = (p: RunPoint) => ({ x: sx(p.x), y: sy(p.y) })
  const pathLine = (pts: RunPoint[]) => pts.filter(p => Number.isFinite(p.x) && Number.isFinite(p.y) && Math.abs(p.x) < 1e6 && Math.abs(p.y) < 1e6 && p.x >= xmin - 5 && p.x <= xmax + 5 && p.y >= ymin - 5 && p.y <= ymax + 5).map(pt)

  const conv = userRun.map((p, i) => ({ x: i, y: p.f === 0 ? 0 : Math.log10(Math.max(Math.abs(p.f - f(q, star[0], star[1])), 1e-16)) }))

  const gradAt = grad(q, x0[0], x0[1])
  const last = userRun[userRun.length - 1]
  const userKappa = Number.isFinite(kappa) ? Math.sqrt(kappa) : NaN
  const optKappa = Number.isFinite(kappa) ? (kappa - 1) / (kappa + 1) : NaN
  const ratio = eta / etaMax

  return <LabShell
    title="Gradient descent laboratory"
    lead="Minimise a 2-parameter quadratic f(x, y) = ½[ax x² + 2bxy + cy y²] + dx + ey. The contour lines are the level sets of f, the teal line is your trajectory, the dashed yellow line is steepest descent with the optimal step. Try the ill-conditioned valley, then increase the step size until the iteration diverges."
    math={<Tex tex={String.raw`\theta_{k+1}=\theta_k-\eta\nabla f(\theta_k),\qquad f(\theta)=\tfrac12\theta^{\top}H\theta+c^{\top}\theta`} display />}
    note="Everything is computed from the closed-form quadratic: the gradient, the Hessian eigenvalues (Jacobi), the exact minimiser θ* = −H⁻¹c and iterates. Steps stop when ‖∇f‖ < 10⁻¹² or after 200 iterations."
    controls={<>
      <Picker label="Problem" value={String(cfg)} onChange={v => setCfg(Number(v))} options={CONFIGS.map((c, i) => ({ id: String(i), name: c.name }))} />
      <Picker label="Method" value={method} onChange={setMethod} options={[{ id: 'gd', name: 'Gradient descent (constant η)' }, { id: 'momentum', name: 'Momentum (β)' }, { id: 'newton', name: 'Exact line search (Newton step)' }]} />
      <Range label="Learning rate η" v={eta} set={setEta} min={0.01} max={Math.round(2.6 / L * 100) / 100} step={0.01} />
      {method === 'momentum' && <Range label="Momentum β" v={mom} set={setMom} min={0} max={0.95} step={0.05} />}
      <Range label="Start x₀, first coordinate" v={x0[0]} set={v => setX0([v, x0[1]])} min={-6} max={6} step={0.5} />
      <Range label="Start x₀, second coordinate" v={x0[1]} set={v => setX0([x0[0], v])} min={-6} max={6} step={0.5} />
      <Range label="Run iterations (applied to selected method)" v={iters} set={setIters} min={0} max={60} step={1} />
      <div className="edu-lab-actions">
        <button type="button" onClick={() => setIters(i => Math.min(60, i + 1))}>Step +1</button>
        <button type="button" onClick={() => setIters(60)}>Run to 60</button>
        <button type="button" onClick={() => { setEta(Math.round(etaOpt * 100) / 100); setIters(0) }}>Use optimal η = 2/(L+μ)</button>
        <button type="button" onClick={() => { setIters(0); setEta(Math.round(Math.min(2.4 / L, eta * 1.6) * 100) / 100) }}>η × 1.6</button>
        <button type="button" onClick={() => { setIters(0); setEta(0.9); setMom(0.5); setX0([-4, 4]); setMethod('gd'); setCfg(0) }}>Reset</button>
      </div>
    </>}>
    <div className="edu-lab-grid2">
      <div>
        <figure className="edu-fig" style={{ margin: '0.6rem 0' }}>
          <svg viewBox={`0 0 ${W} ${Hh}`} role="img" aria-label="Contour plot of the quadratic with the gradient-descent trajectory" className="w-full h-auto edu-chart" style={{ background: 'var(--panel)' }}>
            {levels.map((seg, k) => <g key={k}>{seg.map((s, i) => <line key={i} x1={s.x1} y1={s.y1} x2={s.x2} y2={s.y2} stroke="var(--line)" strokeWidth="1.1" />)}</g>)}
            <line x1={0} x2={W} y1={sy(Math.max(ymin, Math.min(ymax, 0)))} y2={sy(Math.max(ymin, Math.min(ymax, 0)))} stroke="var(--muted)" strokeWidth="0.8" opacity="0.6" />
            <line x1={sx(Math.max(xmin, Math.min(xmax, 0)))} x2={sx(Math.max(xmin, Math.min(xmax, 0)))} y1={0} y2={Hh} stroke="var(--muted)" strokeWidth="0.8" opacity="0.6" />
            {pathLine(gdFull.slice(0, 40)).length > 1 && <polyline fill="none" stroke={LAB_COL[1]} strokeWidth="1.8" strokeDasharray="6 5" points={pathLine(gdFull.slice(0, 40)).map(p => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')} />}
            {pathLine(userRun).length > 1 && <polyline fill="none" stroke={LAB_COL[0]} strokeWidth="2.2" points={pathLine(userRun).map(p => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')} />}
            {pathLine(userRun).map((p, i) => <circle key={i} cx={p.x} cy={p.y} r={i === 0 ? 4.5 : 2.6} fill={i === 0 ? '#F5F3EC' : LAB_COL[0]} />)}
            <circle cx={sx(star[0])} cy={sy(star[1])} r="5" fill="none" stroke={LAB_COL[3]} strokeWidth="2.2" />
            <text x={sx(star[0]) + 8} y={sy(star[1]) - 6} fontSize="11" fill={LAB_COL[3]}>{`θ* (${num(star[0], 2)}, ${num(star[1], 2)})`}</text>
          </svg>
          <figcaption className="edu-caption" style={{ textAlign: 'left' }}>{CONFIGS[cfg].notes}</figcaption>
        </figure>
      </div>
      <div>
        <StatGrid items={[
          ['Hessian eigenvalues (L, μ)', `(${num(L, 3)}, ${num(mu, 3)})`],
          ['Condition number κ = L/μ', Number.isFinite(kappa) ? num(kappa, 3) : '—'],
          ['Optimal constant step 2/(L+μ)', num(etaOpt, 3)],
          ['Stability limit 2/L', num(etaMax, 3)],
          ['Your η / (2/L)', num(ratio, 3) + (ratio > 0.95 ? ' (near divergence)' : '')],
          ['Predicted rate (κ−1)/(κ+1)', Number.isFinite(optKappa) ? num(optKappa, 3) : '—'],
          ['f(x₀), ‖∇f(x₀)‖', `${num(f(q, x0[0], x0[1]), 3)}, ${num(Math.hypot(...gradAt), 3)}`],
          ['Last iterate f, ‖∇f‖', `${num(last.f, 4)}, ${num(last.gn, 4)}`],
          ['Iterates traced', String(userRun.length - 1)],
          ['Exact minimum f(θ*)', num(f(q, star[0], star[1]), 5)],
        ]} />
        <p className="edu-caption" style={{ textAlign: 'left' }}>Steepest descent on an ill-conditioned valley zig-zags: the optimal constant step gives contraction (κ−1)/(κ+1) per iteration, so the error factor is about √κ. The line-search/Newton variant neutralises the curvature and reaches θ* in a single step for a quadratic. Set η above 2/L and watch f grow — divergence.</p>
      </div>
    </div>
    <Scatter aria="Value of the objective along your trajectory on a logarithmic scale" series={[{ name: 'log10(f(θ_k) − f(θ*))', color: LAB_COL[0], pts: conv, kind: 'line' }]}
      xMin={0} xLabel="iteration k" yLabel="log10 gap to the minimum" width={520} height={200} yMin={-16} />
    <p className="edu-caption" style={{ textAlign: 'left' }}>A straight line on this log plot is linear convergence; a staircase-shaped slope reveals that different eigendirections are being reduced at different rates. With the optimal step the slope equals log10((κ−1)/(κ+1)). {Number.isFinite(userKappa) ? `Here (κ−1)/(κ+1) ≈ ${num(optKappa, 3)} and √κ ≈ ${num(userKappa, 2)}.` : ''}</p>
  </LabShell>
}

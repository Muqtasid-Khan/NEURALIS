import { useMemo, useState, type PointerEvent } from 'react'
import { Tex } from '../edu/Rich'
import { LabShell, Range, Scatter, StatGrid, num } from './parts'
import { jacobiEigen, powerIteration, reconstructBySpectrum, matVec, transpose, matMul, type Mat, type Vec } from '../../ml/foundations'

const LIN = ['#13B8A6', '#E8B45B', '#7aa7ff', '#e07a8f', '#91A4B5']

interface Preset { name: string; a: number; b: number; c: number }
const PRESETS: Preset[] = [
  { name: 'Stretch (2,1;1,2)', a: 2, b: 1, c: 2 },
  { name: 'Diagonal (3,0;0,1)', a: 3, b: 0, c: 1 },
  { name: 'Rotation (0,-1;1,0)', a: 0, b: -1, c: 0 },
  { name: 'Shear-like (1,2;2,1)', a: 1, b: 2, c: 1 },
  { name: 'Indefinite (1,2;2,0)', a: 1, b: 2, c: 0 },
]

const fmt = (x: number, d = 4) => (Number.isFinite(x) ? (Math.abs(x) < 1e-12 ? '0' : x.toFixed(d)) : String(x))

/** Plot in SVG with a fixed viewBox; data coordinates (x in [-R, R]) map to the viewport. */
function EigenCanvas({ a, b, c, probe, theta, onAngle }: { a: number; b: number; c: number; probe: [number, number][]; theta: number; onAngle: (t: number) => void }) {
  const W = 420, H = 420, C = W / 2
  const e = jacobiEigen([[a, b], [b, c]])
  const A = [[a, b], [b, c]]
  // choose a scale so the image ellipse fits: max |A u| over the unit circle = spectral radius of A in absolute value
  const rho = Math.max(Math.abs(e.values[0]), Math.abs(e.values[1]), 1e-9)
  const R = Math.min(Math.max(1.35 * rho, 1.3), 14)
  const sx = (x: number) => C + (x / R) * (C - 24)
  const sy = (y: number) => C - (y / R) * (C - 24)
  const circle: [number, number][] = Array.from({ length: 121 }, (_, i) => { const t = i / 120 * 2 * Math.PI; return [Math.cos(t), Math.sin(t)] })
  const ellipse: [number, number][] = circle.map(([x, y]) => { const [ax, ay] = matVec(A, [x, y]); return [ax, ay] })
  const path = (pts: [number, number][]) => pts.map(([x, y], i) => (i ? 'L' : 'M') + sx(x).toFixed(2) + ' ' + sy(y).toFixed(2)).join(' ')
  const px = Math.cos(theta), py = Math.sin(theta)
  const q = matVec(A, [px, py])
  const shown = probe
  const onPointer = (e: PointerEvent<SVGSVGElement>) => {
    const svg = e.currentTarget, rect = svg.getBoundingClientRect()
    const x = ((e.clientX - rect.left) / rect.width) * W, y = ((e.clientY - rect.top) / rect.height) * H
    onAngle(Math.atan2(-(y - C) / (C - 24) * R, (x - C) / (C - 24) * R))
  }
  return <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Unit circle, its image under A, eigenvectors and a probe vector" className="w-full h-auto rounded touch-none" style={{ background: 'var(--panel)', cursor: 'crosshair' }}
    onPointerDown={onPointer} onPointerMove={e => { if (e.buttons) onPointer(e) }}>
    {[-1, 0, 1].map(k => <g key={k}><line x1={sx(-R)} x2={sx(R)} y1={sy(k * R / 2)} y2={sy(k * R / 2)} stroke="var(--line)" strokeWidth="1" /><line x1={sx(k * R / 2)} x2={sx(k * R / 2)} y1={sy(-R)} y2={sy(R)} stroke="var(--line)" strokeWidth="1" /></g>)}
    <path d={path(circle)} fill="none" stroke="#91A4B5" strokeDasharray="5 5" strokeWidth="1.5" />
    <path d={path(ellipse)} fill="none" stroke={LIN[0]} strokeWidth="2.6" />
    {e.vectors.map((v, i) => {
      const len = Math.abs(e.values[i]) * 0.9 * (e.values[i] >= 0 ? 1 : -1)
      const tip = [v[0] * len + v[1] * 0.35, v[1] * len - v[0] * 0.35]
      return <g key={i}>
        <line x1={sx(0)} y1={sy(0)} x2={sx(tip[0])} y2={sy(tip[1])} stroke={LIN[i + 1]} strokeWidth="2.2" />
        <circle cx={sx(tip[0])} cy={sy(tip[1])} r="4" fill={LIN[i + 1]} />
        <text x={sx(tip[0]) + (v[0] >= 0 ? 6 : -34)} y={sy(tip[1]) - 6} fontSize="12" fill={LIN[i + 1]}>v{i + 1}: λ={fmt(e.values[i], 3)}</text>
      </g>
    })}
    <line x1={sx(px)} y1={sy(py)} x2={sx(0)} y2={sy(0)} stroke="#F5F3EC" strokeWidth="1.6" opacity="0.8" />
    <circle cx={sx(px)} cy={sy(py)} r="5" fill="#F5F3EC" />
    <line x1={sx(q[0])} y1={sy(Math.max(-R, Math.min(R, q[1])))} x2={sx(0)} y2={sy(0)} stroke={LIN[2]} strokeWidth="2" />
    <circle cx={sx(q[0])} cy={sy(q[1])} r="6" fill={LIN[2]} stroke="#F5F3EC" />
    <text x={sx(q[0]) + 8} y={sy(q[1]) - 8} fontSize="12" fill={LIN[2]}>Ax</text>
    {shown.map(([x, y], i) => <circle key={'p' + i} cx={sx(x)} cy={sy(y)} r="3" fill={LIN[3]} opacity="0.85" />)}
  </svg>
}

function PowerTrace({ A, start }: { A: Mat; start: Vec }) {
  const res = powerIteration(A, { start, maxIter: 60, tol: 1e-12 })
  const conv = res.convergence.slice(0, 40)
  const pts = conv.map((v, i) => ({ x: i, y: Math.log10(Math.max(v, 1e-16)) }))
  return <div>
    <Scatter series={[{ name: 'log10 ‖Ax − λx‖₂', color: LIN[0], pts, kind: 'line' }]} xMin={0} xLabel="iteration k" yLabel="log10 residual" width={520} height={190} aria="Power iteration residual on a logarithmic scale" />
    <p className="edu-caption" style={{ textAlign: 'left' }}>Residual after {res.iterations} iterations: {res.residual.toExponential(3)}; Rayleigh quotient {num(res.lambda, 6)}. When the two eigenvalues have equal modulus the iterates do not settle on one eigenvector and the residual stalls.</p>
  </div>
}

export default function EigenLab() {
  const [a, setA] = useState(2), [b, setB] = useState(1), [c, setC] = useState(2)
  const [theta, setTheta] = useState(0.6)
  const [step, setStep] = useState(0)
  const A: Mat = [[a, b], [b, c]]
  const e = jacobiEigen(A)
  const recon = reconstructBySpectrum(e)
  const reconErr = Math.max(...recon.flatMap((row, i) => row.map((v, j) => Math.abs(v - A[i][j]))))
  const orthoErr = Math.max(...matMul(transpose(e.vectors), e.vectors).flatMap((row, i) => row.map((v, j) => Math.abs(v - (i === j ? 1 : 0)))))
  const tr = a + c, det = a * c - b * b
  const disc = ((a - c) / 2) ** 2 + b * b
  const l1 = (a + c) / 2 + Math.sqrt(disc), l2 = (a + c) / 2 - Math.sqrt(disc)
  const probe = useMemo(() => { let x: Vec = [1, 0.3]; const out: [number, number][] = []; for (let k = 0; k <= 30; k++) { out.push([x[0], x[1]]); const y = matVec(A, x); const n = Math.hypot(y[0], y[1]); if (n === 0) break; x = [y[0] / n, y[1] / n] } return out }, [a, b, c])
  const applyPreset = (p: Preset) => { setA(p.a); setB(p.b); setC(p.c); setStep(0) }
  const power = useMemo(() => { let x: Vec = [1, 0.3]; for (let k = 0; k < step; k++) { const y = matVec(A, x); const n = Math.hypot(y[0], y[1]); if (n < 1e-12) break; x = [y[0] / n, y[1] / n] } return x }, [a, b, c, step])
  const P = matVec(A, power)
  const rq = power[0] * P[0] + power[1] * P[1]
  return <LabShell
    title="Eigenvalues and eigenvectors laboratory"
    lead="Symmetric 2×2 matrix A = [[a, b], [b, c]]: diagonalisation, ellipse geometry and power iteration are all recomputed live from the sliders."
    math={<Tex tex={String.raw`A=Q\Lambda Q^{\top},\qquad Ax=\sum_i\lambda_i q_i(q_i^{\top}x)`} display />}
    note="All numbers are computed in the browser from the slider values: eigenvalues from the closed-form quadratic, eigenvectors by the Jacobi solver, and the reconstruction and orthogonality errors by explicit matrix products."
    controls={<>
      <div className="edu-lab-presets">
        {PRESETS.map(p => <button key={p.name} type="button" aria-pressed={a === p.a && b === p.b && c === p.c} onClick={() => applyPreset(p)}>{p.name}</button>)}
      </div>
      <Range label="a (top-left entry)" v={a} set={v => { setA(v); setStep(0) }} min={-3} max={3} step={0.1} />
      <Range label="b (off-diagonal entry)" v={b} set={v => { setB(v); setStep(0) }} min={-3} max={3} step={0.1} />
      <Range label="c (bottom-right entry)" v={c} set={v => { setC(v); setStep(0) }} min={-3} max={3} step={0.1} />
      <Range label="Probe angle θ (rad)" v={theta} set={setTheta} min={0} max={6.283} step={0.01} />
      <div className="edu-lab-actions">
        <button type="button" onClick={() => setStep(s => s + 1)}>Power step +1</button>
        <button type="button" onClick={() => setStep(0)}>Reset</button>
        <span className="font-mono text-xs self-center" style={{ color: 'var(--muted)' }}>k = {step}</span>
      </div>
      <p className="text-xs mt-2" style={{ color: 'var(--muted)' }}>Matrix: [[{fmt(a, 2)}, {fmt(b, 2)}], [{fmt(b, 2)}, {fmt(c, 2)}]]. Trace = {fmt(tr, 2)}, determinant = {fmt(det, 3)}.</p>
    </>}>
    <div className="edu-lab-grid2">
      <div>
        <EigenCanvas a={a} b={b} c={c} probe={probe} theta={theta} onAngle={setTheta} />
        <p className="edu-caption" style={{ textAlign: 'left' }}>Grey dashed: unit circle. Teal: image ellipse (the set of Ax with ‖x‖ = 1) — the eigenvalues are its semi-axis lengths. Yellow/blue arrows: eigenvectors scaled by λ. White dot: x = (cos θ, sin θ) — drag on the plot to move it; blue dot: Ax. Pink dots: power iteration iterates.</p>
      </div>
      <div>
        <StatGrid items={[
          ['λ₁ (larger)', fmt(l1, 5)],
          ['λ₂ (smaller)', fmt(l2, 5)],
          ['Discriminant (Δ/4)', fmt(disc, 4)],
          ['Positive definite?', l2 > 0 ? 'Yes (λ₂ > 0)' : 'No'],
          ['Power x(k) after step', `(${fmt(power[0], 4)}, ${fmt(power[1], 4)})`],
          ['Rayleigh quotient', fmt(rq, 5)],
          ['‖QᵀQ − I‖∞', orthoErr.toExponential(2)],
          ['‖A − QΛQᵀ‖∞', reconErr.toExponential(2)],
        ]} />
      </div>
    </div>
    <PowerTrace A={A} start={[1, 0.3]} />
  </LabShell>
}

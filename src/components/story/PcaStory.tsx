import { useEffect, useMemo, useState } from 'react'
import { Tex } from '../edu/Rich'
import { useReducedMotion } from '../../state/prefs'
import { cloud, pca3, type V } from '../../ml/pca3'
import { partialRotation } from '../../ml/pcaStory'

const r = String.raw
const S = [
  { title: 'A cloud in three dimensions', tex: r`x_i\in\mathbb R^3,\quad i=1,\dots,80`, say: 'Each dot is one observation with three measured features (synthetic data). The features rise and fall together.' },
  { title: 'The mean', tex: r`\bar x=\tfrac1n\sum_i x_i`, say: 'The gold ring marks the average observation, the balance point of the cloud.' },
  { title: 'Centring', tex: r`z_i=x_i-\bar x`, say: 'Every point moves by the same vector, so the mean lands on the origin. Distances between points do not change.' },
  { title: 'Variance in a direction', tex: r`\operatorname{Var}(v^{\top}z)=v^{\top}\Sigma v,\quad \Sigma=\tfrac1{n-1}\sum_i z_iz_i^{\top}`, say: 'A direction v turns and each point drops onto it. The wider the shadows spread, the larger the variance. The covariance matrix Σ answers this for every direction.' },
  { title: 'Eigenvectors and eigenvalues', tex: r`\Sigma v_j=\lambda_j v_j,\quad \lambda_1\ge\lambda_2\ge\lambda_3`, say: 'The gold, green and red axes are PC1, PC2 and PC3. Their drawn lengths are the standard deviations √λ. PC1 has the largest variance; PC2 has the largest among directions perpendicular to it.' },
  { title: 'Change of coordinates', tex: r`s_i=V^{\top}z_i`, say: 'One rigid rotation lines the principal axes up with the drawing axes. No distance changes: only the description of each point does.' },
  { title: 'Projection to the plane', tex: r`\hat z_i=V_2V_2^{\top}z_i,\quad \tfrac1{n-1}\sum_i\lVert z_i-\hat z_i\rVert^2=\lambda_3`, say: 'The third coordinate collapses to zero. What disappears is exactly the variance along PC3, and the view turns to face the plane.' },
]
const btn = 'px-3 py-2 rounded border disabled:opacity-40'
const COL = ['#E8B45B', '#7ed6a0', '#e07a8f']

export default function PcaStory() {
  const reduced = useReducedMotion()
  const [i, setI] = useState(0), [t, setT] = useState(0), [play, setPlay] = useState(false), [rho, setRho] = useState(0.7), [turn, setTurn] = useState(0.6)
  const X = useMemo(() => cloud(80, rho, 0.3), [rho]), p = useMemo(() => pca3(X), [X])
  const go = (n: number) => { setI(n); setT(0); setPlay(false) }
  useEffect(() => {
    if (reduced) { setT(1); setPlay(false); return }
    if (!play) return
    const id = window.setTimeout(() => {
      if (t < 1) setT(Math.min(1, t + 0.01))
      else if (i < S.length - 1) { setI(i + 1); setT(0) }
      else setPlay(false)
    }, t < 1 ? 30 : 2500)
    return () => clearTimeout(id)
  }, [t, i, play, reduced])
  const e = t * t * (3 - 2 * t)
  const rot = partialRotation(p.vectors, i === 5 ? e : i === 6 ? 1 : 0)
  const shift = i < 2 ? 1 : i === 2 ? 1 - e : 0
  const place = (z: V) => { const q = rot(z); return i === 6 ? [q[0], q[1], q[2] * (1 - e)] as V : q }
  const yaw = i === 6 ? turn * (1 - e) : turn, pitch = 0.4 + (i === 6 ? (Math.PI / 2 - 0.4) * e : 0)
  const P = ([a, b, c]: V) => {
    const x = a * Math.cos(yaw) - b * Math.sin(yaw), d = a * Math.sin(yaw) + b * Math.cos(yaw)
    return [300 + x * 24, 210 - (d * Math.sin(pitch) + c * Math.cos(pitch)) * 24]
  }
  const off = (z: V) => z.map((v, j) => v + shift * p.mean[j])
  const line = (a: V, b: V, color: string, w = 1, key?: number) => { const u = P(a), v = P(b); return <line key={key} x1={u[0]} y1={u[1]} x2={v[0]} y2={v[1]} stroke={color} strokeWidth={w} /> }
  const ang = e * Math.PI, v: V = [Math.cos(ang), Math.sin(ang), 0.3].map(x => x / Math.sqrt(1.09))
  const along = (z: V) => z[0] * v[0] + z[1] * v[1] + z[2] * v[2]
  const variance = p.centred.reduce((s, z) => s + along(z) ** 2, 0) / (p.centred.length - 1)
  const m = P(off([0, 0, 0]))
  return <section aria-label="PCA, animated lesson" className="mb-6">
    <h3 className="text-lg font-semibold">{i + 1}. {S[i].title}</h3>
    <svg viewBox="0 0 600 420" className="w-full rounded border" style={{ borderColor: 'var(--line)', background: 'var(--panel)' }} role="img" aria-label={S[i].say}>
      {[[9, 0, 0], [0, 9, 0], [0, 0, 7]].map((a, j) => line(a.map(x => -x), a, '#91A4B555', 1, j))}
      {p.centred.map((z, k) => {
        const at = place(off(z)), [x, y] = P(at)
        return <g key={k}>
          {i === 3 && <>{line(at, v.map(c => c * along(z)), '#91A4B544')}<circle cx={P(v.map(c => c * along(z)))[0]} cy={P(v.map(c => c * along(z)))[1]} r={2.5} fill="#E8B45B" /></>}
          <circle cx={x} cy={y} r={3.5} fill="#13B8A6" fillOpacity={0.85} />
        </g>
      })}
      {i === 3 && line(v.map(c => -8 * c), v.map(c => 8 * c), '#E8B45B', 2.5)}
      {i >= 4 && p.vectors.map((u, j) => {
        const len = Math.sqrt(p.values[j]) * (i === 4 ? e : 1), end = place(u.map(c => c * len)), [x, y] = P(end)
        return <g key={j}>{line([0, 0, 0], end, COL[j], 4)}<text x={x + 6} y={y} fill={COL[j]} fontSize={15}>PC{j + 1}</text></g>
      })}
      {i >= 1 && <circle cx={m[0]} cy={m[1]} r={8} fill="none" stroke="#E8B45B" strokeWidth={2.5} />}
    </svg>
    <div className="overflow-x-auto my-2"><Tex tex={S[i].tex} display /></div>
    <p aria-live="polite">{S[i].say}</p>
    {i === 3 && <p className="text-sm mt-1">Variance along v = {variance.toFixed(2)} (largest possible: λ₁ = {p.values[0].toFixed(2)})</p>}
    {i >= 4 && <p className="text-sm mt-1">λ = {p.values.map(x => x.toFixed(2)).join(', ')} · explained: {p.ratio.map(x => (100 * x).toFixed(1) + '%').join(', ')} · first two keep {(100 * p.cumulative[1]).toFixed(1)}%</p>}
    <div className="flex flex-wrap gap-4 my-2">
      <label>Correlation ρ <input type="range" min={0} max={0.95} step={0.05} value={rho} onChange={ev => setRho(+ev.target.value)} /></label>
      <label>Turn view <input type="range" min={-3.14} max={3.14} step={0.05} value={turn} onChange={ev => setTurn(+ev.target.value)} /></label>
    </div>
    <div className="flex flex-wrap gap-2">
      <button className={btn} disabled={i === 0} onClick={() => go(i - 1)}>Previous</button>
      <button className={btn} onClick={() => { if (!play && i === S.length - 1 && t >= 1) { setI(0); setT(0) } setPlay(!play) }}>{play ? 'Pause' : 'Play lesson'}</button>
      <button className={btn} disabled={i === S.length - 1} onClick={() => go(i + 1)}>Next</button>
      <button className={btn} onClick={() => { setT(0); setPlay(false) }}>Replay scene</button>
    </div>
  </section>
}

import { useEffect, useMemo, useRef, useState, type PointerEvent } from 'react'
import { Lab, Slider, Stat } from '../ui'
import { formatNumber } from '../../lib/format'
import { useReducedMotion } from '../../state/prefs'
import { cloud, combine, pca3, reconstruct, type V } from '../../ml/pca3'

const f = (v: number) => formatNumber(Math.abs(v) < 1e-9 ? 0 : v, 3)
const pc = (v: number) => `${(100 * v).toFixed(1)}%`
const COL = ['#E8B45B', '#e07a8f', '#a78bfa'], TEAL = '#2dd4bf'
const btn = 'px-3 py-2 rounded border disabled:opacity-40', line = { borderColor: 'var(--line)' }
const STEPS = ['Original data', 'Centre', 'Find the axes', 'Project', 'Reconstruct']

export default function PcaLab3D() {
  const [n, setN] = useState(100), [rho, setRho] = useState(0.7), [noise, setNoise] = useState(0.3)
  const [k, setK] = useState(2), [step, setStep] = useState(0), [s, setS] = useState(0)
  const [yaw, setYaw] = useState(35), [pitch, setPitch] = useState(20), [zoom, setZoom] = useState(1)
  const X = useMemo(() => cloud(n, rho, noise), [n, rho, noise])
  const p = useMemo(() => pca3(X), [X]), rec = useMemo(() => reconstruct(p, k), [p, k])
  const target = step >= 3 ? 3 - k : 0
  const cur = useRef(0), reduced = useReducedMotion()
  useEffect(() => {
    const from = cur.current
    if (from === target) return
    if (reduced) { cur.current = target; setS(target); return }
    let id = 0, t0 = 0
    const tick = (t: number) => {
      t0 ||= t
      const u = Math.min(1, (t - t0) / (900 * Math.abs(target - from)))
      cur.current = from + (target - from) * u; setS(cur.current)
      if (u < 1) id = requestAnimationFrame(tick)
    }
    id = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(id)
  }, [target, reduced])
  const pointers = useRef(new Map<number, { x: number; y: number }>())
  const move = (e: PointerEvent) => {
    const old = pointers.current.get(e.pointerId)
    if (!old) return
    const other = [...pointers.current].find(([id]) => id !== e.pointerId)?.[1]
    if (other) {
      const ratio = Math.hypot(e.clientX - other.x, e.clientY - other.y) / (Math.hypot(old.x - other.x, old.y - other.y) || 1)
      setZoom(z => Math.min(3, Math.max(0.5, z * ratio)))
    } else {
      setYaw(a => ((a + (e.clientX - old.x) * 0.6 + 540) % 360) - 180)
      setPitch(a => Math.min(80, Math.max(-80, a + (e.clientY - old.y) * 0.4)))
    }
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
  }
  const drop = (e: PointerEvent) => { pointers.current.delete(e.pointerId) }
  const raw = step === 0
  const reach = Math.max(...(raw ? X : p.centred).flat().map(Math.abs), 1)
  const at = (q: V) => {
    const a = yaw * Math.PI / 180, b = pitch * Math.PI / 180, m = 125 * zoom / reach
    const x = q[0] * Math.cos(a) - q[2] * Math.sin(a), z = q[0] * Math.sin(a) + q[2] * Math.cos(a)
    return [150 + m * x, 150 - m * (q[1] * Math.cos(b) - z * Math.sin(b))]
  }
  const seg = (a: V, b: V, stroke: string, key: string, w = 1.5, label = '') => {
    const [x1, y1] = at(a), [x2, y2] = at(b)
    return <g key={key}><line x1={x1} y1={y1} x2={x2} y2={y2} stroke={stroke} strokeWidth={w} />{label && <text x={x2 + 3} y={y2} fontSize="10" fill={stroke}>{label}</text>}</g>
  }
  const moved = p.scores.map(sc => combine(p.vectors, sc, [1, 1 - Math.max(0, s - 1), 1 - Math.min(1, s)]))
  const sMax = Math.max(...p.scores.flatMap(q => [Math.abs(q[0]), Math.abs(q[1])]), 1)
  const [a0, a1, a2] = p.scores[0]
  const text = [
    `Each dot is one synthetic sample with features x, y, z. The cloud sits away from the origin, at its mean (${p.mean.map(f).join(', ')}).`,
    `Subtract the mean from every sample. Sample 1 becomes (${p.centred[0].map(f).join(', ')}). The shape is unchanged.`,
    'The eigenvectors of the covariance matrix are the arrows. PC1 points along the largest variance; its length here is 2√λ.',
    k === 3 ? 'With all three components nothing is removed: PCA only rotates the coordinates.' : `Each sample drops onto the ${k === 2 ? 'PC1–PC2 plane' : 'PC1 line'}. Sample 1 has scores (${[a0, a1, a2].slice(0, k).map(f).join(', ')}).`,
    `Rebuild with mean + Σ score × eigenvector. Sample 1: (${X[0].map(f).join(', ')}) becomes (${rec.hat[0].map(f).join(', ')}). Lines show what was lost.`,
  ][step]
  const preset = (r: number, e: number) => { setRho(r); setNoise(e) }
  return <Lab title="Principal component analysis" intro="Follow 3D data as PCA centres it, finds new axes, and reduces it to a plane or a line."
    math={<><div>Σ = XcᵀXc / (n − 1)</div><div>Σvⱼ = λⱼvⱼ,  zⱼ = Xc vⱼ</div><div>x̂ = x̄ + Σⱼ≤k zⱼvⱼ</div><div>ratioⱼ = λⱼ / (λ₁ + λ₂ + λ₃)</div></>}
    note="Synthetic, seeded data with three features in the same units. With different units, standardise features before PCA."
    controls={<><Slider label="Dataset size" v={n} set={setN} min={20} max={200} step={10} /><Slider label="Shared correlation" v={rho} set={setRho} min={0} max={0.95} step={0.05} /><Slider label="Noise" v={noise} set={setNoise} min={0} max={3} step={0.1} /><Slider label="Retained components" v={k} set={setK} min={1} max={3} />
      <Slider label="Rotate (degrees)" v={Math.round(yaw)} set={setYaw} min={-180} max={180} /><Slider label="Tilt (degrees)" v={Math.round(pitch)} set={setPitch} min={-80} max={80} /><Slider label="Zoom" v={Math.round(zoom * 10) / 10} set={setZoom} min={0.5} max={3} step={0.1} /></>}>
    <div className="flex flex-wrap gap-2 text-sm">{STEPS.map((name, i) => <button key={name} className={btn} style={{ borderColor: step === i ? TEAL : 'var(--line)' }} aria-pressed={step === i} onClick={() => setStep(i)}>{i + 1}. {name}</button>)}</div>
    <p className="text-sm my-3" aria-live="polite">{text}</p>
    <svg viewBox="0 0 300 300" className="w-full h-auto rounded-xl border cursor-grab" style={{ touchAction: 'pan-y' }} role="img" aria-label={`3D scatterplot. ${text}`}
      onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY }) }} onPointerMove={move} onPointerUp={drop} onPointerCancel={drop}>
      {['x', 'y', 'z'].map((name, j) => seg([0, 0, 0], [0, 1, 2].map(d => d === j ? reach : 0), 'var(--muted)', name, 0.6, name))}
      {step >= 3 && p.centred.map((q, i) => { const [x, y] = at(q); return <circle key={i} cx={x} cy={y} r="1.8" fill="var(--muted)" opacity="0.4" /> })}
      {step >= 3 && p.centred.map((q, i) => seg(q, moved[i], 'var(--muted)', `r${i}`, step === 4 ? 0.8 : 0.3))}
      {(raw ? X : step >= 3 ? moved : p.centred).map((q, i) => { const [x, y] = at(q); return <circle key={i} cx={x} cy={y} r={i ? 2.4 : 5} fill={TEAL} /> })}
      {step >= 2 && p.vectors.map((u, j) => seg([0, 0, 0], u.map(x => x * 2 * Math.sqrt(p.values[j])), COL[j], `pc${j}`, 2.5, `PC${j + 1}`))}
    </svg>
    <p className="text-sm mt-1">Drag sideways to rotate and pinch to zoom, or use the sliders. The large dot is sample 1.</p>
    {step >= 3 && k < 3 && <figure className="mt-4 text-sm"><figcaption>Reduced data in {k}D: PC1 across{k === 2 ? ', PC2 up' : ''}</figcaption>
      <svg viewBox="0 0 300 160" className="w-full h-auto rounded-xl border" role="img" aria-label={`Scores in ${k} dimensions`}>
        {p.scores.map((q, i) => <circle key={i} cx={150 + 140 * q[0] / sMax} cy={80 - (k === 2 ? 70 * q[1] / sMax : 0)} r={i ? 2 : 4.5} fill={TEAL} />)}
      </svg></figure>}
    <div className="grid grid-cols-2 gap-3 mt-4"><Stat k={`Variance kept (${k})`} v={pc(p.cumulative[k - 1])} /><Stat k="Reconstruction MSE" v={f(rec.mse)} /></div>
    <p className="text-sm mt-2">MSE per sample = (n − 1)/n × discarded eigenvalues = {(n - 1)}/{n} × {f(p.values.slice(k).reduce((t, x) => t + x, 0))}.</p>
    <div className="overflow-x-auto text-sm mt-4">
      <h3 className="font-semibold">Covariance matrix</h3>
      <table className="w-full"><tbody>{p.cov.map((r, i) => <tr key={i}><th className="text-left">{'xyz'[i]}</th>{r.map((v, j) => <td key={j}>{f(v)}</td>)}</tr>)}</tbody></table>
      <h3 className="font-semibold mt-3">Eigenpairs</h3>
      <table className="w-full"><thead><tr className="text-left"><th>PC</th><th>λ</th><th>Eigenvector</th><th>Ratio</th><th>Total</th></tr></thead>
        <tbody>{p.values.map((l, j) => <tr key={j}><td style={{ color: COL[j] }}>PC{j + 1}</td><td>{f(l)}</td><td>({p.vectors[j].map(f).join(', ')})</td><td>{pc(p.ratio[j])}</td><td>{pc(p.cumulative[j])}</td></tr>)}</tbody></table>
    </div>
    <h3 className="mt-5 font-semibold">What if?</h3>
    <div className="flex flex-wrap gap-2 text-sm my-2"><button className={btn} style={line} onClick={() => preset(0.95, 0.1)}>Features move together</button><button className={btn} style={line} onClick={() => preset(0, 0)}>No shared factor</button><button className={btn} style={line} onClick={() => preset(0.7, 3)}>Very noisy sensors</button></div>
    <p className="text-sm">Watch PC1’s share. It rises when one factor drives all features. Without a shared factor, PC1 mostly picks the feature with the widest spread. Heavy independent noise spreads variance across components.</p>
    <h3 className="mt-4 font-semibold">Where this is used</h3>
    <p className="text-sm">In finance, PC1 of related stock returns often behaves like a market-wide factor. With sensors, correlated readings can be compressed into fewer numbers. PCA keeps variance, which is not always the information a prediction task needs.</p>
  </Lab>
}

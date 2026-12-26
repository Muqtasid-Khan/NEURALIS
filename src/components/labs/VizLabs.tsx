import { useEffect, useMemo, useState } from 'react'
import { LabShell, Range, Picker, StatGrid, LAB_COL, num } from './parts'
import { sample, boxStats, histogram, project3d, descentFrames, kmeansFrames, player, forward, type Player, type Activation } from '../../ml/viz'
const opts = <T extends string>(...ids: T[]) => ids.map(id => ({ id, name: id }))
const Svg = ({ label, h = 200, children }: { label: string; h?: number; children: React.ReactNode }) => <svg viewBox={`0 0 320 ${h}`} style={{ width: '100%', height: 'auto', display: 'block', marginBottom: 12 }} role="img" aria-label={label}>{children}</svg>
const fit = (v: number[], a: number, b: number) => { const lo = Math.min(...v), d = Math.max(...v) - lo || 1; return (x: number) => a + (b - a) * (x - lo) / d }
export function Viz2dLab() {
  const [kind, setKind] = useState<'normal' | 'skewed'>('normal'), [n, setN] = useState(100), [bins, setBins] = useState(12), [seed, setSeed] = useState(1), [extra, setExtra] = useState(0)
  const v = useMemo(() => [...sample(kind, n, seed), ...(extra ? [extra] : [])], [kind, n, seed, extra])
  const s = boxStats(v), c = histogram(v, bins), top = Math.max(...c), X = fit(v, 10, 310)
  return <LabShell title="2D plots" lead="One dataset shown as a scatter, histogram and box plot." controls={<><Picker label="Distribution" value={kind} options={opts('normal', 'skewed')} onChange={setKind} /><Range label="Points" v={n} set={setN} min={20} max={300} step={10} /><Range label="Histogram bins" v={bins} set={setBins} min={3} max={30} step={1} /><Range label="Seed" v={seed} set={setSeed} min={1} max={20} step={1} /><Range label="Add one extreme value (0 = none)" v={extra} set={setExtra} min={0} max={30} step={1} /></>} note="Synthetic data.">
    <Svg label="Scatter of value against observation order" h={90}>{v.map((x, i) => <circle key={i} cx={X(x)} cy={8 + 74 * i / v.length} r="2" fill={LAB_COL[0]} />)}</Svg>
    <Svg label="Histogram" h={100}>{c.map((k, i) => <rect key={i} x={10 + i * 300 / bins} y={100 - 96 * k / top} width={300 / bins - 1} height={96 * k / top} fill={LAB_COL[2]} />)}</Svg>
    <Svg label="Box plot with outliers" h={40}><rect x={X(s.q1)} y="8" width={X(s.q3) - X(s.q1)} height="24" fill="none" stroke={LAB_COL[1]} strokeWidth="2" /><line x1={X(s.median)} x2={X(s.median)} y1="8" y2="32" stroke={LAB_COL[1]} strokeWidth="3" />{s.outliers.map((x, i) => <circle key={i} cx={X(x)} cy="20" r="3" fill={LAB_COL[3]} />)}</Svg>
    <StatGrid items={[['mean', num(s.mean, 3)], ['median', num(s.median, 3)], ['Q1', num(s.q1, 3)], ['Q3', num(s.q3, 3)], ['outliers', String(s.outliers.length)]]} />
  </LabShell>
}
export function Viz3dLab() {
  const [shape, setShape] = useState<'points' | 'bowl' | 'saddle'>('saddle'), [yaw, setYaw] = useState(35), [pitch, setPitch] = useState(25), [camera, setCamera] = useState(8), [a, setA] = useState(0.5)
  const pts = useMemo(() => shape === 'points' ? Array.from({ length: 150 }, (_, i) => { const s = sample('normal', 450, 3); return [s[3 * i], s[3 * i + 1] * a, s[3 * i + 2]] }) : Array.from({ length: 225 }, (_, i) => { const x = -2 + (i % 15) * 2 / 7, z = -2 + Math.floor(i / 15) * 2 / 7; return [x, a * (shape === 'bowl' ? x * x + z * z : x * x - z * z) / 2, z] }), [shape, a])
  const P = (p: number[]) => { const q = project3d(p, yaw, pitch, camera); return { x: 160 + 38 * q.x, y: 130 - 38 * q.y, depth: q.depth } }
  const o = P([0, 0, 0])
  return <LabShell title="3D rotation and surfaces" lead="Rotate a point cloud or surface; it is projected to 2D." math={<span>screen scale = d / (d − depth)</span>} controls={<><Picker label="Object" value={shape} options={opts('points', 'bowl', 'saddle')} onChange={setShape} /><Range label="Rotate (yaw °)" v={yaw} set={setYaw} min={-180} max={180} step={5} /><Range label="Tilt (pitch °)" v={pitch} set={setPitch} min={-90} max={90} step={5} /><Range label="Camera distance" v={camera} set={setCamera} min={6} max={20} step={1} /><Range label="Height factor" v={a} set={setA} min={0.1} max={1} step={0.1} /></>}>
    <Svg label="Projected 3D view with x, y and z axes" h={260}>{(['x', 'y', 'z'] as const).map((n, i) => { const e = P([0, 1, 2].map(j => (i === j ? 2.6 : 0))); return <g key={n}><line x1={o.x} y1={o.y} x2={e.x} y2={e.y} stroke={LAB_COL[4]} /><text x={e.x} y={e.y} fontSize="12" fill={LAB_COL[4]}>{n}</text></g> })}{pts.map(P).sort((p, q) => p.depth - q.depth).map((p, i) => <circle key={i} cx={p.x} cy={p.y} r="2" fill={LAB_COL[p.depth > 0 ? 0 : 2]} />)}</Svg>
  </LabShell>
}
export function AnimationLab() {
  const [algo, setAlgo] = useState<'k-means' | 'gradient descent'>('k-means'), [speed, setSpeed] = useState(2), [rate, setRate] = useState(0.1), [s, setS] = useState<Player>({ i: 0, playing: false })
  const frames = useMemo(() => (algo === 'k-means' ? kmeansFrames(2) : descentFrames(rate)), [algo, rate])
  const act = (a: Parameters<typeof player>[1]) => setS(p => player(p, a, frames.length))
  useEffect(() => { setS({ i: 0, playing: false }) }, [frames])
  useEffect(() => { if (!s.playing) return; const t = setTimeout(() => act('tick'), 1200 / speed); return () => clearTimeout(t) }, [s, speed, frames])
  const f = frames[Math.min(s.i, frames.length - 1)], all = [...f.points, ...f.marks], X = fit(all.map(p => p[0]), 10, 310), Y = fit(all.map(p => p[1]), 190, 10)
  return <LabShell title="Step through an algorithm" lead="Nothing moves until you press Play." controls={<><Picker label="Algorithm" value={algo} options={opts('k-means', 'gradient descent')} onChange={setAlgo} /><Range label="Speed" v={speed} set={setSpeed} min={1} max={5} step={1} />{algo !== 'k-means' && <Range label="Learning rate" v={rate} set={setRate} min={0.05} max={0.95} step={0.05} />}<div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>{(['play', 'pause', 'step', 'reset'] as const).map(a => <button key={a} type="button" style={{ minHeight: 44, minWidth: 68, padding: '0 14px', border: '1px solid currentColor', borderRadius: 10, textTransform: 'capitalize' }} onClick={() => act(a)}>{a}</button>)}</div></>}>
    <Svg label="Current algorithm state">{f.points.map((p, i) => <circle key={i} cx={X(p[0])} cy={Y(p[1])} r="3" fill={p.length > 2 ? LAB_COL[p[2]] : LAB_COL[4]} />)}{f.marks.map((p, i) => <circle key={i} cx={X(p[0])} cy={Y(p[1])} r="8" fill="none" strokeWidth="3" stroke={LAB_COL[i]} />)}</Svg>
    <p aria-live={s.playing ? 'off' : 'polite'} style={{ overflowWrap: 'anywhere' }}>{f.text}</p>
  </LabShell>
}
export function NeuralLab() {
  const [x1, setX1] = useState(1), [x2, setX2] = useState(2), [w, setW] = useState(0.5), [kind, setKind] = useState<Activation>('relu')
  const n = forward([x1, x2], w, kind), inY = [60, 140], hY = [30, 100, 170]
  const edge = (a: number, b: number, c: number, d: number, k: number, key: string) => <line key={key} x1={a} y1={b} x2={c} y2={d} stroke={LAB_COL[k >= 0 ? 0 : 3]} strokeWidth={0.5 + 3 * Math.abs(k)} />
  const node = (x: number, y: number, v: number, key: string) => <g key={key}><circle cx={x} cy={y} r="22" fill="#10202e" stroke={LAB_COL[4]} /><text x={x} y={y + 4} textAnchor="middle" fontSize="11" fill="#fff">{num(v, 2)}</text></g>
  return <LabShell title="Forward propagation in a 2-3-1 network" lead="Line width shows weight size; red lines are negative." math={<span>h = f(Wx + b), y = σ(vᵀh)</span>} controls={<><Range label="Input x₁" v={x1} set={setX1} min={-3} max={3} step={0.5} /><Range label="Input x₂" v={x2} set={setX2} min={-3} max={3} step={0.5} /><Range label="Weight w₁₁" v={w} set={setW} min={-2} max={2} step={0.1} /><Picker label="Hidden activation" value={kind} options={opts<Activation>('relu', 'sigmoid', 'tanh')} onChange={setKind} /></>} note="Fixed illustrative weights; nothing is trained.">
    <Svg label="Network diagram with node values">{n.W.flatMap((row, i) => row.map((k, j) => edge(40, inY[j], 160, hY[i], k, `a${i}${j}`)))}{n.v.map((k, i) => edge(160, hY[i], 280, 100, k, `b${i}`))}{[x1, x2].map((v, i) => node(40, inY[i], v, `x${i}`))}{n.h.map((v, i) => node(160, hY[i], v, `h${i}`))}{node(280, 100, n.output, 'y')}</Svg>
    <StatGrid items={[['z (hidden inputs)', n.z.map(v => num(v, 2)).join(', ')], ['logit', num(n.logit)], ['output', num(n.output)]]} />
  </LabShell>
}

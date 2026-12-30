import { useEffect, useState } from 'react'
import { Tex } from '../edu/Rich'
import { useReducedMotion } from '../../state/prefs'
import { START, descend, grad, loss, type W } from '../../ml/gdStory'

const S: { title: string; tex: string; say: string; cam: [number, number] }[] = [
  { title: 'The loss', tex: String.raw`L(w)=\tfrac12\,(w_1^2+4w_2^2)`, say: 'A loss gives every choice of parameters one number: how wrong the model is. In this example the best weights are (0, 0), shown by the gold ring.', cam: [0, 1.5] },
  { title: 'The surface', tex: String.raw`z=L(w_1,w_2)`, say: 'Raise each parameter pair to the height of its loss. The camera tilts and the flat map becomes a bowl, steeper along w₂ than along w₁.', cam: [0.7, 0.45] },
  { title: 'Our parameters', tex: String.raw`w^{(0)}=(2.4,\ 1.2),\quad L=5.76`, say: 'The model is one point on the floor. The height of the point above it on the surface is its current loss.', cam: [0.9, 0.55] },
  { title: 'The gradient', tex: String.raw`\nabla L=(w_1,\ 4w_2)=(2.4,\ 4.8)`, say: 'On the floor, the red arrow is the gradient: the direction of steepest increase. The green arrow is its negative, the direction of steepest decrease. Arrows are scaled down to fit.', cam: [0.25, 1.15] },
  { title: 'One update', tex: String.raw`w^{(1)}=w^{(0)}-\eta\nabla L=(1.68,\,-0.24),\quad \eta=0.3`, say: 'Move against the gradient, scaled by the learning rate η. The loss falls from 5.76 to 1.5264. The step crosses the valley floor in w₂.', cam: [0.6, 0.7] },
  { title: 'Learning rate', tex: String.raw`w_1\leftarrow(1-\eta)w_1,\quad w_2\leftarrow(1-4\eta)w_2`, say: 'Change η. Near 0.04 progress is slow. Near 0.3 it is quick. Near 0.45 w₂ jumps from wall to wall but still shrinks.', cam: [0.45, 0.95] },
  { title: 'Divergence', tex: String.raw`|1-4\eta|>1\iff\eta>\tfrac12=\tfrac{2}{\lambda_{\max}}`, say: 'At η = 0.52 each w₂ step overshoots further than the last, so the point climbs the walls. The drawing stops when it leaves the plot.', cam: [1.35, 0.5] },
  { title: 'Stopping', tex: String.raw`\text{stop when }\lVert\nabla L(w^{(k)})\rVert<0.01`, say: 'With η = 0.3 the gradient shrinks until this test passes at step 16. A small gradient means a nearly flat point; here, because the bowl is convex, it is near the minimum.', cam: [0.8, 0.6] },
]
const btn = 'px-3 py-2 rounded border disabled:opacity-40'

export default function GradientStory() {
  const reduced = useReducedMotion()
  const [i, setI] = useState(0), [t, setT] = useState(0), [play, setPlay] = useState(false), [speed, setSpeed] = useState(1), [rate, setRate] = useState(0.3)
  const go = (n: number) => { setPlay(false); setI(n); setT(0) }
  useEffect(() => {
    if (reduced && t < 1) { setT(1); return }
    if (!play) return
    const id = window.setTimeout(() => {
      if (t < 1) setT(Math.min(1, t + 0.008 * speed))
      else if (i < S.length - 1) { setI(i + 1); setT(0) }
      else setPlay(false)
    }, t < 1 ? 30 : 2500 / speed)
    return () => clearTimeout(id)
  }, [t, i, play, speed, reduced])

  const e = t * t * (3 - 2 * t), c0 = S[Math.max(0, i - 1)].cam, c1 = S[i].cam, k = Math.min(1, e * 2)
  const yaw = c0[0] + (c1[0] - c0[0]) * k, pitch = c0[1] + (c1[1] - c0[1]) * k
  const P = (a: number, b: number, z: number) => {
    const x = a * Math.cos(yaw) - b * Math.sin(yaw), d = a * Math.sin(yaw) + b * Math.cos(yaw)
    return `${(300 + x * 60).toFixed(1)},${(270 + (d * Math.sin(pitch) - z * Math.cos(pitch)) * 60).toFixed(1)}`
  }
  const lift = i === 0 ? 0 : i === 1 ? k : 1
  const on = (w: W) => P(w[0], w[1], loss(w) * 0.15 * lift)
  const floor = (w: W) => P(w[0], w[1], 0)
  const axis = Array.from({ length: 13 }, (_, n) => -3 + n / 2)
  const eta = i === 5 ? rate : i === 6 ? 0.52 : 0.3
  const path = i < 4 ? [START] : descend(eta, i === 4 ? 1 : 60)
  const s = e * (path.length - 1), n = Math.floor(s), a = path[n], b = path[Math.min(n + 1, path.length - 1)]
  const now: W = [a[0] + (b[0] - a[0]) * (s - n), a[1] + (b[1] - a[1]) * (s - n)]
  const g = grad(START)
  const arrow = (sign: number, color: string, label: string) => {
    const end: W = [START[0] + sign * g[0] * 0.3 * e, START[1] + sign * g[1] * 0.3 * e]
    const [x, y] = floor(end).split(',').map(Number)
    return <g><line x1={floor(START).split(',')[0]} y1={floor(START).split(',')[1]} x2={x} y2={y} stroke={color} strokeWidth={4} /><circle cx={x} cy={y} r={6} fill={color} /><text x={x + 9} y={y - 6} fill={color} fontSize={16}>{label}</text></g>
  }
  const dot = (p: string, r: number, fill: string) => { const [x, y] = p.split(','); return <circle cx={x} cy={y} r={r} fill={fill} /> }
  const [mx, my] = floor([0, 0]).split(',')

  return <section aria-label="Gradient descent, animated lesson" className="mb-6">
    <h3 className="text-lg font-semibold">{i + 1}. {S[i].title}</h3>
    <svg viewBox="0 0 600 420" className="w-full rounded border" style={{ borderColor: 'var(--line)', background: 'var(--panel)' }} role="img" aria-label={S[i].say}>
      <g fill="none" stroke="#91A4B5" strokeOpacity={0.25}>{axis.map(u => <g key={u}><polyline points={axis.map(v => floor([u, v])).join(' ')} /><polyline points={axis.map(v => floor([v, u])).join(' ')} /></g>)}</g>
      <g fill="none" stroke="#13B8A6" strokeOpacity={0.55}>{axis.map(u => <g key={u}><polyline points={axis.map(v => on([u, v])).join(' ')} /><polyline points={axis.map(v => on([v, u])).join(' ')} /></g>)}</g>
      <circle cx={mx} cy={my} r={9} fill="none" stroke="#E8B45B" strokeWidth={2} />
      {['w₁', 'w₂'].map((label, j) => { const [x, y] = floor(j ? [0, 3.4] : [3.4, 0]).split(','); return <text key={label} x={x} y={y} fill="#91A4B5" fontSize={16}>{label}</text> })}
      {i === 3 && <>{arrow(1, '#e07a8f', '∇L')}{arrow(-1, '#7ed6a0', '−∇L')}</>}
      {i >= 2 && <>
        <polyline fill="none" stroke="#E8B45B" strokeWidth={2.5} points={[...path.slice(0, n + 1), now].map(on).join(' ')} />
        <polyline fill="none" stroke="#E8B45B" strokeDasharray="4 4" points={[...path.slice(0, n + 1), now].map(floor).join(' ')} />
        <line x1={floor(now).split(',')[0]} y1={floor(now).split(',')[1]} x2={on(now).split(',')[0]} y2={on(now).split(',')[1]} stroke="#E8B45B" />
        {path.slice(0, n + 1).map((w, j) => <g key={j}>{dot(on(w), 3, '#E8B45B')}</g>)}
        {dot(floor(now), 4, '#91A4B5')}{dot(on(now), 8, '#E8B45B')}
      </>}
    </svg>
    <div className="overflow-x-auto my-2"><Tex tex={S[i].tex} display /></div>
    <p aria-live="polite">{S[i].say}</p>
    {i >= 4 && <p className="text-sm mt-1">η = {eta} · step {Math.round(s)} · w = ({now[0].toFixed(2)}, {now[1].toFixed(2)}) · L = {loss(now).toFixed(4)}</p>}
    {i === 5 && <label className="block my-2">Learning rate η <input type="range" min={0.04} max={0.48} step={0.01} value={rate} onChange={ev => { setRate(+ev.target.value); setPlay(false); setT(0) }} /></label>}
    <div className="flex flex-wrap gap-2 mt-3">
      <button className={btn} disabled={i === 0} onClick={() => go(i - 1)}>Previous</button>
      <button className={btn} onClick={() => { if (!play && i === S.length - 1 && t >= 1) go(0); setPlay(!play) }}>{play ? 'Pause' : 'Play lesson'}</button>
      <button className={btn} disabled={i === S.length - 1} onClick={() => go(i + 1)}>Next</button>
      <button className={btn} onClick={() => { setPlay(false); setT(0) }}>Replay scene</button>
      <label className="self-center">Speed <select value={speed} onChange={ev => setSpeed(+ev.target.value)}>{[0.5, 1, 2].map(v => <option key={v} value={v}>{v}×</option>)}</select></label>
    </div>
    <div className="flex gap-1 mt-2">{S.map((x, j) => <button key={x.title} aria-label={`Scene ${j + 1}: ${x.title}`} aria-current={j === i} onClick={() => go(j)} className="flex-1 h-2 rounded" style={{ background: j <= i ? '#13B8A6' : 'var(--line)' }} />)}</div>
  </section>
}

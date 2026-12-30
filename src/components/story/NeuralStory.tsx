import { useEffect, useState } from 'react'
import { Tex } from '../edu/Rich'
import { useReducedMotion } from '../../state/prefs'
import { F, INIT, NAMES, backward, forward, train, update, type Act, type Cfg } from '../../ml/backprop'

const r = String.raw
const n = (v: number) => (Math.abs(v) >= 1000 || (v !== 0 && Math.abs(v) < 0.001) ? v.toExponential(2) : v.toFixed(3))
const STEPS = ['Inputs and weights', 'Hidden unit 1', 'Hidden unit 2', 'Output', 'Activation functions', 'Loss', 'Backward: output', 'Backward: hidden', 'Backward: weights', 'Weight update', 'Learning rate', 'Training']
const NODE = [[70, 90], [70, 250], [270, 90], [270, 250], [450, 170]]
// [from, to, parameter index, phase step]
const EDGE = [[0, 2, 0, 1], [1, 2, 1, 1], [0, 3, 2, 2], [1, 3, 3, 2], [2, 4, 6, 3], [3, 4, 7, 3]]
const btn = 'px-3 py-2 rounded border disabled:opacity-40'

export default function NeuralStory() {
  const reduced = useReducedMotion()
  const [i, setI] = useState(0), [t, setT] = useState(0), [play, setPlay] = useState(false)
  const [p, setP] = useState(INIT), [x1, setX1] = useState(1), [x2, setX2] = useState(0.5), [y, setY] = useState(0.9)
  const [act, setAct] = useState<Act>('sigmoid'), [eta, setEta] = useState(0.5), [which, setWhich] = useState(0)
  const go = (k: number) => { setI(k); setT(0) }
  useEffect(() => {
    if (reduced) { if (t < 1) setT(1); return }
    if (!play) return
    const id = window.setTimeout(() => {
      if (t < 1) setT(Math.min(1, t + 0.015))
      else if (i < STEPS.length - 1) go(i + 1)
      else setPlay(false)
    }, t < 1 ? 30 : 2500)
    return () => clearTimeout(id)
  }, [t, i, play, reduced])

  // The final two steps use a linear output so an oversized rate can visibly diverge.
  const c: Cfg = { x: [x1, x2], y, act, linear: i >= 10 }
  const s = backward(p, c), after = forward(update(p, c, eta), c)
  const hist = i >= 10 ? train(p, c, eta, 40) : []
  const back = i >= 6 && i <= 8
  const value = [n(x1), n(x2), i >= 1 ? n(s.h[0]) : '?', i >= 2 ? n(s.h[1]) : '?', i >= 3 ? n(s.out) : '?']

  const hidden = (k: 0 | 1) => [r`z_${k + 1}=w_{${k + 1}1}x_1+w_{${k + 1}2}x_2+b_${k + 1}=${n(s.z[k])}`, r`h_${k + 1}=f(z_${k + 1})=${n(s.h[k])}`]
  const info: [string, string[]][] = [
    ['Two inputs feed two hidden units, which feed one output. Each line carries a weight; each unit also has a bias.', [r`z=Wx+b`]],
    ['Multiply each input by its weight, add the bias, then apply the activation.', hidden(0)],
    ['The second unit sees the same inputs but has its own weights.', hidden(1)],
    ['The output unit combines the hidden values and squashes the result into (0, 1).', [r`z_o=v_1h_1+v_2h_2+c=${n(s.zo)}`, r`\\hat y=\\sigma(z_o)=${n(s.out)}`]],
    ['The activation bends the weighted sum. Without it, stacked layers collapse into one linear map. The dots mark your two hidden units.', [r`\\sigma(z)=\\frac1{1+e^{-z}},\\ \\tanh z,\\ \\mathrm{ReLU}(z)=\\max(0,z)`]],
    ['The loss measures the gap between prediction and target.', [r`L=\\tfrac12(\\hat y-y)^2=\\tfrac12(${n(s.out)}-${n(y)})^2=${n(s.loss)}`]],
    ['Red signals travel backwards. First ask how the loss changes with the output sum, using the chain rule.', [r`\\delta_o=\\frac{\\partial L}{\\partial z_o}=(\\hat y-y)\\,\\hat y(1-\\hat y)=${n(s.dOut)}`]],
    ['Each hidden unit receives the output error through its outgoing weight, times its own slope.', [r`\\delta_1=\\delta_o v_1 f'(z_1)=${n(s.dH[0])}`, r`\\delta_2=\\delta_o v_2 f'(z_2)=${n(s.dH[1])}`]],
    ['A weight’s gradient is the error at its end times the signal at its start.', [r`\\frac{\\partial L}{\\partial v_1}=\\delta_o h_1=${n(s.grad[6])}`, r`\\frac{\\partial L}{\\partial w_{11}}=\\delta_1x_1=${n(s.grad[0])}`]],
    ['Every parameter takes a small step against its gradient.', [r`\\theta\\leftarrow\\theta-\\eta\\,\\nabla_\\theta L`, r`w_{11}:\\ ${n(p[0])}\\to${n(update(p, c, eta)[0])}`, r`L:\\ ${n(s.loss)}\\to${n(after.loss)}`]],
    ['Here the output is linear (ŷ = z_o). Try η = 0.02 (slow), 0.3 (fast) and 2 (can diverge).', [r`\\theta_{k+1}=\\theta_k-\\eta\\nabla L(\\theta_k)`]],
    ['40 updates on this single example with the linear output. Each update is one forward pass, one backward pass and one step. A real epoch would visit a whole dataset.', [r`\\hat y:\\ ${n(hist[0]?.out ?? 0)}\\to${n(hist[hist.length - 1]?.out ?? 0)},\\quad y=${n(y)}`]],
  ]

  const top = Math.max(...hist.map(h => h.loss), 1e-9)
  const curve = (pts: [number, number][], color: string) => <polyline fill="none" stroke={color} strokeWidth={2.5} points={pts.map(q => q.join(',')).join(' ')} />
  const zx = (z: number) => 300 + z * 80, zy = (v: number) => 220 - v * 90

  return <section aria-label="Neural network and backpropagation, animated lesson" className="mb-6">
    <h3 className="text-lg font-semibold">{i + 1}. {STEPS[i]}</h3>
    <svg viewBox="0 0 600 340" className="w-full rounded border" style={{ borderColor: 'var(--line)', background: 'var(--panel)' }} role="img" aria-label={info[i][0]}>
      {i === 4 ? <>
        <line x1={20} x2={580} y1={220} y2={220} stroke="#91A4B5" /><line x1={300} x2={300} y1={20} y2={320} stroke="#91A4B5" />
        {(['sigmoid', 'tanh', 'relu'] as Act[]).map((a, k) => <g key={a} opacity={a === act ? 1 : 0.35}>
          {curve(Array.from({ length: 61 }, (_, j) => { const extent = 3 * Math.max(0.02, t); return -extent + j * extent / 30 }).map(z => [zx(z), zy(Math.min(F[a].f(z), 2))]), ['#E8B45B', '#13B8A6', '#7aa7ff'][k])}
          <text x={30} y={30 + k * 20} fill={['#E8B45B', '#13B8A6', '#7aa7ff'][k]}>{a}</text></g>)}
        {s.z.map((z, k) => <circle key={k} cx={zx(Math.max(-3, Math.min(3, z)))} cy={zy(Math.min(F[act].f(z), 2))} r={6} fill="#e07a8f" />)}
      </> : i >= 10 ? <>
        <line x1={50} x2={570} y1={300} y2={300} stroke="#91A4B5" /><line x1={50} x2={50} y1={30} y2={300} stroke="#91A4B5" />
        {curve(hist.slice(0, 1 + Math.round(t * 40)).map((h, k) => [50 + k * 13, 300 - 260 * h.loss / top]), '#E8B45B')}
        <text x={60} y={28} fill="#91A4B5">loss (top = {n(top)})</text><text x={470} y={325} fill="#91A4B5">update 0 to 40</text>
      </> : <>
        {EDGE.map(([a, b, k, step]) => {
          const [ax, ay] = NODE[a], [bx, by] = NODE[b]
          const moving = back ? (i === 6 ? false : i === 7 ? b === 4 : true) : i === step
          const u = back ? 1 - t : t
          return <g key={k}>
            <line x1={ax} y1={ay} x2={bx} y2={by} stroke={p[k] < 0 ? '#e07a8f' : '#13B8A6'} strokeWidth={1 + Math.min(Math.abs(p[k]), 3) * 2} opacity={0.6} />
            <text x={ax + (bx - ax) * 0.3} y={ay + (by - ay) * 0.3 - 6} fill="#91A4B5" fontSize={13}>{NAMES[k]}={n(p[k])}</text>
            {moving && <circle cx={ax + (bx - ax) * u} cy={ay + (by - ay) * u} r={7} fill={back ? '#ff5c72' : '#E8B45B'} />}
          </g>
        })}
        {NODE.map(([cx, cy], k) => <g key={k}><circle cx={cx} cy={cy} r={30} fill="#10202e" stroke={back && k >= 2 ? '#ff5c72' : '#E8B45B'} strokeWidth={2} />
          <text x={cx} y={cy + 5} textAnchor="middle" fill="#F5F3EC" fontSize={14}>{value[k]}</text>
          <text x={cx} y={cy + 48} textAnchor="middle" fill="#91A4B5" fontSize={13}>{['x₁', 'x₂', 'h₁', 'h₂', 'ŷ'][k]}</text></g>)}
        {i >= 5 && <text x={500} y={175} fill="#e07a8f" fontSize={14}>L={n(s.loss)}</text>}
      </>}
    </svg>
    <p className="mt-2" aria-live="polite">{info[i][0]}</p>
    {info[i][1].map(tex => <div key={tex} className="overflow-x-auto"><Tex tex={tex} display /></div>)}
    <div className="flex flex-wrap gap-4 my-2">
      {([['x₁', x1, setX1, -2, 2], ['x₂', x2, setX2, -2, 2], ['target y', y, setY, 0, 1], ['η', eta, setEta, 0.02, 3], [NAMES[which], p[which], (v: number) => setP(p.map((o, k) => (k === which ? v : o))), -3, 3]] as [string, number, (v: number) => void, number, number][]).map(([label, v, set, lo, hi], k) =>
        <label key={k}>{label} = {n(v)} <input type="range" min={lo} max={hi} step={0.01} value={v} onChange={ev => set(+ev.target.value)} /></label>)}
      <label>Weight or bias <select value={which} onChange={ev => setWhich(+ev.target.value)}>{NAMES.map((name, k) => <option key={name} value={k}>{name}</option>)}</select></label>
      <label>Activation <select value={act} onChange={ev => setAct(ev.target.value as Act)}>{Object.keys(F).map(a => <option key={a}>{a}</option>)}</select></label>
    </div>
    <div className="flex flex-wrap gap-2">
      <button className={btn} disabled={i === 0} onClick={() => go(i - 1)}>Previous</button>
      <button className={btn} onClick={() => { if (!play && i === STEPS.length - 1 && t >= 1) go(0); setPlay(!play) }}>{play ? 'Pause' : 'Play lesson'}</button>
      <button className={btn} disabled={i === STEPS.length - 1} onClick={() => go(i + 1)}>Next</button>
      <button className={btn} onClick={() => setT(0)}>Replay step</button>
      <button className={btn} disabled={i !== 9} onClick={() => setP(update(p, { ...c, linear: false }, eta))}>Apply update</button>
      <button className={btn} onClick={() => { setP(INIT); setX1(1); setX2(0.5); setY(0.9); setEta(0.5); setAct('sigmoid'); setPlay(false); go(0) }}>Reset</button>
    </div>
  </section>
}

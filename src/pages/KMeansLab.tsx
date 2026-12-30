import { formatNumber } from '../lib/format'
import { useEffect, useMemo, useState } from 'react'
import Plot from '../components/Plot'
import { Lab, Slider, Stat } from '../components/ui'
import { useReducedMotion } from '../state/prefs'
import { blobs, kmInit, kmStep } from '../ml/core'
export default function KMeansLab() {
  const [k, setK] = useState(3), [seed, setSeed] = useState(2), [sd, setSd] = useState(0.8)
  const X = useMemo(() => blobs(240, [[0, 0], [4, 1], [1.5, 4.5]], sd, 11).X, [sd])
  const [s, setS] = useState(() => kmInit(X, 3, 2))
  const reset = (kk = k, sd2 = seed, XX = X) => { setPlay(false); setT(null); setS(kmInit(XX, kk, sd2)) }
  const reduced = useReducedMotion()
  const [play, setPlay] = useState(false), [speed, setSpeed] = useState(1), [pick, setPick] = useState(0), [t, setT] = useState<number | null>(null)
  const next = useMemo(() => kmStep(X, s), [X, s])
  const moving = t !== null
  const move = () => { if (!s.converged && !moving) { if (reduced) setS(next); else setT(0) } }
  useEffect(() => {
    if (t === null) return
    const id = window.setTimeout(() => { if (t >= 1) { setS(next); setT(null) } else setT(Math.min(1, t + 0.05 * speed)) }, 40)
    return () => clearTimeout(id)
  }, [t, speed, next])
  useEffect(() => {
    if (!play || moving) return
    if (s.converged) { setPlay(false); return }
    const id = window.setTimeout(move, 1200 / speed)
    return () => clearTimeout(id)
  }, [play, moving, s, speed])
  const cents = t === null ? s.cents : s.cents.map((c, j) => c.map((v, d) => v + (next.cents[j][d] - v) * t))
  const x = X[pick], dists = s.cents.map(c => Math.hypot(x[0] - c[0], x[1] - c[1]))
  const stop = () => { setPlay(false); setT(null) }
  const run = () => { let t = s; for (let i = 0; i < 100 && !t.converged; i++) t = kmStep(X, t); setS(t) }
  return <Lab title="k-Means clustering" intro="Alternate two steps: assign every point to its nearest centroid, then move each centroid to the mean of its points. Step through it, or run to convergence."
    math={<><div>J = Σⱼ Σ_(x ∈ Cⱼ) ‖x − μⱼ‖²</div><div>μⱼ ← (1/|Cⱼ|) Σ_(x ∈ Cⱼ) x</div></>}
    note="Data: synthetic Gaussian blobs generated in your browser (not real-world data). Changing k, seed or spread restarts from fresh random initial centroids. Different seeds can reach different local minima."
    controls={<><Slider label="Clusters (k)" v={k} set={v => { setK(v); reset(v) }} min={1} max={6} /><Slider label="Initialization seed" v={seed} set={v => { setSeed(v); reset(k, v) }} min={1} max={30} />
      <Slider label="Cluster spread (σ)" v={sd} set={v => { setSd(v); reset(k, seed, blobs(240, [[0, 0], [4, 1], [1.5, 4.5]], v, 11).X) }} min={0.3} max={1.6} step={0.1} />
      <Slider label="Animation speed" v={speed} set={setSpeed} min={0.5} max={3} step={0.5} />
      <Slider label="Inspect point" v={pick + 1} set={v => setPick(v - 1)} min={1} max={X.length} />
      <div className="flex flex-wrap gap-2"><button className="px-3 py-2 rounded bg-teal text-midnight font-semibold disabled:opacity-40" disabled={s.converged || moving} onClick={move}>Step</button>
        <button className="px-3 py-2 rounded border" style={{ borderColor: 'var(--line)' }} disabled={s.converged} onClick={() => setPlay(!play)}>{play ? 'Pause' : 'Play'}</button>
        <button className="px-3 py-2 rounded border" style={{ borderColor: 'var(--line)' }} disabled={s.converged} onClick={() => { stop(); run() }}>Run to end</button>
        <button className="px-3 py-2 rounded border" style={{ borderColor: 'var(--line)' }} onClick={() => reset()}>Reset</button></div></>}>
    <Plot pts={X} lab={s.labels} cents={cents} hollow={[x]} lines={moving ? [] : cents.map((c, j) => ({ a: x, b: c, c: j === s.labels[pick] ? '#F5F3EC' : '#91A4B566' }))} />
    <p className="text-sm mt-3" aria-live="polite">{s.converged ? 'Converged: no centroid moves, so the assignments are final.' : moving ? 'Update step: each centroid moves to the mean of its cluster.' : 'Assignment step: each point takes the colour of its nearest centroid. Press Step to move the centroids.'}</p>
    <p className="text-sm mt-1">Point {pick + 1} ({formatNumber(x[0], 3)}, {formatNumber(x[1], 3)}) distances: {dists.map((d, j) => `μ${j + 1} = ${formatNumber(d, 3)}${j === s.labels[pick] ? ' (nearest)' : ''}`).join(' · ')}</p>
    <div className="grid grid-cols-3 gap-3 mt-4"><Stat k="Iteration" v={s.iter} /><Stat k="Inertia J" v={formatNumber(s.inertia, 6)} /><Stat k="Status" v={s.converged ? 'Converged' : 'Running'} /></div>
    <p className="text-sm mt-3" style={{ color: 'var(--muted)' }}>Square markers are centroids. J never increases between steps, which is what guarantees convergence to a local minimum.</p>
  </Lab>
}

import { formatNumber } from '../lib/format'
import { useMemo, useState } from 'react'
import Plot from '../components/Plot'
import { Lab, Slider, Stat } from '../components/ui'
import { blobs, kmInit, kmStep } from '../ml/core'
export default function KMeansLab() {
  const [k, setK] = useState(3), [seed, setSeed] = useState(2), [sd, setSd] = useState(0.8)
  const X = useMemo(() => blobs(240, [[0, 0], [4, 1], [1.5, 4.5]], sd, 11).X, [sd])
  const [s, setS] = useState(() => kmInit(X, 3, 2))
  const reset = (kk = k, sd2 = seed, XX = X) => setS(kmInit(XX, kk, sd2))
  const run = () => { let t = s; for (let i = 0; i < 100 && !t.converged; i++) t = kmStep(X, t); setS(t) }
  return <Lab title="k-Means clustering" intro="Alternate two steps: assign every point to its nearest centroid, then move each centroid to the mean of its points. Step through it, or run to convergence."
    math={<><div>J = Σⱼ Σ_(x ∈ Cⱼ) ‖x − μⱼ‖²</div><div>μⱼ ← (1/|Cⱼ|) Σ_(x ∈ Cⱼ) x</div></>}
    note="Data: synthetic Gaussian blobs generated in your browser (not real-world data). Changing k, seed or spread restarts from fresh random initial centroids. Different seeds can reach different local minima."
    controls={<><Slider label="Clusters (k)" v={k} set={v => { setK(v); reset(v) }} min={1} max={6} /><Slider label="Initialization seed" v={seed} set={v => { setSeed(v); reset(k, v) }} min={1} max={30} />
      <Slider label="Cluster spread (σ)" v={sd} set={v => { setSd(v); reset(k, seed, blobs(240, [[0, 0], [4, 1], [1.5, 4.5]], v, 11).X) }} min={0.3} max={1.6} step={0.1} />
      <div className="flex gap-2"><button className="px-3 py-2 rounded bg-teal text-midnight font-semibold disabled:opacity-40" disabled={s.converged} onClick={() => setS(kmStep(X, s))}>Step</button>
        <button className="px-3 py-2 rounded border" style={{ borderColor: 'var(--line)' }} disabled={s.converged} onClick={run}>Run to end</button>
        <button className="px-3 py-2 rounded border" style={{ borderColor: 'var(--line)' }} onClick={() => reset()}>Reset</button></div></>}>
    <Plot pts={X} lab={s.labels} cents={s.cents} />
    <div className="grid grid-cols-3 gap-3 mt-4"><Stat k="Iteration" v={s.iter} /><Stat k="Inertia J" v={formatNumber(s.inertia, 6)} /><Stat k="Status" v={s.converged ? 'Converged' : 'Running'} /></div>
    <p className="text-sm mt-3" style={{ color: 'var(--muted)' }}>Square markers are centroids. J never increases between steps, which is what guarantees convergence to a local minimum.</p>
  </Lab>
}

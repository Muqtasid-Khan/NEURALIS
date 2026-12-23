import { formatPercent } from '../lib/format'
import { useMemo, useState } from 'react'
import Plot from '../components/Plot'
import { Lab, Slider, Stat } from '../components/ui'
import { moons, split, knnPredict, accuracy } from '../ml/core'
export default function KnnLab() {
  const [k, setK] = useState(5), [noise, setNoise] = useState(0.25), [seed, setSeed] = useState(7), [n, setN] = useState(200)
  const r = useMemo(() => { const { train, test } = split(moons(n, noise, seed), 0.3, seed)
    const trA = accuracy(train.X.map(x => knnPredict(train, x, k)), train.y), teA = accuracy(test.X.map(x => knnPredict(test.X.length ? train : train, x, k)), test.y)
    return { train, test, trA, teA } }, [k, noise, seed, n])
  const ks = [1, 3, 5, 9, 15, 25], sweep = useMemo(() => ks.map(kk => accuracy(r.test.X.map(x => knnPredict(r.train, x, kk)), r.test.y)), [r])
  return <Lab title="k-Nearest Neighbors" intro="Each point is classified by a vote of its k closest training points. Shaded regions show what the model would predict everywhere; circles are test points."
    math={<><div>d(x, x′) = √Σⱼ (xⱼ − x′ⱼ)²</div><div>ŷ(x) = argmax_c Σ_(i ∈ N_k(x)) 1[yᵢ = c]</div></>}
    note="Data: synthetic two-moons set generated in your browser with a seeded generator (not real-world data). 70/30 train/test split with the same seed. Accuracy is computed, never preset."
    controls={<><Slider label="k (neighbors)" v={k} set={setK} min={1} max={25} /><Slider label="Noise (σ)" v={noise} set={setNoise} min={0} max={0.6} step={0.05} />
      <Slider label="Samples" v={n} set={setN} min={60} max={400} step={20} /><Slider label="Random seed" v={seed} set={setSeed} min={1} max={50} /></>}>
    <Plot pts={[...r.train.X, ...r.test.X]} lab={[...r.train.y, ...r.test.y]} hollow={r.test.X} region={(x, y) => knnPredict(r.train, [x, y], k)} />
    <div className="grid grid-cols-3 gap-3 mt-4"><Stat k="Train accuracy" v={formatPercent(r.trA, 4)} /><Stat k="Test accuracy" v={formatPercent(r.teA, 4)} /><Stat k="Train / test size" v={`${r.train.X.length} / ${r.test.X.length}`} /></div>
    <h2 className="font-display text-xl mt-6 mb-2">Test accuracy as k changes (same split)</h2>
    <div className="flex gap-2 flex-wrap font-mono text-sm">{ks.map((kk, i) => <span key={kk} className="border rounded px-2 py-1" style={{ borderColor: kk === k ? '#13B8A6' : 'var(--line)' }}>k={kk}: {formatPercent(sweep[i], 4)}</span>)}</div>
    <p className="text-sm mt-3" style={{ color: 'var(--muted)' }}>k = 1 always scores 100% on training data (each point is its own neighbor), so training accuracy alone is a poor guide. Compare it with test accuracy.</p>
  </Lab>
}

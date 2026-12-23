import { formatPercent } from '../lib/format'
import { useMemo, useState } from 'react'
import Plot from '../components/Plot'
import { Lab, Slider, Stat } from '../components/ui'
import { moons, split, accuracy } from '../ml/core'
import { forestFit, forestVote, treeFit, treePredict } from '../ml/more'

export default function ForestLab() {
  const [trees, setTrees] = useState(15), [depth, setDepth] = useState(4), [noise, setNoise] = useState(0.3), [seed, setSeed] = useState(7)
  const r = useMemo(() => {
    const { train, test } = split(moons(240, noise, seed), 0.3, seed)
    const f = forestFit(train, trees, depth, seed), t = treeFit(train.X, train.y, depth)
    const vote = (x: number[]) => (forestVote(f, x) > 0.5 ? 1 : 0)
    return { train, test, vote, forest: accuracy(test.X.map(vote), test.y), tree: accuracy(test.X.map(x => treePredict(t, x)), test.y) }
  }, [trees, depth, noise, seed])
  const pc = (v: number) => formatPercent(v, 4)
  return <Lab title="Random forest" intro="Many trees, each trained on a bootstrap sample with one randomly chosen feature per split, vote on the class. Change the number of trees and compare with a single tree on the same split."
    math={<><div>ŷ(x) = majority vote of T₁(x), …, T_B(x)</div><div>split score = (|L|/|S|)·Gini(L) + (|R|/|S|)·Gini(R)</div></>}
    note="Data: synthetic two-moons, generated in your browser with a seeded generator. A tied vote goes to class 0."
    controls={<><Slider label="Number of trees" v={trees} set={setTrees} min={1} max={75} /><Slider label="Max depth" v={depth} set={setDepth} min={1} max={8} /><Slider label="Noise σ" v={noise} set={setNoise} min={0} max={0.6} step={0.05} /><Slider label="Seed" v={seed} set={setSeed} min={1} max={30} /></>}>
    <Plot pts={[...r.train.X, ...r.test.X]} lab={[...r.train.y, ...r.test.y]} hollow={r.test.X} region={(x, y) => r.vote([x, y])} />
    <div className="grid grid-cols-2 gap-3 mt-4"><Stat k="Forest test accuracy" v={pc(r.forest)} /><Stat k="Single tree test accuracy" v={pc(r.tree)} /></div>
  </Lab>
}

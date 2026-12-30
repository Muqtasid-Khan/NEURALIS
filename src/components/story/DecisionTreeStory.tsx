import { useMemo, useState } from 'react'
import { moons, split, accuracy } from '../../ml/core'
import { treeFit, treePredict, leaves } from '../../ml/more'

const scenes = [
  ['A labelled dataset','A decision tree learns a sequence of questions. Each split sends observations left or right; the labels determine how useful that split is.'],
  ['Measure impurity','Gini impurity is zero when a node contains one class. It is largest for a balanced binary mixture.'],
  ['Search candidate questions','For each feature, candidate thresholds divide the node. The tree compares the weighted impurity after each split.'],
  ['Choose information gain','The best split is the one with the largest reduction in impurity. The threshold and feature define a simple, interpretable question.'],
  ['Grow the branches','The same search is repeated independently inside each child node. The partition becomes a set of rectangular decision regions.'],
  ['Stop and predict','A leaf returns its majority class. Maximum depth limits complexity; compare training and held-out accuracy to see the effect.']
]
const btn='px-3 py-2 rounded border disabled:opacity-40'
const pct=(x:number)=>(100*x).toFixed(1)+'%'
const gini=(labels:number[])=>{if(!labels.length)return 0;const counts=new Map<number,number>();labels.forEach(v=>counts.set(v,(counts.get(v)||0)+1));return 1-[...counts.values()].reduce((s,n)=>s+(n/labels.length)**2,0)}
export default function DecisionTreeStory(){
 const [scene,setScene]=useState(0),[depth,setDepth]=useState(3),[noise,setNoise]=useState(.2),[seed,setSeed]=useState(7)
 const [feature,setFeature]=useState(0),[threshold,setThreshold]=useState(0)
 const data=useMemo(()=>split(moons(180,noise,seed),.3,seed),[noise,seed])
 const tree=useMemo(()=>treeFit(data.train.X,data.train.y,depth),[data,depth])
 const nodeGini=gini(data.train.y)
 const candidates=useMemo(()=>[...new Set(data.train.X.map(p=>p[feature]))].sort((a,b)=>a-b).slice(1).map((v,i,a)=>i===0?(v+Math.min(...data.train.X.map(p=>p[feature])))/2:(a[i-1]+v)/2),[data,feature])
 const cut=candidates.length?candidates[Math.min(threshold,candidates.length-1)]:0
 const left=data.train.y.filter((_,i)=>data.train.X[i][feature]<=cut),right=data.train.y.filter((_,i)=>data.train.X[i][feature]>cut)
 const after=(left.length*gini(left)+right.length*gini(right))/data.train.y.length
 const predicted=data.test.X.map(x=>treePredict(tree,x))
 const sx=(x:number)=>24+(x+1.2)/3.4*552,sy=(y:number)=>320-(y+1.1)/2.8*285
 const regions=Array.from({length:24},(_,ix)=>Array.from({length:16},(_,iy)=>{const x=-1.2+(ix+.5)*3.4/24,y=-1.1+(iy+.5)*2.8/16;return {x,y,c:treePredict(tree,[x,y])}})).flat()
 return <section className="mb-6" aria-label="Decision tree animated lesson">
  <h3 className="text-lg font-semibold">{scene+1}. {scenes[scene][0]}</h3><p className="my-2">{scenes[scene][1]}</p>
  <svg viewBox="0 0 600 350" className="w-full rounded border" style={{background:'var(--panel)',borderColor:'var(--line)'}} role="img" aria-label="Decision tree learned regions and training observations">
   {regions.map((p,i)=><rect key={i} x={sx(p.x)-12} y={sy(p.y)-11} width="24" height="22" fill={p.c===0?'#13B8A6':'#E8B45B'} opacity=".16"/>)}
   {data.train.X.map((p,i)=><circle key={i} cx={sx(p[0])} cy={sy(p[1])} r="4.5" fill={data.train.y[i]===0?'#13B8A6':'#E8B45B'}/>)}
   {data.test.X.map((p,i)=><circle key={'t'+i} cx={sx(p[0])} cy={sy(p[1])} r="5" fill="none" stroke={data.test.y[i]===0?'#13B8A6':'#E8B45B'} strokeWidth="1.8"/>)}
   {scene>=2&&<line x1={feature===0?sx(cut):0} x2={feature===0?sx(cut):600} y1={feature===0?20:sy(cut)} y2={feature===0?350:sy(cut)} stroke="#e07a8f" strokeWidth="2" strokeDasharray="6 4"/>}
  </svg>
  <div className="grid gap-3 sm:grid-cols-2 my-3">
   <label className="text-sm">Maximum depth: {depth}<input className="w-full" type="range" min="1" max="10" value={depth} onChange={e=>setDepth(+e.target.value)}/></label>
   <label className="text-sm">Noise: {noise.toFixed(2)}<input className="w-full" type="range" min="0" max=".6" step=".05" value={noise} onChange={e=>setNoise(+e.target.value)}/></label>
   <label className="text-sm">Candidate feature<select className="block w-full rounded border p-2" style={{background:'var(--panel)',color:'var(--text)',borderColor:'var(--line)'}} value={feature} onChange={e=>{setFeature(+e.target.value);setThreshold(0)}}><option value="0">Feature x₁</option><option value="1">Feature x₂</option></select></label>
   <label className="text-sm">Candidate threshold {cut.toFixed(3)}<input className="w-full" type="range" min="0" max={Math.max(0,candidates.length-1)} value={Math.min(threshold,Math.max(0,candidates.length-1))} onChange={e=>setThreshold(+e.target.value)}/></label>
  </div>
  <div className="rounded border p-3 my-3" style={{borderColor:'var(--line)'}}>
   <p className="font-mono text-sm">Gini(S) = 1 − Σₖ pₖ² = {nodeGini.toFixed(4)}</p>
   <p className="font-mono text-sm">Gini after candidate split = {after.toFixed(4)}</p>
   <p className="font-mono text-sm">Impurity reduction = {(nodeGini-after).toFixed(4)}</p>
   <p className="text-xs mt-2" style={{color:'var(--muted)'}}>The plotted model is fitted from the training split only. Filled regions show predictions; hollow circles are held-out test observations. The candidate split calculation is shown separately from the fitted tree.</p>
  </div>
  <div className="grid grid-cols-3 gap-3 my-3">
   <div><p className="text-xs" style={{color:'var(--muted)'}}>Training accuracy</p><strong>{pct(accuracy(data.train.X.map(x=>treePredict(tree,x)),data.train.y))}</strong></div>
   <div><p className="text-xs" style={{color:'var(--muted)'}}>Test accuracy</p><strong>{pct(accuracy(predicted,data.test.y))}</strong></div>
   <div><p className="text-xs" style={{color:'var(--muted)'}}>Terminal leaves</p><strong>{leaves(tree)}</strong></div>
  </div>
  <div className="flex flex-wrap gap-2"><button className={btn} disabled={scene===0} onClick={()=>setScene(s=>s-1)}>Previous</button><button className={btn} disabled={scene===scenes.length-1} onClick={()=>setScene(s=>s+1)}>Next</button><button className={btn} onClick={()=>{setScene(0);setDepth(3);setNoise(.2);setSeed(v=>v+1);setFeature(0);setThreshold(0)}}>Reset experiment</button></div>
 </section>
}

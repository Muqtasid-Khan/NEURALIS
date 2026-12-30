import { useMemo, useState } from 'react'
import { moons } from '../../ml/core'
import { rankNeighbors, vote, type Metric } from '../../ml/knnStory'
const SCENES=[['A query arrives','A new observation has no label. kNN keeps the training examples and asks which ones are closest.'],['Measure distance','Euclidean distance is straight-line distance; Manhattan distance follows grid-aligned steps.'],['Choose the k nearest','Sort all training examples by distance and keep only the first k. Highlighted points form the neighborhood.'],['Vote','Each selected neighbor contributes one class vote. The most frequent class wins; ties go to the nearest tied class.'],['Change k','Small k reacts strongly to local noise. Larger k smooths the vote but can erase local structure.']]
const COLORS=['#13B8A6','#E8B45B'], fmt=(v:number)=>v.toFixed(3), btn='px-3 py-2 rounded border'
export default function KnnStory(){
 const [scene,setScene]=useState(0),[k,setK]=useState(5),[metric,setMetric]=useState<Metric>('euclidean'),[qx,setQx]=useState(.25),[qy,setQy]=useState(.25)
 const data=useMemo(()=>moons(48,.12,11),[]), query=[qx,qy]
 const ranked=useMemo(()=>rankNeighbors(data.X,data.y,query,k,metric),[data,qx,qy,k,metric]), selected=ranked.slice(0,k), result=vote(selected)
 const sx=(x:number)=>25+(x+1.2)/3.4*550, sy=(y:number)=>315-(y+1.1)/2.8*285
 const visible=scene>=1?ranked.slice(0,scene>=2?k:Math.min(8,ranked.length)):[]
 return <section className="mb-6" aria-label="k-nearest neighbors animated lesson">
  <h3 className="text-lg font-semibold">{scene+1}. {SCENES[scene][0]}</h3><p className="my-2">{SCENES[scene][1]}</p>
  <svg viewBox="0 0 600 350" className="w-full rounded border" style={{background:'var(--panel)',borderColor:'var(--line)'}} role="img" aria-label="Two-moons training data with query and nearest neighbors">
   {data.X.map((p,i)=>{const chosen=visible.some(n=>n.index===i);return <g key={i}>{scene>=1&&chosen&&<line x1={sx(qx)} y1={sy(qy)} x2={sx(p[0])} y2={sy(p[1])} stroke={COLORS[data.y[i]]} opacity=".7" strokeWidth="1.5" strokeDasharray="4 3"/>}<circle cx={sx(p[0])} cy={sy(p[1])} r={chosen?7:4.5} fill={COLORS[data.y[i]]} opacity={scene>=2&&!chosen ? .32 : .9} stroke={chosen?'#F5F3EC':'none'} strokeWidth="2"/></g>})}
   <circle cx={sx(qx)} cy={sy(qy)} r="11" fill="none" stroke="#e07a8f" strokeWidth="3"/><path d={`M ${sx(qx)-6} ${sy(qy)} L ${sx(qx)+6} ${sy(qy)} M ${sx(qx)} ${sy(qy)-6} L ${sx(qx)} ${sy(qy)+6}`} stroke="#e07a8f" strokeWidth="2"/>
   {scene>=3&&<text x={sx(qx)+15} y={sy(qy)-12} fill={COLORS[result.prediction]} fontSize="14">predicted class {result.prediction}</text>}
  </svg>
  <div className="grid gap-3 sm:grid-cols-2 my-3">
   <label className="text-sm">Query x₁: {fmt(qx)}<input className="w-full" type="range" min="-1.2" max="2.2" step=".01" value={qx} onChange={e=>setQx(+e.target.value)}/></label>
   <label className="text-sm">Query x₂: {fmt(qy)}<input className="w-full" type="range" min="-1.1" max="1.7" step=".01" value={qy} onChange={e=>setQy(+e.target.value)}/></label>
   <label className="text-sm">Neighbors k: {k}<input className="w-full" type="range" min="1" max="15" step="1" value={k} onChange={e=>setK(+e.target.value)}/></label>
   <label className="text-sm">Distance metric<select className="block w-full rounded border p-2" style={{background:'var(--panel)',color:'var(--text)',borderColor:'var(--line)'}} value={metric} onChange={e=>setMetric(e.target.value as Metric)}><option value="euclidean">Euclidean (L₂)</option><option value="manhattan">Manhattan (L₁)</option></select></label>
  </div>
  <div className="rounded border p-3 my-3" style={{borderColor:'var(--line)'}}><p className="font-mono text-sm">d₂(x,q) = √Σⱼ(xⱼ − qⱼ)²</p><p className="font-mono text-sm">d₁(x,q) = Σⱼ|xⱼ − qⱼ|</p><p className="font-mono text-sm mt-2">Votes: {Array.from(result.counts,([label,count])=>`class ${label}: ${count}`).join(' · ')}</p><p className="font-semibold mt-1">Prediction: class {result.prediction}</p><p className="text-xs" style={{color:'var(--muted)'}}>Deterministic synthetic two-moons data. Dashed lines connect the query to selected neighbors.</p></div>
  <div className="flex flex-wrap gap-2"><button className={btn} disabled={scene===0} onClick={()=>setScene(s=>s-1)}>Previous</button><button className={btn} disabled={scene===SCENES.length-1} onClick={()=>setScene(s=>s+1)}>Next</button><button className={btn} onClick={()=>{setScene(0);setK(5);setMetric('euclidean');setQx(.25);setQy(.25)}}>Reset</button></div>
 </section>
}
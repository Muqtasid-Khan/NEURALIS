import { useMemo, useState } from 'react'

const SIGNS = ['Hello','Yes','Please','Water','Help','Thank you']
const EXAMPLES = [
  {label:'Hello',x:0.18,y:0.22},{label:'Hello',x:0.24,y:0.28},{label:'Hello',x:0.14,y:0.31},
  {label:'Yes',x:0.72,y:0.20},{label:'Yes',x:0.78,y:0.27},{label:'Yes',x:0.68,y:0.32},
  {label:'Please',x:0.25,y:0.72},{label:'Please',x:0.32,y:0.78},{label:'Please',x:0.18,y:0.81},
  {label:'Water',x:0.72,y:0.70},{label:'Water',x:0.80,y:0.77},{label:'Water',x:0.66,y:0.82},
  {label:'Help',x:0.43,y:0.12},{label:'Help',x:0.49,y:0.19},{label:'Help',x:0.37,y:0.23},
  {label:'Thank you',x:0.43,y:0.88},{label:'Thank you',x:0.50,y:0.82},{label:'Thank you',x:0.36,y:0.84},
]
const COLORS:Record<string,string>={Hello:'#8dd3c7',Yes:'#80b1d3',Please:'#fdb462',Water:'#bebada',Help:'#fb8072','Thank you':'#b3de69'}
export default function DactyloVoxLab(){
  const [k,setK]=useState(3),[samples,setSamples]=useState(3),[queryX,setQueryX]=useState(0.47),[queryY,setQueryY]=useState(0.48),[normalised,setNormalised]=useState(true),[showPipeline,setShowPipeline]=useState(true)
  const visible=EXAMPLES.filter((p,i)=>i%3<samples)
  const prediction=useMemo(()=>{
    const scale=normalised?1:1.8
    const ranked=visible.map(p=>({...p,d:Math.hypot((p.x-queryX)*scale,(p.y-queryY)*scale)})).sort((a,b)=>a.d-b.d).slice(0,k)
    const counts=new Map<string,number>();ranked.forEach(p=>counts.set(p.label,(counts.get(p.label)||0)+1))
    const winner=[...counts.entries()].sort((a,b)=>b[1]-a[1])[0]?.[0]??'Uncertain'
    return {winner,ranked,confidence:Math.round(((counts.get(winner)||0)/Math.max(ranked.length,1))*100),counts:[...counts.entries()].sort((a,b)=>b[1]-a[1])}
  },[k,queryX,queryY,normalised,samples])
  return <section className="space-y-5" aria-label="DactyloVox interactive laboratory">
    <div className="rounded-2xl border border-white/10 bg-black/20 p-5">
      <p className="text-xs uppercase tracking-[.2em] text-white/50">DactyloVox · interactive model study</p>
      <h3 className="mt-2 text-xl font-semibold text-white">Explore a few-shot gesture classifier</h3>
      <p className="mt-2 text-sm leading-6 text-white/65">A transparent two-feature teaching projection of the k-NN idea. Points are illustrative, not the application's real 63-dimensional runtime vectors.</p>
      <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1.5fr)_minmax(240px,1fr)]">
        <div className="rounded-xl border border-white/10 bg-[#080d14] p-3">
          <svg viewBox="0 0 500 360" role="img" aria-label="Illustrative two-dimensional gesture feature space" className="w-full">
            {[0,1,2,3,4].map(i=><g key={i}><line x1={50+i*100} y1="20" x2={50+i*100} y2="310" stroke="#ffffff" strokeOpacity=".09"/><line x1="50" y1={20+i*72.5} x2="450" y2={20+i*72.5} stroke="#ffffff" strokeOpacity=".09"/></g>)}
            <rect x="50" y="20" width="400" height="290" fill="none" stroke="#ffffff" strokeOpacity=".25"/>
            {visible.map((p,i)=><circle key={i} cx={50+p.x*400} cy={20+p.y*290} r="7" fill={COLORS[p.label]} stroke="#08111b" strokeWidth="2"><title>{p.label} illustrative example</title></circle>)}
            {prediction.ranked.map((p,i)=><circle key={'ring'+i} cx={50+p.x*400} cy={20+p.y*290} r="12" fill="none" stroke="#f8fafc" strokeWidth="1.5" strokeDasharray="3 3"/>)}
            <circle cx={50+queryX*400} cy={20+queryY*290} r="9" fill="#ffffff" stroke="#111827" strokeWidth="3"/><text x={50+queryX*400+13} y={20+queryY*290-12} fill="#fff" fontSize="12">Query</text>
            <text x="250" y="344" textAnchor="middle" fill="#9ca3af" fontSize="11">Feature dimension 1 (illustrative)</text><text x="14" y="165" transform="rotate(-90 14 165)" textAnchor="middle" fill="#9ca3af" fontSize="11">Feature dimension 2</text>
          </svg>
          <div className="mt-2 flex flex-wrap gap-3">{SIGNS.map(s=><span key={s} className="inline-flex items-center gap-1.5 text-xs text-white/65"><i className="h-2 w-2 rounded-full" style={{background:COLORS[s]}}/>{s}</span>)}</div>
        </div>
        <div className="space-y-4">
          <div><label className="flex justify-between text-sm text-white/75">Neighbour count k <strong>{k}</strong></label><input type="range" min="1" max="9" step="2" value={k} onChange={e=>setK(Number(e.target.value))} className="mt-2 w-full accent-cyan-300"/></div>
          <div><label className="flex justify-between text-sm text-white/75">Examples per class <strong>{samples}</strong></label><input type="range" min="1" max="3" value={samples} onChange={e=>setSamples(Number(e.target.value))} className="mt-2 w-full accent-cyan-300"/></div>
          <div><label className="flex justify-between text-sm text-white/75">Query feature 1 <strong>{queryX.toFixed(2)}</strong></label><input type="range" min="0.05" max="0.95" step="0.01" value={queryX} onChange={e=>setQueryX(Number(e.target.value))} className="mt-2 w-full accent-cyan-300"/></div>
          <div><label className="flex justify-between text-sm text-white/75">Query feature 2 <strong>{queryY.toFixed(2)}</strong></label><input type="range" min="0.05" max="0.95" step="0.01" value={queryY} onChange={e=>setQueryY(Number(e.target.value))} className="mt-2 w-full accent-cyan-300"/></div>
          <label className="flex items-center gap-2 text-sm text-white/70"><input type="checkbox" checked={normalised} onChange={e=>setNormalised(e.target.checked)}/> Normalised feature-space illustration</label>
          <div className="rounded-xl border border-cyan-300/20 bg-cyan-300/5 p-4"><p className="text-xs uppercase tracking-wider text-white/50">Illustrative prediction</p><p className="mt-1 text-2xl font-semibold text-white">{prediction.winner}</p><p className="text-sm text-white/60">Neighbour vote share: {prediction.confidence}%</p><p className="mt-2 text-xs text-white/45">Not a live camera prediction or a measured model confidence.</p></div>
          <button type="button" onClick={()=>{setQueryX(.47);setQueryY(.48);setK(3);setSamples(3);setNormalised(true)}} className="rounded-lg border border-white/15 px-3 py-2 text-sm text-white/70 hover:bg-white/5">Reset experiment</button>
        </div>
      </div>
    </div>
    <div className="rounded-2xl border border-white/10 bg-black/20 p-5">
      <div className="flex items-center justify-between gap-3"><h3 className="text-lg font-semibold text-white">System pipeline</h3><button type="button" className="text-xs text-cyan-200" onClick={()=>setShowPipeline(v=>!v)}>{showPipeline?'Collapse':'Expand'}</button></div>
      {showPipeline&&<div className="mt-4 grid gap-2 sm:grid-cols-2 xl:grid-cols-4">{['Camera frame','MediaPipe · 21 landmarks','63-D normalised features','Few-shot k-NN','0.4 s confirmation','Words → sentence','TTS / live captions','Two-person text room'].map((step,i)=><div key={step} className="rounded-xl border border-white/10 bg-white/[.035] p-3"><span className="text-xs text-cyan-200/70">0{i+1}</span><p className="mt-1 text-sm text-white/85">{step}</p></div>)}</div>}
      <p className="mt-3 text-xs leading-5 text-white/45">Speech transcription is the reverse path. Browser speech recognition is preferred where available; the project documents a Groq Whisper fallback.</p>
    </div>
    <div className="rounded-2xl border border-white/10 bg-black/20 p-5"><h3 className="text-lg font-semibold text-white">Mathematical note</h3><p className="mt-2 font-mono text-sm text-cyan-100">d(x, xᵢ) = √Σⱼ₌₁⁶³ (xⱼ − xᵢⱼ)²</p><p className="mt-2 text-sm leading-6 text-white/60">The plotted points use only two illustrative coordinates so the geometry can be seen. The actual classifier uses the repository's 63-dimensional hand feature representation.</p></div>
  </section>
}

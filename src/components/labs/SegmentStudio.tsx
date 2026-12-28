import { useEffect, useMemo, useRef, useState } from 'react'
import { Lab, Slider, Stat } from '../ui'
import { formatNumber } from '../../lib/format'
import { segment } from '../../ml/apps'
import { segmentFrames } from '../../ml/segmentFrames'
import { audio } from '../../audio'
const C = ['#2dd4bf', '#f59e0b', '#a78bfa', '#f472b6', '#60a5fa']
const btn = 'px-3 py-2 rounded border disabled:opacity-40'
const line = { borderColor: 'var(--line)' }
export default function SegmentStudio() {
  const [k, setK] = useState(3), [spread, setSpread] = useState(1), [seed, setSeed] = useState(2)
  const [i, setI] = useState(0), [playing, setPlaying] = useState(false), [ms, setMs] = useState(900)
  const [spend, setSpend] = useState(80), [visits, setVisits] = useState(8)
  const model = useMemo(() => segment(k, spread, seed), [k, spread, seed])
  const box = useRef<HTMLDivElement>(null)
  const { raw, frames } = useMemo(() => segmentFrames(k, spread, seed), [k, spread, seed])
  const last = frames.length - 1, f = frames[Math.min(i, last)]
  const still = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  const restart = (set: (v: number) => void) => (v: number) => { set(v); setI(0); setPlaying(false) }
  useEffect(() => {
    if (!playing) return
    if (i >= last) { setPlaying(false); return }
    const t = setTimeout(() => setI(i + 1), ms)
    return () => clearTimeout(t)
  }, [playing, i, last, ms])
  // A run that reaches the last frame has converged: one quiet resolution, once per run.
  const converged = i >= last
  const announced = useRef(converged)
  useEffect(() => {
    if (converged && !announced.current) { announced.current = true; audio.playSfx('complete') }
    if (!converged) announced.current = false
  }, [converged])
  useEffect(() => {
    if (!box.current || typeof IntersectionObserver === 'undefined') return
    const o = new IntersectionObserver(([e]) => { if (!e.isIntersecting) setPlaying(false) })
    o.observe(box.current)
    return () => o.disconnect()
  }, [])
  const mx = Math.max(...raw.map(r => r[0]), spend) * 1.05, my = Math.max(...raw.map(r => r[1]), visits) * 1.05
  const px = (v: number) => 8 + (v / mx) * 108, py = (v: number) => 110 - (v / my) * 104
  const move = still ? undefined : `transform ${Math.min(ms * 0.7, 600)}ms ease`
  const at = (p: number[]) => ({ transform: `translate(${px(p[0])}px, ${py(p[1])}px)`, transition: move })
  const says = f.phase === 'start' ? `${k} centroids start on randomly chosen customers. No one has a segment yet.`
    : f.phase === 'move' ? 'Move: each centroid travels to the average of its own customers.'
    : i === last ? 'Assign: nobody changed segment, so k-means has converged.'
    : `Assign: each customer joins the nearest centroid. ${f.changed} changed segment.`
  return <Lab title="Customer segmentation studio" intro="Watch k-means sort customers: assign each to the nearest centroid, move the centroids, repeat."
    math={<div>J = Σ ‖z − μ_segment‖², where z = (x − mean) / sd</div>}
    note="Synthetic customers generated in your browser, not real data. J is measured in standardised units."
    controls={<><Slider label="Segments k" v={k} set={restart(setK)} min={2} max={5} /><Slider label="Data spread" v={spread} set={restart(setSpread)} min={0.5} max={2} step={0.1} /><Slider label="Starting seed" v={seed} set={restart(setSeed)} min={1} max={20} /><Slider label="Step duration (ms)" v={ms} set={setMs} min={300} max={2000} step={100} />
      <Slider label="New customer spend" v={spend} set={setSpend} min={0} max={200} /><Slider label="New customer visits" v={visits} set={setVisits} min={0} max={20} />
      <div className="flex flex-wrap gap-2">
        <button className={btn} style={line} onClick={() => { if (i >= last) setI(0); setPlaying(!playing) }}>{playing ? 'Pause' : 'Play'}</button>
        <button className={btn} style={line} disabled={i >= last} onClick={() => { setPlaying(false); setI(i + 1) }}>Next step</button>
        <button className={btn} style={line} onClick={() => { setPlaying(false); setI(0) }}>Reset</button>
      </div></>}>
    <div ref={box}>
      <svg viewBox="0 0 120 120" className="w-full h-auto rounded-xl border" role="img" aria-label={says}>
        {f.labels && raw.map((r, n) => <line key={n} x1={px(r[0])} y1={py(r[1])} x2={px(f.cents[f.labels![n]][0])} y2={py(f.cents[f.labels![n]][1])} stroke={C[f.labels![n]]} strokeWidth="0.2" opacity="0.3" />)}
        {raw.map((r, n) => <circle key={n} cx={px(r[0])} cy={py(r[1])} r="1" fill={f.labels ? C[f.labels[n]] : 'var(--muted)'} />)}
        {f.cents.map((c, n) => <g key={n} style={at(c)}><circle r="3.2" fill={C[n]} stroke="var(--text)" strokeWidth="0.6" /><text y="1.3" fontSize="3.6" textAnchor="middle" fill="#000">{n + 1}</text></g>)}
        {i >= last && <rect x="-2" y="-2" width="4" height="4" transform={`translate(${px(spend)} ${py(visits)}) rotate(45)`} fill={C[model.assign([spend, visits])]} stroke="var(--text)" strokeWidth="0.5" />}
        <text x="62" y="118" fontSize="4" textAnchor="middle" fill="var(--muted)">spend</text>
        <text x="4" y="58" fontSize="4" textAnchor="middle" transform="rotate(-90 4 58)" fill="var(--muted)">visits</text>
      </svg>
    </div>
    <p className="text-sm mt-3" aria-live="polite">{says}</p>
    {i >= last && <p className="text-sm">The diamond (new customer) joins segment {model.assign([spend, visits]) + 1}.</p>}
    <div className="grid grid-cols-2 gap-3 mt-3"><Stat k="Iteration" v={f.iter} /><Stat k="Inertia J" v={f.inertia === null ? '—' : formatNumber(f.inertia, 5)} /></div>
    <ul className="mt-3 text-sm">{f.cents.map((c, n) => <li key={n}><span style={{ color: C[n] }}>●</span> Segment {n + 1}: {f.labels ? f.labels.filter(l => l === n).length : 0} customers, centre at spend {formatNumber(c[0], 3)}, visits {formatNumber(c[1], 3)}</li>)}</ul>
  </Lab>
}

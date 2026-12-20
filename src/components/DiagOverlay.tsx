import { useEffect, useState } from 'react'
import { diagCounters, diagEvents, diagReport, subscribeDiag } from '../state/diagnostics'
import { getQuality } from '../state/quality'
import { getGoverned } from '../state/governor'
/** Opt-in (?diag=1) live panel: fps, tier, pixel ratio, recent events, and a button that copies a full JSON report to send to the developer. */
export default function DiagOverlay() {
  const [, tick] = useState(0), [copied, setCopied] = useState(false)
  useEffect(() => { const u = subscribeDiag(() => tick(n => n + 1)), i = window.setInterval(() => tick(n => n + 1), 1000); return () => { u(); window.clearInterval(i) } }, [])
  const c = diagCounters(), q = getQuality(), g = getGoverned(), ev = diagEvents().slice(-6)
  const copy = async () => { const txt = JSON.stringify(diagReport(), null, 1); try { await navigator.clipboard.writeText(txt) } catch { window.prompt('Copy this report', txt) } setCopied(true); window.setTimeout(() => setCopied(false), 1500) }
  return (
    <div className="absolute left-2 bottom-2 z-40 max-w-[min(30rem,calc(100vw-1rem))] rounded p-2 text-[10px] leading-snug font-mono pointer-events-auto" style={{ background: 'rgba(0,0,0,.78)', border: '1px solid rgba(160,185,210,.25)', color: '#cfe3f5' }}>
      <div>fps {c.fps ?? '–'} · tier {q.tier}{q.manual ? ' (manual)' : ''} · dpr {g.dpr}/{g.ceiling} · calls {c.drawCalls ?? '–'} · pts {c.points ?? '–'} · geo {c.geometries ?? '–'} · tex {c.textures ?? '–'} · resizes {c['canvas-resize'] ?? 0} · losses {q.losses}</div>
      <div className="truncate" title={q.renderer}>gpu {q.renderer}</div>
      {ev.map((e, i) => <div key={i} className="truncate opacity-80">{(e.t / 1000).toFixed(1)}s {e.k} {JSON.stringify({ ...e, t: undefined, k: undefined }).slice(0, 110)}</div>)}
      <button className="mt-1 underline" onClick={copy}>{copied ? 'Copied ✓' : 'Copy full report'}</button>
    </div>
  )
}

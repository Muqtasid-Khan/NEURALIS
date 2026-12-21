import { REQUIREMENTS } from '../data/requirements'
import { GALAXIES } from '../data/universe'
import { CONTENT_STATUS } from '../content/registry'
export default function Readiness() {
  return (
    <section className="max-w-5xl mx-auto px-6 py-12">
      <h1 className="font-display text-4xl mb-2">Competition readiness</h1>
      <p className="mb-6" style={{color:'var(--muted)'}}>An item is counted only after it is implemented and its test passes.</p>
      <div className="overflow-x-auto"><table className="w-full text-left text-sm">
        <thead><tr style={{color:'var(--muted)'}}><th className="py-2">Requirement</th><th>Target</th><th>Done</th><th>Status</th><th>Phase</th><th>Evidence</th></tr></thead>
        <tbody>{REQUIREMENTS.map(q => (
          <tr key={q.id} className="border-t" style={{borderColor:'var(--line)'}}>
            <td className="py-2">{q.name}</td><td>{q.target}</td><td>{q.implemented}</td><td>{q.status}</td><td>{q.phase}</td><td>{q.evidence}</td>
          </tr>))}</tbody>
      </table></div>
      <PlanetChecklist />
    </section>
  )
}

// Live per-planet checklist. 'complete' is allowed only when src/content/audit.ts agrees (enforced by tests); an interface or lab alone never counts.
function PlanetChecklist() {
  const all = GALAXIES.flatMap(g => g.planets), done = all.filter(p => CONTENT_STATUS[p.id] === 'complete').length, part = all.filter(p => CONTENT_STATUS[p.id] === 'partial').length
  return (
    <div className="mt-14">
      <h2 className="font-display text-3xl mb-1">Urdu knowledge checklist — {all.length} planets</h2>
      <p className="mb-4" style={{color:'var(--muted)'}}>Complete: <b>{done}</b> · Partial: <b>{part}</b> · Pending: <b>{all.length - done - part}</b>. A planet is complete only when its Urdu content passes the audit (chapters, equations, tables, charts, solved examples, quiz, exercises).</p>
      {GALAXIES.map(g => (
        <details key={g.id} className="mb-2 border rounded px-3 py-2" style={{borderColor:'var(--line)'}} open={g.planets.some(p => CONTENT_STATUS[p.id])}>
          <summary className="cursor-pointer"><span style={{color:g.color}}>{g.title}</span> — {g.planets.filter(p => CONTENT_STATUS[p.id] === 'complete').length}/{g.planets.length} complete</summary>
          <ul className="mt-2 text-sm grid sm:grid-cols-2 gap-x-6">{g.planets.map(p => { const st = CONTENT_STATUS[p.id] ?? 'pending'
            return <li key={p.id} className="flex justify-between gap-3 py-1 border-t" style={{borderColor:'var(--line)'}}><span>{p.title}{p.lab ? ' · lab' : ''}</span><span className="font-mono" style={{color: st === 'complete' ? '#48D6C1' : st === 'partial' ? '#E8B45B' : 'var(--muted)'}}>{st}</span></li> })}</ul>
        </details>))}
    </div>)
}

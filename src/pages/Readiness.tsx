import { REQUIREMENTS } from '../data/requirements'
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
    </section>
  )
}

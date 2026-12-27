import { Link } from 'react-router-dom'
import { GALAXIES } from '../../data/universe'
import { PREREQS, leadsTo } from '../../data/pathways'
const INDEX = new Map(GALAXIES.flatMap(g => g.planets.map(p => [p.id, { name: p.title, to: `/galaxy/${g.id}/${p.id}` }] as const)))
export default function LearningPath({ id }: { id: string }) {
  const row = (label: string, ids: string[], none: string) => <p style={{ margin: '6px 0' }}><strong>{label}: </strong>{ids.length ? ids.map((x, i) => <span key={x}>{i ? ', ' : ''}<Link className="underline" to={INDEX.get(x)!.to}>{INDEX.get(x)!.name}</Link></span>) : none}</p>
  return <section style={{ maxWidth: 960, margin: '24px auto', padding: '0 16px' }}><h2>Prerequisites and next planets</h2>{row('Study first', PREREQS[id] ?? [], 'no listed prerequisite')}{row('Leads to', leadsTo(id), 'no listed follow-on')}</section>
}

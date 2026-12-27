import { Link } from 'react-router-dom'
import { GALAXIES } from '../../data/universe'
import { PREREQS, leadsTo } from '../../data/pathways'
const INDEX = new Map(GALAXIES.flatMap(g => g.planets.map(p => [p.id, { name: p.title, to: `/galaxy/${g.id}/${p.id}` }] as const)))
export default function LearningPath({ id }: { id: string }) {
  const row = (label: string, hint: string, ids: string[], none: string) => <div className="ns-path-row">
    <div><span className="ns-bar-label">{label}</span><p>{hint}</p></div>
    <div className="ns-path-links">{ids.length ? ids.map(x => <Link key={x} to={INDEX.get(x)!.to}>{INDEX.get(x)!.name}<span aria-hidden="true">↗</span></Link>) : <em>{none}</em>}</div>
  </div>
  return <section className="ns-path" aria-label="Prerequisites and follow-on planets">
    <div className="ns-path-head"><span className="ns-overline">CURRICULUM MAP</span><h2>Prerequisites &amp; next planets</h2></div>
    {row('Study first', 'Concepts worth securing before this planet.', PREREQS[id] ?? [], 'No listed prerequisite.')}
    {row('Leads to', 'Planets that build directly on this one.', leadsTo(id), 'No listed follow-on yet.')}
  </section>
}

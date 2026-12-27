import { writeFileSync } from 'node:fs'
import { GALAXIES, planetPath } from '../src/data/universe'
const rows = GALAXIES.flatMap(g => g.planets.map(p => ({ gid: g.id, pid: p.id, title: p.title, galaxy: g.title, lab: Boolean(p.lab), path: planetPath(g.id, p.id) })))
writeFileSync('scripts/routes.json', JSON.stringify(rows, null, 2))
console.log('routes', rows.length)

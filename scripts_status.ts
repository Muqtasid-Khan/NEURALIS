import { GALAXIES } from './src/data/universe'
import { CONTENT_STATUS } from './src/content/registry'
let out = '# Urdu knowledge checklist (generated)\n\nRegenerate: `npx vite-node scripts_status.ts > docs/URDU_CONTENT_STATUS.md`\n\n'
const all = GALAXIES.flatMap(g => g.planets), c = all.filter(p => CONTENT_STATUS[p.id] === 'complete').length
out += `Complete **${c}** / ${all.length}. Partial ${all.filter(p => CONTENT_STATUS[p.id] === 'partial').length}. Pending ${all.length - c - all.filter(p => CONTENT_STATUS[p.id] === 'partial').length}.\n\n`
for (const g of GALAXIES) { out += `## ${g.n}. ${g.title}\n\n| Planet | Existing lab | Urdu content |\n|---|---|---|\n`; for (const p of g.planets) out += `| ${p.title} (\`${p.id}\`) | ${p.lab ? 'yes' : 'no'} | ${CONTENT_STATUS[p.id] ?? 'pending'} |\n`; out += '\n' }
console.log(out)

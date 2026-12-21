import { GALAXIES } from './src/data/universe'
import { CONTENT_STATUS } from './src/content/registry'
let out = '# Neuralis learning-content checklist\n\nRegenerate: `npx vite-node scripts_status.ts > docs/CONTENT_STATUS.md`\n\n'
const all = GALAXIES.flatMap(g => g.planets), c = all.filter(p => CONTENT_STATUS[p.id] === 'complete').length, partial = all.filter(p => CONTENT_STATUS[p.id] === 'partial').length
out += `Complete **${c}** / ${all.length}. Partial ${partial}. Pending ${all.length-c-partial}.\n\n`
for (const g of GALAXIES) { out += `## ${g.n}. ${g.title}\n\n| Planet | Existing lab | Learning content |\n|---|---|---|\n`; for (const p of g.planets) out += `| ${p.title} (${p.id}) | ${p.lab ? 'yes' : 'no'} | ${CONTENT_STATUS[p.id] ?? 'pending'} |\n`; out += '\n' }
console.log(out)

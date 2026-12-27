import { writeFileSync } from 'node:fs'
import { GUIDES } from '../src/content/registry'
import { audit } from '../src/content/audit'
import { GALAXIES } from '../src/data/universe'
import { LABS } from '../src/pages/labs'
import { questionsOf } from '../src/content/questions'

const rows: any[] = []
for (const g of GALAXIES) for (const p of g.planets) {
  const loader = GUIDES[p.id]?.en
  if (!loader) { rows.push({ id: p.id, title: p.title, galaxy: g.title, guide: false }); continue }
  const c = (await loader()).default
  const hasLab = Boolean(p.lab && LABS[p.lab])
  const m = audit(c, hasLab)
  const qs = questionsOf(c)
  let refs: string[] = []
  const walk = (bs: any[]) => bs.forEach(b => { if (b.t === 'refs') refs.push(...b.items); if (b.t === 'details') walk(b.blocks) })
  c.chapters.forEach((ch: any) => walk(ch.blocks))
  rows.push({ id: p.id, title: p.title, galaxy: g.title, guide: true, lab: hasLab, labKey: p.lab ?? null, chapters: c.chapters.length, eq: m.eq, tables: m.tables, charts: m.charts, examples: m.examples, quiz: m.quiz, exercises: m.exercises, code: m.code, words: m.words, kinds: m.kinds, problems: m.problems, questions: qs.length, choice: qs.filter(q => q.type === 'choice').length, numeric: qs.filter(q => q.value !== undefined).length, refs: refs.length, refsUnverified: refs.filter(r => /not verified|unverified/i.test(r)).length, refsList: refs, complete: m.problems.length === 0 && ['fundamentals','concepts','math','advanced','applications','practice'].every(k => m.kinds.includes(k as any)) })
}
writeFileSync('scripts/planet_audit_raw.json', JSON.stringify(rows, null, 2))
console.log('rows', rows.length, 'guides', rows.filter(r => r.guide).length, 'labs', rows.filter(r => r.lab).length)
console.log('total refs', rows.reduce((s, r) => s + (r.refs ?? 0), 0), 'unverified marked', rows.reduce((s, r) => s + (r.refsUnverified ?? 0), 0), 'zero refs', rows.filter(r => r.guide && !r.refs).map(r => r.id))
console.log('no lab guides', rows.filter(r => r.guide && !r.lab).map(r => r.id).join(', '))
console.log('lowest words', rows.filter(r => r.guide).sort((a, b) => a.words - b.words).slice(0, 30).map(r => `${r.id}:${r.words}w/${r.eq}e/${r.examples}x/${r.quiz}q/${r.exercises}ex/${r.refs}r`).join('\n'))
console.log('problems', rows.filter(r => r.problems?.length).map(r => `${r.id}: ${r.problems.join('; ')}`).join('\n'))

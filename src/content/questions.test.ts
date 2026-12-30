import { expect, it } from 'vitest'
import { questionsOf, sheet } from './questions'
import { GUIDES } from './registry'
import { PREREQS, leadsTo } from '../data/pathways'
import { GALAXIES } from '../data/universe'
const all = GALAXIES.flatMap(g => g.planets.map(p => p.id))
it('maps all 100 planets with real ids and no cycles', () => { expect(Object.keys(PREREQS).sort()).toEqual([...all].sort()); const seen = new Set<string>(), stack = new Set<string>(); const visit = (i: string) => { expect(PREREQS[i], i).toBeDefined(); expect(stack.has(i), 'cycle at ' + i).toBe(false); if (seen.has(i)) return; stack.add(i); PREREQS[i].forEach(visit); stack.delete(i); seen.add(i) }; all.forEach(visit); expect(leadsTo('bayes')).toContain('naive-bayes') })
it('builds a valid, unique question bank from every guide', async () => { const ids = new Set<string>(); let choice = 0, first = 0; for (const [id, g] of Object.entries(GUIDES)) { const qs = questionsOf((await g.en()).default); expect(qs.length, id).toBeGreaterThan(0); for (const q of qs) { expect(ids.has(q.id)).toBe(false); ids.add(q.id); expect(q.answer.length).toBeGreaterThan(0); if (q.type === 'choice') { choice++; if (q.correct === 0) first++; expect(q.options[q.correct]).toBe(q.answer); expect(new Set(q.options).size).toBe(q.options.length) } } } expect(first / choice).toBeLessThan(0.55) }, 30000)
it('keeps answers out of the question sheet', async () => { const qs = questionsOf((await GUIDES.optimization.en()).default); expect(sheet('x', qs, false)).not.toContain('Answer:'); expect(sheet('x', qs, true)).toContain('Answer:') })

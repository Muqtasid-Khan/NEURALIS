import { describe, it, expect } from 'vitest'
import { GUIDES } from './registry'
import { questionsOf } from './questions'
import { isRight, saveResult, loadResults, clearResults } from './progress'
describe('assessment planets', () => {
  for (const id of ["mcq", "numerical", "algorithm-questions", "math-challenges", "quizzes", "feedback", "viva", "progress"]) it(id + ' has valid gradable questions', async () => {
    const qs = questionsOf((await GUIDES[id].en()).default)
    expect(qs.some(q => q.type === 'choice')).toBe(true)
    for (const q of qs) if (q.type === 'choice') expect(q.options[q.correct]).toBe(q.answer)
  })
  it('grades numbers within tolerance', () => {
    expect(isRight('0.154', 0.1538)).toBe(true); expect(isRight('0.16', 0.1538)).toBe(false); expect(isRight('', 0)).toBe(false)
  })
  it('saves, reloads and clears results', () => {
    const m = new Map<string, string>()
    const s = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v) }, removeItem: (k: string) => { m.delete(k) } }
    saveResult('mcq', { score: 3, total: 5 }, s); expect(loadResults(s).mcq).toEqual({ score: 3, total: 5 })
    clearResults(s); expect(loadResults(s)).toEqual({})
  })
})

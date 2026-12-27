import type { Block, PlanetContent } from './types'
export interface Question { id: string; type: 'choice' | 'written'; level: string; text: string; options: string[]; correct: number; answer: string; why: string; value?: number; tol?: number; relTol?: number }
/** Stable order derived from the question id, so the answer is not always in the same position. */
function order(id: string, n: number) {
  let h = 2166136261; for (const ch of id) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0
  const a = Array.from({ length: n }, (_, i) => i)
  for (let i = n - 1; i > 0; i--) { h = Math.imul(h ^ (h >>> 13), 1540483477) >>> 0; const j = h % (i + 1); [a[i], a[j]] = [a[j], a[i]] }
  return a
}
export function questionsOf(c: PlanetContent): Question[] {
  const out: Question[] = []
  const walk = (blocks: Block[]) => blocks.forEach(b => {
    if (b.t === 'quiz') b.items.forEach(q => { const id = `${c.id}-${out.length + 1}`, o = order(id, q.options.length); out.push({ id, type: 'choice', level: 'concept', text: q.q, options: o.map(i => q.options[i]), correct: o.indexOf(q.correct), answer: q.options[q.correct], why: q.why }) })
    else if (b.t === 'exercises') b.items.forEach(e => out.push({ id: `${c.id}-${out.length + 1}`, type: 'written', level: e.level, text: e.q, options: [], correct: -1, answer: e.answer, why: '', value: e.value, tol: e.tol, relTol: e.relTol }))
    else if (b.t === 'details') walk(b.blocks)
  })
  c.chapters.forEach(ch => walk(ch.blocks))
  return out
}
export const sheet = (title: string, qs: Question[], answers: boolean) => [`NOESITARA: ${title} ${answers ? 'answer sheet' : 'question sheet'}`, ...qs.map((q, i) => [`${i + 1}. [${q.level}] ${q.text}`, ...q.options.map((o, k) => `   (${'abcdefgh'[k]}) ${o}`), answers ? `Answer: ${q.answer}${q.why ? `. ${q.why}` : ''}` : ''].filter(Boolean).join('\n'))].join('\n\n')

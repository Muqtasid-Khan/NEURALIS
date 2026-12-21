// Objective completeness metrics. Content quality is language-neutral: English is the default, Urdu translations are optional.
import type { Block, PlanetContent, ChapterKind } from './types'
export interface Metrics { eq: number; tables: number; charts: number; examples: number; quiz: number; exercises: number; code: number; words: number; kinds: ChapterKind[]; lab: boolean; problems: string[] }
const words = (s: string) => s.replace(/\$[^$]*\$/g, ' ').split(/\s+/).filter(w => /[\p{L}\p{N}]/u.test(w)).length
const walk = (bs: Block[], f: (b: Block) => void) => bs.forEach(b => { f(b); if (b.t === 'details') walk(b.blocks, f) })
export function audit(c: PlanetContent, hasLab: boolean): Metrics {
  const m: Metrics = { eq: 0, tables: 0, charts: 0, examples: 0, quiz: 0, exercises: 0, code: 0, words: words(c.intro), kinds: [], lab: false, problems: [] }
  const mathOk = (s: string, where: string) => { if ((s.match(/\$/g) ?? []).length % 2) m.problems.push('unbalanced $ in ' + where) }
  if (!c.title && !c.titleUr) m.problems.push('missing planet title')
  if (!c.subtitle && !c.subtitleUr) m.problems.push('missing planet subtitle')
  c.chapters.forEach(ch => { if (!m.kinds.includes(ch.kind)) m.kinds.push(ch.kind)
    walk(ch.blocks, b => {
      switch (b.t) {
        case 'p': m.words += words(b.text); mathOk(b.text, ch.id); break
        case 'note': case 'def': m.words += words(b.text); mathOk(b.text, ch.id); break
        case 'h3': m.words += words(b.text); break
        case 'list': b.items.forEach(i => { m.words += words(i); mathOk(i, ch.id) }); break
        case 'eq': m.eq++; break
        case 'table': m.tables++; m.words += b.caption ? words(b.caption) : 0; m.words += b.head.reduce((s,x)=>s+words(x),0); m.words += b.rows.flat().reduce((s, x) => s + words(x), 0)
          if (!b.rows.length || b.rows.some(r => r.length !== b.head.length)) m.problems.push('ragged table in ' + ch.id); break
        case 'chart': { m.charts++; m.words += words(b.chart.title) + words(b.chart.caption)
          const sr = b.chart.series ?? b.chart.build?.(Object.fromEntries((b.chart.params ?? []).map(p => [p.id, p.init]))) ?? []
          if (!sr.length || sr.some(s => !s.pts.length || s.pts.some(p => !isFinite(p[0]) || !isFinite(p[1])))) m.problems.push('bad chart data in ' + ch.id)
          if (!b.chart.title || !b.chart.xLabel || !b.chart.yLabel || !b.chart.caption) m.problems.push('chart missing title/labels/caption in ' + ch.id); break }
        case 'example': m.examples++; m.words += words(b.title) + words(b.problem) + b.given.reduce((s,x)=>s+words(x),0) + b.steps.reduce((s, x) => s + words(x), 0) + words(b.answer) + words(b.interpretation)
          if (!b.steps.length || !b.answer || !b.interpretation || !b.given.length) m.problems.push('incomplete example in ' + ch.id); break
        case 'code': m.code++; if (b.caption) m.words += words(b.caption); break
        case 'quiz': b.items.forEach(q => { m.quiz++; m.words += words(q.q) + q.options.reduce((s,x)=>s+words(x),0) + words(q.why)
          if (q.correct < 0 || q.correct >= q.options.length || q.options.length < 3 || !q.why) m.problems.push('bad quiz item in ' + ch.id) }); break
        case 'exercises': b.items.forEach(e => { m.exercises++; m.words += words(e.q) + words(e.answer) + (e.hint ? words(e.hint) : 0); if (!e.answer) m.problems.push('exercise without answer in ' + ch.id) }); break
        case 'lab': m.lab = true; break
        case 'refs': m.words += b.items.reduce((s,x)=>s+words(x),0); break
      }
    }) })
  if (m.lab !== hasLab) m.problems.push(hasLab ? 'planet has a lab but content has no lab chapter' : 'content embeds a lab the planet does not have')
  return m
}
export const REQUIRED_KINDS: ChapterKind[] = ['fundamentals', 'concepts', 'math', 'advanced', 'applications', 'practice']
export const THRESHOLDS = { eq: 8, tables: 4, charts: 3, examples: 4, quiz: 8, exercises: 6, words: 2500 }
export function isComplete(m: Metrics): boolean {
  return m.problems.length === 0 && REQUIRED_KINDS.every(k => m.kinds.includes(k)) && (Object.keys(THRESHOLDS) as (keyof typeof THRESHOLDS)[]).every(k => m[k] >= THRESHOLDS[k])
}

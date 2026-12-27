import type { Block, PlanetContent, Chapter } from '../types'

export const r = String.raw
export const p = (text: string): Block => ({ t: 'p', text })
export const h3 = (text: string): Block => ({ t: 'h3', text })
export const eq = (label: string, tex: string): Block => ({ t: 'eq', label, tex })
export const def = (term: string, text: string): Block => ({ t: 'def', term, text })
export const note = (kind: 'info' | 'warn' | 'proof', title: string, text: string): Block => ({ t: 'note', kind, title, text })
export const list = (items: string[], ordered = false): Block => ({ t: 'list', items, ordered })
export const table = (caption: string, head: string[], rows: string[][]): Block => ({ t: 'table', caption, head, rows })
export const example = (title: string, problem: string, given: string[], formula: string, steps: string[], answer: string, interpretation: string): Block => ({ t: 'example', title, problem, given, formula, steps, answer, interpretation })
export const code = (lang: string, code: string, caption?: string): Block => ({ t: 'code', lang, code, caption })
export const quiz = (items: { q: string; options: string[]; correct: number; why: string }[]): Block => ({ t: 'quiz', items: items.map(i => { const k = i.q.length % i.options.length, n = i.options.length; return { ...i, options: i.options.map((_, j) => i.options[(j + n - k) % n]), correct: (i.correct + k) % n } }) })
export const exercises = (items: { level: 'basic' | 'intermediate' | 'challenge'; q: string; hint?: string; answer: string; value?: number; tol?: number; relTol?: number }[]): Block => ({ t: 'exercises', items })
export const refs = (items: string[]): Block => ({ t: 'refs', items })
export const lab = (): Block => ({ t: 'lab' })
export const details = (summary: string, blocks: Block[]): Block => ({ t: 'details', summary, blocks })
export const chart = (spec: Extract<Block, { t: 'chart' }>['chart']): Block => ({ t: 'chart', chart: spec })

/** Standard deviation of a numeric list (population form, used only for synthetic data generation). */
export const sd = (v: number[]): number => { const m = v.reduce((s, x) => s + x, 0) / v.length; return Math.sqrt(v.reduce((s, x) => s + (x - m) ** 2, 0) / v.length) }
export const meanOf = (v: number[]): number => v.reduce((s, x) => s + x, 0) / v.length

/** Simple reproducible LCG so a teaching dataset can be regenerated from its seed alone. */
export function lcg(seed: number): () => number {
  let s = seed >>> 0
  return () => { s = (Math.imul(1664525, s) + 1013904223) >>> 0; return s / 4294967296 }
}
/** Box-Muller normal draw from a uniform generator. */
export function gaussGen(u: () => number): () => number {
  let spare: number | null = null
  return () => {
    if (spare !== null) { const v = spare; spare = null; return v }
    const u1 = Math.max(u(), 1e-12), u2 = u()
    const r = Math.sqrt(-2 * Math.log(u1)), th = 2 * Math.PI * u2
    spare = r * Math.sin(th); return r * Math.cos(th)
  }
}

/** Build a TeX pmatrix at runtime so row and column separators never depend on source-level backslash counting. */
export const mx = (rows: (number | string)[][]): string => '\\begin{pmatrix}' + rows.map(r => r.join('&')).join('\\\\') + '\\end{pmatrix}'

export function planet(content: Omit<PlanetContent, 'chapters' | 'language'>, chapters: Chapter[]): PlanetContent {
  return { ...content, language: 'en', chapters }
}

/** Empirical ROC vertices [FPR, TPR], one per distinct score, so tied scores give one diagonal step. */
export function rocPoints(pos: number[], neg: number[]): [number, number][] {
  const ts = [...new Set([...pos, ...neg])].sort((a, b) => b - a)
  const rate = (s: number[], t: number) => s.filter(v => v >= t).length / s.length
  return [[0, 0], ...ts.map((t): [number, number] => [rate(neg, t), rate(pos, t)])]
}

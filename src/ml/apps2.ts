import { rng, gauss } from './core'
import { fitLinear, predict, errors } from './apps'
/** Teaching demonstrations on synthetic or hand-written data. */
export function houses(n: number, noise: number, seed: number) {
  const g = rng(seed)
  return Array.from({ length: n }, () => { const x = [50 + g() * 200, 1 + Math.floor(g() * 5), g() * 40]; return { x, y: 40 + 1.2 * x[0] + 15 * x[1] - 0.8 * x[2] + noise * gauss(g) } })
}
export function houseModel(noise: number) {
  const d = houses(120, noise, 5), tr = d.slice(0, 90), te = d.slice(90), w = fitLinear(tr.map(h => h.x), tr.map(h => h.y))
  const y = te.map(h => h.y), yh = te.map(h => predict(w, h.x))
  return { w, y, yh, e: errors(y, yh) }
}
export type Doc = [label: 0 | 1, text: string]
export const CORPUS: Doc[] = [[1, 'win a free prize now'], [1, 'free money claim your prize'], [1, 'urgent offer click to win cash'], [1, 'cheap loan offer apply now'], [0, 'meeting moved to monday noon'], [0, 'please review the project report'], [0, 'lecture notes for your class'], [0, 'can we have lunch at noon']]
export const tokens = (s: string) => s.toLowerCase().match(/[a-z']+/g) ?? []
/** Multinomial Naive Bayes with additive smoothing; label 1 is spam. */
export function textNB(docs: Doc[], text: string, alpha = 1) {
  if (!(alpha > 0) || ![0, 1].every(c => docs.some(d => d[0] === c))) throw new RangeError('need alpha > 0 and both classes')
  const vocab = new Set(docs.flatMap(d => tokens(d[1]))), known = tokens(text).filter(w => vocab.has(w))
  const score = [0, 1].map(c => {
    const own = docs.filter(d => d[0] === c), words = own.flatMap(d => tokens(d[1]))
    return known.reduce((s, w) => s + Math.log((words.filter(v => v === w).length + alpha) / (words.length + alpha * vocab.size)), Math.log(own.length / docs.length))
  })
  return { spam: 1 / (1 + Math.exp(score[0] - score[1])), known }
}
export interface Row { x: number | null; y: 0 | 1 }
export function rows(spread: number, missing: number, seed: number): Row[] {
  const g = rng(seed), h = rng(seed + 1)
  return Array.from({ length: 400 }, (_, i) => { const y = (i % 2) as 0 | 1, x = (y ? 0.65 : 0.35) + spread * gauss(g); return { x: h() < missing ? null : x, y } })
}
/** The fill value comes from training rows only, so test data cannot leak into it. */
export function impute(train: Row[], test: Row[]) {
  const seen = train.flatMap(r => r.x === null ? [] : [r.x])
  if (!seen.length) throw new RangeError('no observed training values')
  const fill = seen.reduce((a, b) => a + b, 0) / seen.length
  return { fill, scores: test.map(r => r.x ?? fill), y: test.map(r => r.y) }
}
export function confusion(scores: number[], y: number[], t: number) {
  let tp = 0, fp = 0, fn = 0, tn = 0
  scores.forEach((s, i) => { if (s >= t) { if (y[i]) tp++; else fp++ } else if (y[i]) fn++; else tn++ })
  return { tp, fp, fn, tn, accuracy: (tp + tn) / y.length, precision: tp / (tp + fp), recall: tp / (tp + fn), f1: 2 * tp / (2 * tp + fp + fn) }
}
/** Probability that a random positive outranks a random negative; ties count one half. */
export function auc(scores: number[], y: number[]) {
  const pos = scores.filter((_, i) => y[i] === 1), neg = scores.filter((_, i) => y[i] === 0)
  if (!pos.length || !neg.length) throw new RangeError('AUC needs both classes')
  return pos.reduce((s, p) => s + neg.reduce((t, n) => t + (p > n ? 1 : p === n ? 0.5 : 0), 0), 0) / (pos.length * neg.length)
}

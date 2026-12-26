import { Data, rng, gauss } from './core'
import { split3 } from './evaluation'
// Soft-margin SVM dual: min ½αᵀQα − Σα, 0 ≤ α ≤ C, Σαy = 0, Q_ij = y_i y_j K(x_i,x_j). Solved by SMO (maximal violating pair).
export type Kind = 'linear' | 'poly' | 'rbf'
export const kernel = (k: Kind, g: number) => (a: number[], b: number[]) => {
  const d = a.reduce((s, v, i) => s + v * b[i], 0)
  return k === 'linear' ? d : k === 'poly' ? (g * d + 1) ** 2 : Math.exp(-g * a.reduce((s, v, i) => s + (v - b[i]) ** 2, 0))
}
export function svmFit(d: Data, C: number, k: Kind, g: number, maxIter = 20000, tol = 1e-4) {
  if (d.y.length !== d.X.length || !d.y.includes(0) || !d.y.includes(1) || d.y.some(v => v !== 0 && v !== 1) || d.X.some(p => p.length !== d.X[0].length || !p.every(Number.isFinite)))
    throw new RangeError('svmFit needs finite rows and 0/1 labels with both classes')
  if (!(C > 0) || !Number.isFinite(C) || (k !== 'linear' && !(g > 0 && Number.isFinite(g)))) throw new RangeError('svmFit needs C > 0 and gamma > 0')
  const n = d.X.length, y = d.y.map(v => (v === 1 ? 1 : -1)), K = kernel(k, g)
  const M = d.X.map(a => d.X.map(b => K(a, b))), a = Array(n).fill(0), G = Array(n).fill(-1)
  let iter = 0, gap = 0, hi = 0, lo = 0
  for (;;) {
    let i = -1, j = -1; hi = -Infinity; lo = Infinity
    for (let t = 0; t < n; t++) {
      const v = -y[t] * G[t]
      if ((y[t] > 0 ? a[t] < C : a[t] > 0) && v > hi) { hi = v; i = t }
      if ((y[t] > 0 ? a[t] > 0 : a[t] < C) && v < lo) { lo = v; j = t }
    }
    gap = hi - lo
    if (gap < tol || iter >= maxIter) break
    const eta = Math.max(M[i][i] + M[j][j] - 2 * M[i][j], 1e-12)
    const s = Math.min(gap / eta, y[i] > 0 ? C - a[i] : a[i], y[j] > 0 ? a[j] : C - a[j])
    a[i] += y[i] * s; a[j] -= y[j] * s
    for (let t = 0; t < n; t++) G[t] += y[t] * s * (M[t][i] - M[t][j])
    iter++
  }
  const free = a.map((v, t) => (v > 1e-8 && v < C - 1e-8 ? -y[t] * G[t] : null)).filter((v): v is number => v !== null)
  const b = free.length ? free.reduce((p, q) => p + q, 0) / free.length : (hi + lo) / 2
  const sv = a.map((v, t) => (v > 1e-8 ? t : -1)).filter(t => t >= 0)
  const norm2 = a.reduce((s, v, t) => s + v * y[t] * sv.reduce((q, j) => q + a[j] * y[j] * M[t][j], 0), 0)
  const f = (x: number[]) => sv.reduce((s, t) => s + a[t] * y[t] * K(d.X[t], x), b)
  return { alpha: a, b, sv, f, iter, gap, converged: gap < tol, width: norm2 > 0 ? 2 / Math.sqrt(norm2) : Infinity }
}
export function scores(f: (x: number[]) => number, d: Data) {
  let tp = 0, fp = 0, fn = 0, tn = 0
  d.X.forEach((x, i) => { const p = f(x) >= 0 ? 1 : 0; if (p) d.y[i] === 1 ? tp++ : fp++; else d.y[i] === 1 ? fn++ : tn++ })
  return { tp, fp, fn, tn, acc: (tp + tn) / d.X.length, precision: tp / (tp + fp || 1), recall: tp / (tp + fn || 1) }
}
/** Candidate kernels in deterministic tie-break order: linear, then poly, then rbf. */
export const KERNEL_ORDER: readonly Kind[] = ['linear', 'poly', 'rbf']
/**
 * Fit each candidate kernel on training data only and rank it by validation accuracy.
 * Equal validation accuracy keeps the earlier kernel in `order`, so selection is deterministic.
 */
export function selectKernel(train: Data, val: Data, C: number, g: number, order: readonly Kind[] = KERNEL_ORDER) {
  if (!Array.isArray(order) || !order.length) throw new RangeError('selectKernel needs at least one candidate kernel')
  const candidates = order.map(k => {
    const model = svmFit(train, C, k, g)
    return { k, model, val: scores(model.f, val) }
  })
  let selected = candidates[0]
  for (const c of candidates) if (c.val.acc > selected.val.acc) selected = c
  return { candidates, selected }
}
/**
 * Validation selects the kernel; the final test metrics are computed once for that selected
 * kernel. The test split is never passed to `selectKernel`.
 */
export function svmEvaluation(data: { train: Data; val: Data; test: Data }, C: number, g: number, order: readonly Kind[] = KERNEL_ORDER) {
  const selection = selectKernel(data.train, data.val, C, g, order)
  return { ...selection, test: scores(selection.selected.model.f, data.test) }
}
export function svmData(shape: 'blobs' | 'circles', noise: number, seed: number) {
  const r = rng(seed), X: number[][] = [], y: number[] = []
  for (let i = 0; i < 100; i++) {
    const c = i % 2, t = 2 * Math.PI * r(), rad = c ? 0.6 : 1.7
    X.push(shape === 'blobs' ? [(c ? 1 : -1) + noise * gauss(r), (c ? 1 : -1) + noise * gauss(r)] : [rad * Math.cos(t) + noise * gauss(r) * 0.5, rad * Math.sin(t) + noise * gauss(r) * 0.5]); y.push(c)
  }
  return split3({ X, y }, 0.2, 0.2, seed)
}

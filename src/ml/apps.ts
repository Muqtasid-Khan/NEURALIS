import { rng, gauss, kmInit, kmStep } from './core'
/** Teaching demonstrations on synthetic data. None of these is a trained production model. */
export interface Box { x: number; y: number; score: number }
export const FW = 40, FH = 24
export function scene(noise: number, seed: number) {
  const g = rng(seed), img = Array.from({ length: FH }, () => Array<number>(FW).fill(0.6))
  const fill = (x: number, y: number, w: number, h: number, v: number) => { for (let r = y; r < y + h; r++) for (let c = x; c < x + w; c++) img[r][c] = v }
  for (const [x, y] of [[3, 4], [18, 12]]) { fill(x, y, 8, 8, 0.8); fill(x + 1, y + 2, 6, 2, 0.2); fill(x + 3, y + 2, 2, 2, 0.7); fill(x + 2, y + 6, 4, 1, 0.4) }
  fill(30, 6, 8, 2, 0.2) // distractor: a dark bar with no bright bridge
  return img.map(row => row.map(v => v + noise * gauss(g)))
}
export function faceScore(img: number[][], x: number, y: number) {
  const mean = (r: number, cols: number[]) => cols.reduce((s, c) => s + img[y + r][x + c] + img[y + r + 1][x + c], 0) / (2 * cols.length)
  const all = [0, 1, 2, 3, 4, 5, 6, 7]
  return mean(4, all) - mean(2, all) + mean(2, [3, 4]) - mean(2, [1, 2, 5, 6])
}
export function iou(a: Box, b: Box, size = 8) {
  const i = Math.max(0, size - Math.abs(a.x - b.x)) * Math.max(0, size - Math.abs(a.y - b.y))
  return i / (2 * size * size - i)
}
export function detect(img: number[][], threshold: number, overlap = 0.3) {
  const found: Box[] = []
  for (let y = 0; y <= FH - 8; y++) for (let x = 0; x <= FW - 8; x++) { const score = faceScore(img, x, y); if (score >= threshold) found.push({ x, y, score }) }
  const kept: Box[] = []
  for (const b of [...found].sort((p, q) => q.score - p.score)) if (kept.every(k => iou(k, b) <= overlap)) kept.push(b)
  return { candidates: found.length, kept }
}
export function students(n: number, noise: number, seed: number) {
  const g = rng(seed)
  return Array.from({ length: n }, () => { const x = [g() * 10, 50 + g() * 50, 30 + g() * 65]; return { x, y: 5 + 3 * x[0] + 0.2 * x[1] + 0.45 * x[2] + noise * gauss(g) } })
}
/** Least squares with intercept, solving the normal equations by Gauss-Jordan elimination. */
export function fitLinear(X: number[][], y: number[]) {
  const A = X.map(r => [1, ...r]), d = A[0].length
  const M = Array.from({ length: d }, (_, i) => [...Array.from({ length: d }, (_, j) => A.reduce((s, r) => s + r[i] * r[j], 0)), A.reduce((s, r, k) => s + r[i] * y[k], 0)])
  for (let c = 0; c < d; c++) {
    let p = c; for (let r = c + 1; r < d; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r
    if (Math.abs(M[p][c]) < 1e-9) throw new RangeError('features are collinear or too few rows');
    [M[c], M[p]] = [M[p], M[c]]
    for (let r = 0; r < d; r++) if (r !== c) { const f = M[r][c] / M[c][c]; M[r] = M[r].map((v, j) => v - f * M[c][j]) }
  }
  return M.map((r, i) => r[d] / r[i])
}
export const predict = (w: number[], x: number[]) => x.reduce((s, v, i) => s + v * w[i + 1], w[0])
export function errors(actual: number[], pred: number[]) {
  const n = actual.length, m = actual.reduce((a, b) => a + b, 0) / n, sse = actual.reduce((s, v, i) => s + (v - pred[i]) ** 2, 0)
  return { mae: actual.reduce((s, v, i) => s + Math.abs(v - pred[i]), 0) / n, rmse: Math.sqrt(sse / n), r2: 1 - sse / actual.reduce((s, v) => s + (v - m) ** 2, 0) }
}
/** Synthetic customers [monthly spend, visits], clustered on standardised features. */
export function segment(k: number, spread: number, seed: number) {
  const g = rng(7), raw = Array.from({ length: 150 }, (_, i) => { const [a, b] = [[30, 3], [70, 12], [140, 5]][i % 3]; return [Math.max(0, a + spread * 10 * gauss(g)), Math.max(0, b + spread * 1.5 * gauss(g))] })
  const mean = [0, 1].map(j => raw.reduce((s, r) => s + r[j], 0) / raw.length), sd = [0, 1].map(j => Math.sqrt(raw.reduce((s, r) => s + (r[j] - mean[j]) ** 2, 0) / raw.length))
  const z = (p: number[]) => p.map((v, j) => (v - mean[j]) / sd[j]), X = raw.map(z)
  let s = kmInit(X, k, seed); for (let i = 0; i < 100 && !s.converged; i++) s = kmStep(X, s)
  const cents = s.cents.map(c => c.map((v, j) => v * sd[j] + mean[j]))
  const assign = (p: number[]) => { const q = z(p), d = s.cents.map(c => Math.hypot(c[0] - q[0], c[1] - q[1])); return d.indexOf(Math.min(...d)) }
  const describe = (c: number[]) => `${c[0] > mean[0] ? 'higher' : 'lower'} spend, ${c[1] > mean[1] ? 'more' : 'fewer'} visits than average`
  return { raw, labels: s.labels, cents, assign, describe, inertia: s.inertia }
}

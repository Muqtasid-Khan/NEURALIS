import { rng, gauss } from './core'
import { logFit, sigmoid, pca2 } from './more'
import { confusion, auc } from './apps2'
import { scene, faceScore, FW, FH } from './apps'
/** Synthetic customers: [tenure in months, support calls, monthly charge]. */
export function customers(n: number, seed: number) {
  const g = rng(seed)
  return Array.from({ length: n }, () => { const x = [g() * 72, Math.floor(g() * 9), 20 + g() * 100]; return { x, y: g() < sigmoid(-0.5 - 0.06 * x[0] + 0.6 * x[1] + 0.02 * x[2]) ? 1 : 0 } })
}
export function churnModel() {
  const d = customers(400, 4), tr = d.slice(0, 300), te = d.slice(300)
  const mean = [0, 1, 2].map(j => tr.reduce((s, r) => s + r.x[j], 0) / tr.length), sd = [0, 1, 2].map(j => Math.sqrt(tr.reduce((s, r) => s + (r.x[j] - mean[j]) ** 2, 0) / tr.length))
  const z = (x: number[]) => x.map((v, j) => (v - mean[j]) / sd[j])
  const m = logFit({ X: tr.map(r => z(r.x)), y: tr.map(r => r.y) }, 0.5, 400), scores = te.map(r => m.prob(z(r.x))), y = te.map(r => r.y)
  return { prob: (x: number[]) => m.prob(z(x)), scores, y, auc: auc(scores, y), matrix: (t: number) => confusion(scores, y, t) }
}
/** Contact when p * successRate * value exceeds the offer cost. */
export function breakEven(cost: number, value: number, success: number) {
  if (!(cost >= 0 && value > 0 && success > 0 && success <= 1)) throw new RangeError('need cost >= 0, value > 0 and 0 < success <= 1')
  return cost / (success * value)
}
export function cloud(shape: 'line' | 'ring', noise: number, seed: number) {
  const g = rng(seed)
  return Array.from({ length: 120 }, () => { const a = g() * 2 * Math.PI, u = gauss(g) * 2; return shape === 'ring' ? [2 * Math.cos(a) + noise * gauss(g), 2 * Math.sin(a) + noise * gauss(g)] : [u + noise * gauss(g), 0.6 * u + noise * gauss(g)] })
}
/** Project centred 2D points on a unit direction and report the variance kept. */
export function project(X: number[][], degrees: number) {
  const p = pca2(X), a = degrees * Math.PI / 180, v = [Math.cos(a), Math.sin(a)]
  const t = X.map(q => (q[0] - p.mean[0]) * v[0] + (q[1] - p.mean[1]) * v[1]), kept = t.reduce((s, q) => s + q * q, 0) / (X.length - 1), total = p.l1 + p.l2
  return { v, mean: p.mean, t, share: total ? kept / total : NaN, best: total ? p.l1 / total : NaN, error: total - kept }
}
export const COLS = FW - 7, ROWS = FH - 7
export function scoreMap(noise: number) {
  const img = scene(noise, 3)
  return { img, scores: Array.from({ length: COLS * ROWS }, (_, i) => faceScore(img, i % COLS, Math.floor(i / COLS))) }
}
export function windowAt(index: number) {
  if (!Number.isInteger(index) || index < 0 || index >= COLS * ROWS) throw new RangeError('window index out of range')
  return { x: index % COLS, y: Math.floor(index / COLS) }
}

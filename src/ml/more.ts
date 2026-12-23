import { Data, dist2, rng } from './core'
// Gaussian Naive Bayes: P(c|x) ∝ P(c) Π_j N(x_j; μ_cj, σ²_cj)
export function nbFit(d: Data) {
  if (!d.X.length || d.y.length !== d.X.length || d.X.some(p => p.length !== d.X[0].length || !p.every(Number.isFinite))) throw new RangeError('nbFit needs matching, finite rows')
  const cls = [...new Set(d.y)].sort(), dim = d.X[0].length
  return cls.map(c => { const R = d.X.filter((_, i) => d.y[i] === c); const mu = Array.from({ length: dim }, (_, j) => R.reduce((s, p) => s + p[j], 0) / R.length)
    const va = mu.map((m, j) => R.reduce((s, p) => s + (p[j] - m) ** 2, 0) / R.length + 1e-6); return { c, prior: R.length / d.X.length, mu, va } })
}
/** Class-wise Gaussian log-joint scores. Log space avoids multiplying many tiny densities. */
export function nbLogJoint(m: ReturnType<typeof nbFit>, x: number[]) {
  return m.map(k => Math.log(k.prior) + x.reduce((s, v, j) =>
    s - 0.5 * Math.log(2 * Math.PI * k.va[j]) - (v - k.mu[j]) ** 2 / (2 * k.va[j]), 0))
}
export function nbPosterior(m: ReturnType<typeof nbFit>, x: number[]) {
  if (m.length === 0) return []
  const lp = nbLogJoint(m, x)
  const mx = Math.max(...lp)
  const e = lp.map(v => Math.exp(v - mx))
  const z = e.reduce((a, b) => a + b, 0)
  return z > 0 && Number.isFinite(z) ? e.map(v => v / z) : e.map(() => 1 / e.length)
}
// Simple linear regression y = a x + b: closed form and gradient descent on MSE
const pairs = (x: number[], y: number[]) => { if (!x.length || x.length !== y.length || ![...x, ...y].every(Number.isFinite)) throw new RangeError('need equal-length, finite, non-empty x and y') }
export function olsFit(x: number[], y: number[]) { pairs(x, y); if (x.every(v => v === x[0])) throw new RangeError('slope is undefined for constant x'); const n = x.length, mx = x.reduce((a, b) => a + b) / n, my = y.reduce((a, b) => a + b) / n
  const a = x.reduce((s, v, i) => s + (v - mx) * (y[i] - my), 0) / x.reduce((s, v) => s + (v - mx) ** 2, 0); return { a, b: my - a * mx } }
export function gdFit(x: number[], y: number[], lr: number, steps: number) {
  pairs(x, y)
  let a = 0, b = 0
  const n = x.length
  const loss: number[] = [mse(x, y, a, b)]
  for (let t = 0; t < steps; t++) {
    let ga = 0, gb = 0
    x.forEach((v, i) => {
      const e = a * v + b - y[i]
      ga += 2 * e * v / n
      gb += 2 * e / n
    })
    a -= lr * ga
    b -= lr * gb
    // Store the objective after each update, so the last point is genuinely the final loss.
    loss.push(mse(x, y, a, b))
  }
  return { a, b, loss }
}
export const mse = (x: number[], y: number[], a: number, b: number) => x.reduce((s, v, i) => s + (a * v + b - y[i]) ** 2, 0) / x.length
export const r2 = (x: number[], y: number[], a: number, b: number) => { const my = y.reduce((p, q) => p + q) / y.length; if (y.every(v => v === y[0])) return NaN; return 1 - x.reduce((s, v, i) => s + (a * v + b - y[i]) ** 2, 0) / y.reduce((s, v) => s + (v - my) ** 2, 0) }
// Logistic regression by batch gradient descent on binary cross-entropy
export const sigmoid = (z: number) => z >= 0 ? 1 / (1 + Math.exp(-z)) : Math.exp(z) / (1 + Math.exp(z))
/** Binary cross-entropy from the logit; stable for very large |z|. */
export const logLoss = (z: number, y: number) => Math.max(z, 0) - z * y + Math.log1p(Math.exp(-Math.abs(z)))
export function logFit(d: Data, lr: number, epochs: number) {
  const n = d.X.length, dim = d.X[0]?.length ?? 0
  if (!n || !dim || d.y.length !== n || d.X.some(p => p.length !== dim || !p.every(Number.isFinite)) || d.y.some(y => y !== 0 && y !== 1))
    throw new RangeError('logFit needs matching, finite rows and 0/1 labels')
  if (!(lr > 0 && Number.isFinite(lr)) || !Number.isInteger(epochs) || epochs < 0) throw new RangeError('logFit needs lr > 0 and whole epochs >= 0')
  let w: number[] = Array(dim).fill(0), b = 0
  const score = (p: number[]) => p.reduce((s, v, j) => s + v * w[j], b)
  for (let t = 0; t < epochs; t++) { const gw = Array(dim).fill(0); let gb = 0
    d.X.forEach((p, i) => { const e = sigmoid(score(p)) - d.y[i]; p.forEach((v, j) => gw[j] += e * v / n); gb += e / n })
    w = w.map((v, j) => v - lr * gw[j]); b -= lr * gb }
  const loss = d.X.reduce((s, p, i) => s + logLoss(score(p), d.y[i]), 0) / n   // loss of the returned weights
  return { w, b, loss, prob: (p: number[]) => sigmoid(score(p)) } }
// Decision tree with Gini impurity G = 1 - Σ p_c²
const gini = (y: number[]) => { const c = new Map<number, number>(); y.forEach(v => c.set(v, (c.get(v) ?? 0) + 1)); return 1 - [...c.values()].reduce((s, v) => s + (v / y.length) ** 2, 0) }
export type Tree = { leaf: number; n: number } | { f: number; t: number; l: Tree; r: Tree }
const maj = (y: number[]) => { const c = new Map<number, number>(); y.forEach(v => c.set(v, (c.get(v) ?? 0) + 1)); return [...c.entries()].sort((a, b) => b[1] - a[1])[0][0] }
export function treeFit(X: number[][], y: number[], depth: number, feats?: () => number[]): Tree {
  if (!y.length || X.length !== y.length || !Number.isInteger(depth) || depth < 0 || X.some(p => p.length !== X[0].length || !p.every(Number.isFinite))) throw new RangeError('treeFit needs finite, matching data and a whole depth >= 0')
  if (depth === 0 || gini(y) === 0 || y.length < 2) return { leaf: maj(y), n: y.length }
  let best = { g: gini(y), f: -1, t: 0 }
  for (const f of feats ? feats() : X[0].map((_, i) => i)) { const v = [...new Set(X.map(p => p[f]))].sort((a, b) => a - b)
    for (let k = 0; k < v.length - 1; k++) { const t = (v[k] + v[k + 1]) / 2, L = y.filter((_, i) => X[i][f] <= t), R = y.filter((_, i) => X[i][f] > t)
      const g = (L.length * gini(L) + R.length * gini(R)) / y.length; if (g < best.g - 1e-12) best = { g, f, t } } }
  if (best.f < 0) return { leaf: maj(y), n: y.length }
  const li = X.map((p, i) => p[best.f] <= best.t ? i : -1).filter(i => i >= 0), ri = X.map((p, i) => p[best.f] > best.t ? i : -1).filter(i => i >= 0)
  return { f: best.f, t: best.t, l: treeFit(li.map(i => X[i]), li.map(i => y[i]), depth - 1, feats), r: treeFit(ri.map(i => X[i]), ri.map(i => y[i]), depth - 1, feats) }
}
export const treePredict = (t: Tree, x: number[]): number => 'leaf' in t ? t.leaf : treePredict(x[t.f] <= t.t ? t.l : t.r, x)
export const leaves = (t: Tree): number => 'leaf' in t ? 1 : leaves(t.l) + leaves(t.r)
// PCA in 2D: eigen-decomposition of the covariance matrix (closed form)
export function pca2(X: number[][]) {
  if (X.length < 2 || X.some(p => p.length !== 2 || !p.every(Number.isFinite))) throw new RangeError('pca2 needs at least two finite 2D rows')
  const n = X.length, m = [0, 1].map(j => X.reduce((s, p) => s + p[j], 0) / n)
  const c = (i: number, j: number) => X.reduce((s, p) => s + (p[i] - m[i]) * (p[j] - m[j]), 0) / (n - 1)
  const a = c(0, 0), b = c(0, 1), d = c(1, 1), tr = a + d, disc = Math.sqrt(Math.max(0, tr * tr / 4 - (a * d - b * b)))
  const l1 = tr / 2 + disc, l2 = tr / 2 - disc; let v = Math.abs(b) > 1e-12 * (a + d) ? [l1 - d, b] : (a >= d ? [1, 0] : [0, 1]); const nv = Math.hypot(v[0], v[1]); v = [v[0] / nv, v[1] / nv]
  return { mean: m, l1, l2, v1: v, v2: [-v[1], v[0]], cov: [a, b, d] } }
export { dist2 }

// Random forest: each tree sees a bootstrap sample and one random feature per split; prediction is the majority vote.
export function forestFit(d: Data, trees: number, depth: number, seed: number): Tree[] {
  if (!Number.isInteger(trees) || trees < 1 || !d.X.length || d.y.length !== d.X.length || d.y.some(v => v !== 0 && v !== 1)) throw new RangeError('forestFit needs trees >= 1, matching data and 0/1 labels')
  const r = rng(seed), n = d.X.length, p = d.X[0].length
  return Array.from({ length: trees }, () => {
    const ids = Array.from({ length: n }, () => Math.floor(r() * n))
    return treeFit(ids.map(i => d.X[i]), ids.map(i => d.y[i]), depth, () => [Math.floor(r() * p)])
  })
}
/** Fraction of trees voting for class 1 (binary labels 0/1). */
export const forestVote = (f: Tree[], x: number[]) => f.reduce((s, t) => s + treePredict(t, x), 0) / f.length

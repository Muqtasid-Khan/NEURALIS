import { rng, gauss } from './core'

export type V = number[]
export const dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]

/** Seeded synthetic data: three features sharing one factor (pairwise correlation rho before noise). */
export function cloud(n: number, rho: number, noise: number, seed = 4): V[] {
  const g = rng(seed)
  return Array.from({ length: n }, () => {
    const z = gauss(g), own = [gauss(g), gauss(g), gauss(g)], extra = [gauss(g), gauss(g), gauss(g)]
    return [3, 2, 1.5].map((sd, j) => [6, 4, 2][j] + sd * (Math.sqrt(rho) * z + Math.sqrt(1 - rho) * own[j]) + noise * extra[j])
  })
}

/** Jacobi rotations for a symmetric 3×3 matrix; eigenpairs sorted by eigenvalue, largest entry of each vector positive. */
export function eigenSym3(m: number[][]) {
  const a = m.map(r => [...r]), v = [[1, 0, 0], [0, 1, 0], [0, 0, 1]]
  for (let it = 0; it < 60; it++) {
    const [p, q] = [[0, 1], [0, 2], [1, 2]].sort((x, y) => Math.abs(a[y[0]][y[1]]) - Math.abs(a[x[0]][x[1]]))[0]
    if (Math.abs(a[p][q]) < 1e-13) break
    const th = 0.5 * Math.atan2(2 * a[p][q], a[q][q] - a[p][p]), c = Math.cos(th), s = Math.sin(th)
    for (const M of [a, v]) for (const r of M) { const x = r[p], y = r[q]; r[p] = c * x - s * y; r[q] = s * x + c * y }
    for (let k = 0; k < 3; k++) { const x = a[p][k], y = a[q][k]; a[p][k] = c * x - s * y; a[q][k] = s * x + c * y }
  }
  return [0, 1, 2].map(j => {
    const vec = v.map(r => r[j]), big = vec.reduce((b, x) => Math.abs(x) > Math.abs(b) ? x : b, 0)
    return { value: a[j][j], vector: big < 0 ? vec.map(x => -x) : vec }
  }).sort((x, y) => y.value - x.value)
}

export function pca3(X: V[]) {
  if (!Array.isArray(X) || X.length < 2 || Array.from(X).some(r => !Array.isArray(r) || r.length !== 3 || !Array.from(r).every(Number.isFinite)))
    throw new RangeError('pca3 needs at least two finite 3D rows')
  const n = X.length, mean = [0, 1, 2].map(j => X.reduce((s, r) => s + r[j], 0) / n)
  const centred = X.map(r => r.map((x, j) => x - mean[j]))
  const cov = [0, 1, 2].map(i => [0, 1, 2].map(j => centred.reduce((s, r) => s + r[i] * r[j], 0) / (n - 1)))
  const eig = eigenSym3(cov), values = eig.map(e => Math.max(0, e.value)), vectors = eig.map(e => e.vector)
  const total = values[0] + values[1] + values[2], ratio = values.map(l => total ? l / total : 0)
  const scores = centred.map(r => vectors.map(u => dot(r, u)))
  return { mean, centred, cov, values, vectors, ratio, cumulative: ratio.map((_, i) => ratio.slice(0, i + 1).reduce((s, x) => s + x, 0)), scores }
}

/** Centred point rebuilt with weights on each component; 1,1,0 is the projection on the PC1–PC2 plane. */
export const combine = (vectors: V[], score: V, weight: V) => [0, 1, 2].map(d => vectors.reduce((s, u, j) => s + weight[j] * score[j] * u[d], 0))
export function reconstruct(p: ReturnType<typeof pca3>, k: number) {
  if (!Number.isInteger(k) || k < 0 || k > 3) throw new RangeError('reconstruct needs an integer component count between 0 and 3')
  const hat = p.scores.map(s => combine(p.vectors, s, [0, 1, 2].map(j => +(j < k))).map((x, d) => x + p.mean[d]))
  const mse = p.centred.reduce((t, r, i) => t + r.reduce((s, x, d) => s + (x + p.mean[d] - hat[i][d]) ** 2, 0), 0) / hat.length
  return { hat, mse }
}

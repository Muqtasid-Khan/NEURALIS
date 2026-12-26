// From-scratch implementations. No ML libraries.
export function rng(seed: number) { let a = seed >>> 0; return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }
export function gauss(r: () => number) { return Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r()) }
export const dist2 = (a: number[], b: number[]) => a.reduce((s, v, i) => s + (v - b[i]) ** 2, 0)

export interface Data { X: number[][]; y: number[] }
export function moons(n: number, noise: number, seed: number): Data {
  const r = rng(seed), X: number[][] = [], y: number[] = []
  for (let i = 0; i < n; i++) { const c = i % 2, t = Math.PI * r()
    X.push(c === 0 ? [Math.cos(t) + noise * gauss(r), Math.sin(t) + noise * gauss(r)] : [1 - Math.cos(t) + noise * gauss(r), 0.5 - Math.sin(t) + noise * gauss(r)]); y.push(c) }
  return { X, y }
}
export function blobs(n: number, centers: number[][], sd: number, seed: number): Data {
  const r = rng(seed), X: number[][] = [], y: number[] = []
  for (let i = 0; i < n; i++) { const c = i % centers.length; X.push(centers[c].map(m => m + sd * gauss(r))); y.push(c) }
  return { X, y }
}
export function split(d: Data, testFrac: number, seed: number) {
  const r = rng(seed), idx = d.X.map((_, i) => i)
  for (let i = idx.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]] }
  const nt = Math.round(d.X.length * testFrac), pick = (ids: number[]) => ({ X: ids.map(i => d.X[i]), y: ids.map(i => d.y[i]) })
  return { train: pick(idx.slice(nt)), test: pick(idx.slice(0, nt)) }
}

// k-Nearest Neighbours: majority vote of the k closest training points (ties go to the nearest neighbour's class)
export function knnPredict(train: Data, x: number[], k: number): number {
  if (
    !train || typeof train !== 'object' || Array.isArray(train) ||
    !Array.isArray(train.X) || !Array.isArray(train.y) || !Array.isArray(x) ||
    !Number.isInteger(k) || k < 1 || k > train.X.length ||
    train.y.length !== train.X.length ||
    !train.X.length || x.length < 1 ||
    Array.from(train.X).some(p => !Array.isArray(p) || p.length !== x.length || !Array.from(p).every(Number.isFinite)) ||
    !Array.from(x).every(Number.isFinite) ||
    !Array.from(train.y).every(Number.isFinite)
  ) throw new RangeError('knnPredict needs 1 <= k <= n, matching non-empty finite features and finite labels')
  const nb = train.X.map((p, i) => ({ d: dist2(p, x), c: train.y[i] })).sort((a, b) => a.d - b.d).slice(0, k)
  const votes = new Map<number, number>(); nb.forEach(n => votes.set(n.c, (votes.get(n.c) ?? 0) + 1))
  let best = nb[0].c, bv = 0; for (const n of nb) { const v = votes.get(n.c)!; if (v > bv) { bv = v; best = n.c } }
  return best
}
export const accuracy = (a: number[], b: number[]) => a.filter((v, i) => v === b[i]).length / a.length

// k-Means (Lloyd): assign to nearest centroid, then move centroid to the cluster mean. Minimises inertia = sum of squared distances.
export interface KState { cents: number[][]; labels: number[]; inertia: number; iter: number; converged: boolean }
const rows = (X: number[][]) => { if (!X.length || !X[0].length || X.some(p => p.length !== X[0].length || !p.every(Number.isFinite))) throw new RangeError('need non-empty, finite rows of equal length') }
export function kmInit(X: number[][], k: number, seed: number): KState {
  rows(X)
  if (!Number.isInteger(k) || k < 1 || k > X.length) throw new RangeError('need 1 <= k <= n')
  const r = rng(seed), pool = X.map((_, i) => i), cents: number[][] = []
  for (let j = 0; j < k; j++) cents.push([...X[pool.splice(Math.floor(r() * pool.length), 1)[0]]])
  return assign(X, cents, 0, false)
}
function assign(X: number[][], cents: number[][], iter: number, converged: boolean): KState {
  let inertia = 0
  const labels = X.map(p => { let b = 0, bd = Infinity; cents.forEach((c, j) => { const d = dist2(p, c); if (d < bd) { bd = d; b = j } }); inertia += bd; return b })
  return { cents, labels, inertia, iter, converged }
}
export function kmStep(X: number[][], s: KState): KState {
  rows(X); rows(s.cents)
  if (s.cents.length > X.length || s.cents[0].length !== X[0].length || s.labels.length !== X.length || s.labels.some(label => !Number.isInteger(label) || label < 0 || label >= s.cents.length)) throw new RangeError('state does not match data')
  const dim = X[0].length, k = s.cents.length
  const cents = s.cents.map((c, j) => { const m = X.filter((_, i) => s.labels[i] === j); return m.length ? Array.from({ length: dim }, (_, d) => m.reduce((t, p) => t + p[d], 0) / m.length) : c })
  const moved = cents.some((c, j) => dist2(c, s.cents[j]) > 1e-12)
  return assign(X, cents, s.iter + 1, !moved)
}

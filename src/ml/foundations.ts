// Production numeric kernels for the Batch 5-8 mathematical foundations.
// Pure arithmetic (no DOM, no framework) so it can be unit-tested and reused by labs and guides.

export type Vec = number[]
export type Mat = number[][]

// ---------- validation ----------
function assertVec(v: Vec, name: string): void {
  if (!Array.isArray(v) || v.length === 0) throw new RangeError(name + ' must be a non-empty vector')
  if (v.some(x => typeof x !== 'number' || !Number.isFinite(x))) throw new RangeError(name + ' must contain finite numbers')
}
function assertMat(A: Mat, name: string): void {
  if (!Array.isArray(A) || A.length === 0) throw new RangeError(name + ' must be a non-empty matrix')
  assertVec(A[0], name + '[0]')
  const m = A[0].length
  if (A.some(row => !Array.isArray(row) || row.length !== m)) throw new RangeError(name + ' must be rectangular')
}

// ---------- basic linear algebra ----------
export function dot(a: Vec, b: Vec): number {
  if (a.length !== b.length) throw new RangeError('dot: dimension mismatch')
  let s = 0
  for (let i = 0; i < a.length; i++) s += a[i] * b[i]
  return s
}

export type NormKind = 1 | 2 | 'inf'
export function norm(v: Vec, kind: NormKind = 2): number {
  if (kind === 1) return v.reduce((s, x) => s + Math.abs(x), 0)
  if (kind === 'inf') return v.reduce((m, x) => Math.max(m, Math.abs(x)), 0)
  return Math.sqrt(v.reduce((s, x) => s + x * x, 0))
}
export const norm1 = (v: Vec) => norm(v, 1)
export const norm2 = (v: Vec) => norm(v, 2)
export const normInf = (v: Vec) => norm(v, 'inf')

export function matVec(A: Mat, x: Vec): Vec {
  return A.map(row => {
    if (row.length !== x.length) throw new RangeError('matVec: dimension mismatch')
    return dot(row, x)
  })
}
export function matMul(A: Mat, B: Mat): Mat {
  assertMat(A, 'A'); assertMat(B, 'B')
  const m = A.length, n = A[0].length, p = B[0].length
  if (B.length !== n) throw new RangeError('matMul: inner dimensions differ')
  const C: Mat = Array.from({ length: m }, () => new Array(p).fill(0))
  for (let i = 0; i < m; i++) for (let k = 0; k < n; k++) { const a = A[i][k]; if (a === 0) continue; for (let j = 0; j < p; j++) C[i][j] += a * B[k][j] }
  return C
}
export function transpose(A: Mat): Mat {
  assertMat(A, 'A')
  return A[0].map((_, j) => A.map(row => row[j]))
}
export function identity(n: number): Mat {
  if (!Number.isInteger(n) || n < 1) throw new RangeError('identity size must be a positive integer')
  return Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)))
}
/** Invert an invertible square matrix by Gauss-Jordan elimination with partial pivoting (small p only). */
export function inverse(A: Mat): Mat {
  assertMat(A, 'A')
  const n = A.length
  if (A[0].length !== n) throw new RangeError('inverse: matrix must be square')
  const a: Mat = A.map((row, i) => [...row, ...Array.from({ length: n }, (_, j) => (i === j ? 1 : 0))])
  for (let c = 0; c < n; c++) {
    let pv = c
    for (let r = c + 1; r < n; r++) if (Math.abs(a[r][c]) > Math.abs(a[pv][c])) pv = r
    if (Math.abs(a[pv][c]) < 1e-14) throw new RangeError('inverse: singular matrix')
    if (pv !== c) { const t = a[pv]; a[pv] = a[c]; a[c] = t }
    const piv = a[c][c]
    for (let j = 0; j < 2 * n; j++) a[c][j] /= piv
    for (let r = 0; r < n; r++) if (r !== c) { const f = a[r][c]; if (f !== 0) for (let j = 0; j < 2 * n; j++) a[r][j] -= f * a[c][j] }
  }
  return a.map(row => row.slice(n))
}

// ---------- similarity and distance (vector space) ----------
/** Structural distance for data rows: qualitative values contribute 0 (equal) or 1 (different). */
export function hamming(u: (string | number)[], v: (string | number)[]): number {
  if (u.length !== v.length) throw new RangeError('hamming: dimension mismatch')
  let d = 0
  for (let i = 0; i < u.length; i++) if (u[i] !== v[i]) d++
  return d
}
export function manhattan(u: Vec, v: Vec): number {
  if (u.length !== v.length) throw new RangeError('manhattan: dimension mismatch')
  let d = 0
  for (let i = 0; i < u.length; i++) d += Math.abs(u[i] - v[i])
  return d
}
export function euclidean(u: Vec, v: Vec): number {
  if (u.length !== v.length) throw new RangeError('euclidean: dimension mismatch')
  let d = 0
  for (let i = 0; i < u.length; i++) { const t = u[i] - v[i]; d += t * t }
  return Math.sqrt(d)
}
export function chebyshev(u: Vec, v: Vec): number {
  if (u.length !== v.length) throw new RangeError('chebyshev: dimension mismatch')
  let d = 0
  for (let i = 0; i < u.length; i++) d = Math.max(d, Math.abs(u[i] - v[i]))
  return d
}
/** Minkowski distance of order p >= 1. */
export function minkowski(u: Vec, v: Vec, p = 2): number {
  if (u.length !== v.length) throw new RangeError('minkowski: dimension mismatch')
  if (!(p >= 1)) throw new RangeError('minkowski order must be >= 1')
  let d = 0
  for (let i = 0; i < u.length; i++) d += Math.pow(Math.abs(u[i] - v[i]), p)
  return Math.pow(d, 1 / p)
}
/** Cosine similarity; throws for a zero vector because the angle is undefined there. */
export function cosine(u: Vec, v: Vec): number {
  if (u.length !== v.length) throw new RangeError('cosine: dimension mismatch')
  const nu = norm2(u), nv = norm2(v)
  if (nu === 0 || nv === 0) throw new RangeError('cosine: zero vector has no angle')
  return dot(u, v) / (nu * nv)
}
/** Cosine distance 1 - cosine similarity: 0 for identical directions, 1 for orthogonal, 2 for opposite. */
export function cosineDistance(u: Vec, v: Vec): number { return 1 - cosine(u, v) }
/** Pearson correlation of two equal-length samples (centred cosine similarity). */
export function pearson(u: Vec, v: Vec): number {
  const n = u.length
  if (n !== v.length || n < 2) throw new RangeError('pearson: need two vectors of length >= 2')
  const mu = u.reduce((s, x) => s + x, 0) / n, mv = v.reduce((s, x) => s + x, 0) / n
  let sxy = 0, sxx = 0, syy = 0
  for (let i = 0; i < n; i++) { const a = u[i] - mu, b = v[i] - mv; sxy += a * b; sxx += a * a; syy += b * b }
  if (sxx === 0 || syy === 0) throw new RangeError('pearson: constant input has undefined correlation')
  return sxy / Math.sqrt(sxx * syy)
}
/** Tanimoto (Jaccard) similarity of two binary-valued vectors: |A n B| / |A u B|. */
export function tanimoto(u: Vec, v: Vec): number {
  if (u.length !== v.length) throw new RangeError('tanimoto: dimension mismatch')
  let both = 0, either = 0
  for (let i = 0; i < u.length; i++) { const a = u[i] ? 1 : 0, b = v[i] ? 1 : 0; both += a * b; either += Math.max(a, b) }
  return either === 0 ? 1 : both / either
}

// ---------- symmetric eigenproblem (cyclic Jacobi rotations) ----------
export interface SymEig { values: number[]; vectors: Vec[] } // values descending; vectors[k] is the unit eigenvector for values[k]
/**
 * Cyclic Jacobi eigen-decomposition of a real symmetric matrix.
 * Returns eigenvalues in descending order and matching orthonormal eigenvectors.
 * Robust for the dimensions met in ML (covariance matrices with d up to ~50); O(sweeps * n^3).
 */
export function jacobiEigen(A: Mat, tol = 1e-11, maxSweeps = 60): SymEig {
  assertMat(A, 'A')
  const n = A.length
  if (A[0].length !== n) throw new RangeError('jacobiEigen: matrix must be square')
  const a: Mat = A.map((row, i) => row.map((v, j) => (i === j ? v : (v + A[j][i]) / 2)))
  const v: Mat = identity(n)
  for (let sweep = 0; sweep < maxSweeps; sweep++) {
    let off = 0
    for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) off += a[p][q] * a[p][q]
    const scale = Math.max(1, Math.max(...a.flat().map(Math.abs)))
    if (Math.sqrt(off) < tol * scale) break
    for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) {
      const apq = a[p][q]
      if (Math.abs(apq) < 1e-300) continue
      const theta = (a[q][q] - a[p][p]) / (2 * apq)
      const t = (theta >= 0 ? 1 : -1) / (Math.abs(theta) + Math.sqrt(theta * theta + 1))
      const c = 1 / Math.sqrt(t * t + 1), s = t * c
      for (let k = 0; k < n; k++) { const akp = a[k][p], akq = a[k][q]; a[k][p] = c * akp - s * akq; a[k][q] = s * akp + c * akq }
      for (let k = 0; k < n; k++) { const apk = a[p][k], aqk = a[q][k]; a[p][k] = c * apk - s * aqk; a[q][k] = s * apk + c * aqk }
      for (let k = 0; k < n; k++) { const vkp = v[k][p], vkq = v[k][q]; v[k][p] = c * vkp - s * vkq; v[k][q] = s * vkp + c * vkq }
    }
  }
  const pairs = Array.from({ length: n }, (_, i) => ({ value: a[i][i], vector: v.map(row => row[i]) }))
  pairs.sort((x, y) => y.value - x.value)
  for (const p of pairs) { const k = p.vector.reduce((bi, x, j) => (Math.abs(x) > Math.abs(p.vector[bi]) ? j : bi), 0); if (p.vector[k] < 0) p.vector = p.vector.map(x => -x) }
  return { values: pairs.map(p => p.value), vectors: pairs.map(p => p.vector) }
}
/** Rebuild A = Q diag(lambda) Q^T from an eig result (columns of Q are the eigenvectors). */
export function reconstructBySpectrum(e: SymEig): Mat {
  const n = e.values.length
  const Q: Mat = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => e.vectors[j][i]))
  const L: Mat = e.values.map((x, i) => e.values.map((_, j) => (i === j ? x : 0)))
  return matMul(matMul(Q, L), transpose(Q))
}

export interface PowerResult { lambda: number; vector: Vec; iterations: number; residual: number; convergence: number[] }
/**
 * Power iteration for the dominant eigenpair of a symmetric matrix.
 * Stops when ||A v - lambda v||_2 < tol (the Rayleigh residual gives an error bound for symmetric matrices).
 */
export function powerIteration(A: Mat, opts: { start?: Vec; maxIter?: number; tol?: number } = {}): PowerResult {
  assertMat(A, 'A')
  const n = A.length
  if (A[0].length !== n) throw new RangeError('powerIteration: matrix must be square')
  const { start, maxIter = 1000, tol = 1e-10 } = opts
  let x: Vec = start ? [...start] : Array.from({ length: n }, (_, i) => (i === 0 ? 1 : 0.1))
  if (x.length !== n) throw new RangeError('powerIteration: start vector has wrong length')
  const nx = norm2(x)
  if (nx === 0) throw new RangeError('powerIteration: start vector must be non-zero')
  x = x.map(t => t / nx)
  let lambda = dot(x, matVec(A, x))
  const convergence: number[] = []
  let iterations = 0
  let residual = norm2(matVec(A, x).map((t, i) => t - lambda * x[i]))
  convergence.push(residual)
  while (residual >= tol && iterations < maxIter) {
    const y = matVec(A, x)
    const ny = norm2(y)
    if (ny === 0) break // the start vector lies in the null space: A x = 0
    x = y.map(t => t / ny)
    lambda = dot(x, matVec(A, x))
    residual = norm2(matVec(A, x).map((t, i) => t - lambda * x[i]))
    convergence.push(residual)
    iterations++
  }
  return { lambda, vector: x, iterations, residual, convergence }
}

// ---------- distribution helpers ----------
/** Lanczos log-gamma (accurate to about 15 digits for z > 0). */
export function lgamma(z: number): number {
  const g = 7
  const c = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7]
  if (z < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * z)) - lgamma(1 - z)
  z -= 1
  let x = c[0]
  for (let i = 1; i < g + 2; i++) x += c[i] / (z + i)
  const t = z + g + 0.5
  return 0.5 * Math.log(2 * Math.PI) + (z + 0.5) * Math.log(t) - t + Math.log(x)
}
function betacf(x: number, a: number, b: number): number {
  const FPMIN = 1e-300
  const qab = a + b, qap = a + 1, qam = a - 1
  let c = 1, d = 1 - qab * x / qap
  if (Math.abs(d) < FPMIN) d = FPMIN
  d = 1 / d
  let h = d
  for (let m = 1; m <= 300; m++) {
    const m2 = 2 * m
    let aa = m * (b - m) * x / ((qam + m2) * (a + m2))
    d = 1 + aa * d; if (Math.abs(d) < FPMIN) d = FPMIN
    c = 1 + aa / c; if (Math.abs(c) < FPMIN) c = FPMIN
    d = 1 / d; h *= d * c
    aa = -(a + m) * (qab + m) * x / ((a + m2) * (qap + m2))
    d = 1 + aa * d; if (Math.abs(d) < FPMIN) d = FPMIN
    c = 1 + aa / c; if (Math.abs(c) < FPMIN) c = FPMIN
    d = 1 / d; const del = d * c; h *= del
    if (Math.abs(del - 1) < 3e-16) break
  }
  return h
}
/** Regularised incomplete beta function I_x(a,b) (Lentz continued fraction, Numerical Recipes style). */
export function betainc(x: number, a: number, b: number): number {
  if (x <= 0) return 0
  if (x >= 1) return 1
  const lnBt = (z: number) => lgamma(a + b) - lgamma(a) - lgamma(b) + a * Math.log(z) + b * Math.log(1 - z)
  const bt = Math.exp(lnBt(x))
  if (x < (a + 1) / (a + b + 2)) return bt * betacf(x, a, b) / a
  return 1 - bt * betacf(1 - x, b, a) / b
}
/** Upper 5% critical value of the F(d1, d2) distribution.
 * F = (d2 y) / (d1 (1 - y)) where y ~ Beta(d1/2, d2/2). Since y ->-1 F is strictly decreasing, P(F <= c) = P(y >= d1 c / (d1 c + d2)),
 * so the 95% quantile satisfies I_{d1 c / (d1 c + d2)}(d1/2, d2/2) = 0.95 and we bisect in c.
 */
export function F05(d1: number, d2: number): number {
  if (!(d1 > 0) || !(d2 > 0)) throw new RangeError('F05: degrees of freedom must be positive')
  const target = 0.95
  let lo = 0, hi = 1
  while (betainc((d1 * hi) / (d1 * hi + d2), d1 / 2, d2 / 2) < target && hi < 1e12) hi *= 2
  for (let it = 0; it < 200; it++) {
    const mid = 0.5 * (lo + hi)
    const y = (d1 * mid) / (d1 * mid + d2)
    if (betainc(y, d1 / 2, d2 / 2) < target) lo = mid; else hi = mid
    if (hi - lo < 1e-12 * Math.max(1, hi)) break
  }
  return 0.5 * (lo + hi)
}

/**
 * Working-Hotelling simultaneous 95% confidence band for a polynomial regression curve on a grid of x values.
 * beta_hat ~ N(beta, sigma^2 (Phi^T Phi)^{-1}); the band f_hat(x) +/- sqrt(p F_{p, n-p; 0.95}) s sqrt(phi(x)^T (Phi^T Phi)^{-1} phi(x))
 * is valid simultaneously for every x (Scheffe). The pointwise band uses the 97.5% point of t with n - p df (df = 7 here).
 */
export interface BandPoint { x: number; fit: number; lo: number; hi: number; plo: number; se: number }
export function workingHotellingBand(X: Mat, y: Vec, xs: number[]): { band: BandPoint[]; sigma: number; Fcrit: number; tCrit: number; beta: Vec } {
  assertMat(X, 'X'); assertVec(y, 'y')
  const n = X.length, p = X[0].length
  if (y.length !== n || n <= p) throw new RangeError('workingHotellingBand: need more rows than parameters')
  if (p !== 2) throw new RangeError('workingHotellingBand: implemented for a straight line (p = 2)')
  const Xt = transpose(X), inv = inverse(matMul(Xt, X))
  const beta = matVec(inv, matVec(Xt, y))
  const fit = matVec(X, beta)
  const rss = y.reduce((s, yi, i) => s + (yi - fit[i]) ** 2, 0)
  const sigma = Math.sqrt(rss / (n - p))
  const Fcrit = F05(p, n - p)
  // Upper 97.5% point of Student t with n - p df: t = sqrt(d2 (1/y - 1)) for y ~ Beta(d2/2, 1/2); the two-sided tail probability is I_{d2/(d2 + t^2)}(d2/2, 1/2) = 2 * 0.025 = 0.05, bisected in t.
  const d2 = n - p
  let loT = 0, hiT = 1
  while (betainc(d2 / (d2 + hiT * hiT), d2 / 2, 0.5) > 0.05 && hiT < 1e6) hiT *= 2
  for (let it = 0; it < 200; it++) { const mid = 0.5 * (loT + hiT); if (betainc(d2 / (d2 + mid * mid), d2 / 2, 0.5) > 0.05) loT = mid; else hiT = mid; if (hiT - loT < 1e-12 * Math.max(1, hiT)) break }
  const tCrit = 0.5 * (loT + hiT)
  const band: BandPoint[] = xs.map(x => {
    const phi = [1, x]
    const f = dot(phi, beta)
    const v = dot(phi, matVec(inv, phi))
    const se = sigma * Math.sqrt(Math.max(v, 0))
    const w = Math.sqrt(p * Fcrit) * se
    return { x, fit: f, lo: f - w, hi: f + w, plo: f - tCrit * se, se }
  })
  return { band, sigma, Fcrit, tCrit, beta }
}

/** Upper 5% critical value q_{k,df;0.95} of the studentized range, from a table computed by numerical integration. */
import { Q05 } from './qtable'
export function studentizedRange05(k: number, df: number): number {
  const row = Q05[df]
  const v = row?.[k]
  if (v === undefined) throw new RangeError('studentizedRange05: no table entry for k=' + k + ', df=' + df)
  return v
}

// ---------- loss functions ----------
/**
 * Mean squared error, optionally L2-penalised: J(beta) = (1/n) sum_i (x_i^T beta - y_i)^2 + lambda ||beta||_2^2.
 * Penalising every coefficient including the intercept matches ridge regression on the design matrix X;
 * pass a design matrix without the intercept column to leave it unpenalised.
 */
export function mseLoss(X: Mat, y: Vec, beta: Vec, lambda = 0): number {
  assertMat(X, 'X'); assertVec(y, 'y')
  if (X.length !== y.length) throw new RangeError('mseLoss: X and y lengths differ')
  if (beta.length !== X[0].length) throw new RangeError('mseLoss: beta dimension mismatch')
  let s = 0
  for (let i = 0; i < X.length; i++) { const r = dot(X[i], beta) - y[i]; s += r * r }
  return s / X.length + lambda * dot(beta, beta)
}
/** Gradient of the penalised MSE above with respect to beta. */
export function mseGrad(X: Mat, y: Vec, beta: Vec, lambda = 0): Vec {
  assertMat(X, 'X'); assertVec(y, 'y')
  if (X.length !== y.length) throw new RangeError('mseGrad: X and y lengths differ')
  if (beta.length !== X[0].length) throw new RangeError('mseGrad: beta dimension mismatch')
  const g = new Array(beta.length).fill(0)
  for (let i = 0; i < X.length; i++) {
    const r = dot(X[i], beta) - y[i]
    for (let j = 0; j < beta.length; j++) g[j] += (2 / X.length) * r * X[i][j]
  }
  for (let j = 0; j < beta.length; j++) g[j] += 2 * lambda * beta[j]
  return g
}
/** Logistic sigmoid, numerically stable for large |z|. */
export function sigmoid(z: number): number {
  if (z >= 0) { const e = Math.exp(-z); return 1 / (1 + e) }
  const e = Math.exp(z); return e / (1 + e)
}
/**
 * Mean binary cross-entropy with optional L2 penalty on beta:
 * L(beta) = -(1/n) sum_i [y_i log p_i + (1 - y_i) log(1 - p_i)] + (lambda/2) ||beta||^2,  p_i = sigmoid(x_i^T beta),
 * computed as (1/n) sum_i (log(1 + exp(z_i)) - y_i z_i) so it never overflows.
 */
export function logLoss(X: Mat, y: Vec, beta: Vec, lambda = 0): number {
  assertMat(X, 'X'); assertVec(y, 'y')
  if (X.length !== y.length) throw new RangeError('logLoss: X and y lengths differ')
  if (beta.length !== X[0].length) throw new RangeError('logLoss: beta dimension mismatch')
  let s = 0
  for (let i = 0; i < X.length; i++) {
    const zi = dot(X[i], beta), yi = y[i]
    if (yi !== 0 && yi !== 1) throw new RangeError('logLoss: labels must be 0 or 1')
    const soft = zi > 0 ? zi + Math.log1p(Math.exp(-zi)) : Math.log1p(Math.exp(zi))
    s += soft - yi * zi
  }
  return s / X.length + (lambda / 2) * dot(beta, beta)
}
/** Gradient of the penalised logistic loss above. */
export function logLossGrad(X: Mat, y: Vec, beta: Vec, lambda = 0): Vec {
  assertMat(X, 'X'); assertVec(y, 'y')
  if (X.length !== y.length) throw new RangeError('logLossGrad: X and y lengths differ')
  if (beta.length !== X[0].length) throw new RangeError('logLossGrad: beta dimension mismatch')
  const g = new Array(beta.length).fill(0)
  for (let i = 0; i < X.length; i++) {
    const diff = sigmoid(dot(X[i], beta)) - y[i]
    for (let j = 0; j < beta.length; j++) g[j] += (1 / X.length) * diff * X[i][j]
  }
  for (let j = 0; j < beta.length; j++) g[j] += lambda * beta[j]
  return g
}

// ---------- gradient descent on a quadratic ----------
export interface GDStep { x: number; f: number; grad: number; alpha: number }
export interface GDQuad { a: number; b: number; c: number } // f(x) = a x^2 + b x + c, a > 0
/**
 * Exact line-search gradient descent on a 1-D quadratic f(x) = a x^2 + b x + c.
 * f'(x) = 2 a x + b, f'' = 2a =: L. One iteration from x with step alpha = 1 / (2a) gives x+ = x - f'(x)/(2a) = -b/(2a) = x*.
 */
export function gdQuadratic(f: GDQuad, x0: number, iters: number): { steps: GDStep[]; xStar: number; fStar: number } {
  if (!(f.a > 0)) throw new RangeError('gdQuadratic: a must be positive')
  if (!Number.isInteger(iters) || iters < 0) throw new RangeError('gdQuadratic: iters must be a non-negative integer')
  const xStar = -f.b / (2 * f.a), fStar = f.a * xStar * xStar + f.b * xStar + f.c
  const alpha = 1 / (2 * f.a)
  let x = x0
  const steps: GDStep[] = [{ x, f: f.a * x * x + f.b * x + f.c, grad: 2 * f.a * x + f.b, alpha }]
  for (let k = 0; k < iters; k++) { const g = 2 * f.a * x + f.b; x = x - alpha * g; steps.push({ x, f: f.a * x * x + f.b * x + f.c, grad: 2 * f.a * x + f.b, alpha }) }
  return { steps, xStar, fStar }
}
/** Constant-step gradient descent x_{k+1} = x_k - eta (2a x_k + b) on a 1-D quadratic; diverges when |1 - 2 a eta| > 1. */
export function gdConstant(f: GDQuad, x0: number, eta: number, iters: number): number[] {
  if (!Number.isInteger(iters) || iters < 0) throw new RangeError('gdConstant: iters must be a non-negative integer')
  let x = x0; const out = [x]
  for (let k = 0; k < iters; k++) { x = x - eta * (2 * f.a * x + f.b); out.push(x) }
  return out
}
/**
 * Exact line-search step size along a search direction d for a quadratic f(x) = x^T H x / 2 + c^T x:
 * alpha* = -(g^T d) / (d^T H d) with g the current gradient. Throws for a direction with no curvature (d^T H d = 0).
 */
export function exactLineSearch(g: Vec, d: Vec, H: Mat): number {
  const gd = dot(g, d), dHd = dot(d, matVec(H, d))
  if (dHd === 0) throw new RangeError('exactLineSearch: search direction has zero curvature')
  return -gd / dHd
}
/** Condition number of a symmetric positive-definite matrix (lambda_max / lambda_min), the worst-case GD rate factor. */
export function conditionNumberSPD(A: Mat): number {
  const e = jacobiEigen(A)
  if (e.values[e.values.length - 1] <= 0) throw new RangeError('conditionNumberSPD: matrix is not positive definite')
  return e.values[0] / e.values[e.values.length - 1]
}

// ---------- squared-error paths ----------
export interface PathStep { order: number[]; alphas: number[]; fit: number[] }
/** Full forward stagewise selection for least squares with the given step size. Always takes steps of exactly size eps. */
export function forwardStagewise(X: Mat, y: Vec, eps: number, maxSteps: number): PathStep[] {
  assertMat(X, 'X'); assertVec(y, 'y')
  const n = X.length, p = X[0].length
  if (y.length !== n || !(eps > 0)) throw new RangeError('forwardStagewise: bad input')
  // centre columns so that the residuals start from the centred response
  const xm = X[0].map((_, j) => mean(X.map(row => row[j]))), ym = mean(y)
  const Xc = X.map(row => row.map((v, j) => v - xm[j])), yc = y.map(v => v - ym)
  let r = [...yc]
  const alphas = new Array(p).fill(0)
  const order: number[] = []
  const fit = () => Xc.map(row => dot(row, alphas))
  const out: PathStep[] = [{ order: [], alphas: [...alphas], fit: fit() }]
  for (let s = 0; s < maxSteps; s++) {
    const c = Array.from({ length: p }, (_, j) => dot(Xc.map(row => row[j]), r))
    let best = 0
    for (let j = 1; j < p; j++) if (Math.abs(c[j]) > Math.abs(c[best])) best = j
    if (Math.abs(c[best]) < 1e-12) break
    const sign = Math.sign(c[best])
    for (let i = 0; i < n; i++) { r[i] -= eps * sign * Xc[i][best]; }
    alphas[best] += eps * sign
    order.push(best)
    out.push({ order: [...order], alphas: [...alphas], fit: fit() })
  }
  return out
}

// ---------- summary statistics ----------
export function mean(v: Vec): number {
  if (!v.length) throw new RangeError('mean: empty vector')
  return v.reduce((s, x) => s + x, 0) / v.length
}
export function sampleVariance(v: Vec): number {
  const n = v.length
  if (n < 2) throw new RangeError('sampleVariance: need at least two observations')
  const m = mean(v)
  return v.reduce((s, x) => s + (x - m) * (x - m), 0) / (n - 1)
}
export function populationVariance(v: Vec): number {
  const n = v.length
  if (n < 1) throw new RangeError('populationVariance: empty vector')
  const m = mean(v)
  return v.reduce((s, x) => s + (x - m) * (x - m), 0) / n
}
export function covariance(x: Vec, y: Vec): number {
  const n = x.length
  if (n !== y.length || n < 2) throw new RangeError('covariance: need two vectors of length >= 2')
  const mx = mean(x), my = mean(y)
  let s = 0
  for (let i = 0; i < n; i++) s += (x[i] - mx) * (y[i] - my)
  return s / (n - 1)
}

/**
 * Pure numerical engines behind the per-planet concept workbench.
 *
 * Every planet that does not yet ship a full laboratory gets a computed, topic-aware
 * demonstration instead of a decorative placeholder. All functions are deterministic
 * (seeded pseudo-random data, closed-form or iterative maths) and covered by tests.
 */
export type EngineId = 'matrix' | 'curve' | 'samples' | 'fit' | 'descent' | 'kmeans' | 'threshold' | 'retention' | 'growth' | 'conv' | 'array'

export const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x))
export const round = (x: number, d = 3) => { const k = 10 ** d; return Math.round(x * k) / k }

/** Small deterministic PRNG (mulberry32). */
export function rng(seed: number) {
  let a = seed >>> 0
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}
function gauss(r: () => number) { const u = Math.max(1e-9, r()), v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v) }

/* ── matrix: a 2×2 linear map applied to the plane ───────────────────────── */
export interface MatrixResult { det: number; trace: number; areaScale: number; eigen: string; grid: { x: number; y: number; u: number; v: number }[] }
export function matrixMap(a: number, b: number, c: number, d: number): MatrixResult {
  const det = a * d - b * c, trace = a + d, disc = trace * trace - 4 * det
  const eigen = disc >= 0 ? `λ = ${round((trace + Math.sqrt(disc)) / 2, 2)}, ${round((trace - Math.sqrt(disc)) / 2, 2)} (real)` : `λ = ${round(trace / 2, 2)} ± ${round(Math.sqrt(-disc) / 2, 2)}i (rotation)`
  const grid: MatrixResult['grid'] = []
  for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) grid.push({ x: i, y: j, u: a * i + b * j, v: c * i + d * j })
  return { det, trace, areaScale: Math.abs(det), eigen, grid }
}

/* ── curve: f(x), local derivative, tangent and accumulated area ─────────── */
export type CurveShape = 'wave' | 'manifold' | 'smooth'
export function curveValue(shape: CurveShape, x: number, p: number) {
  if (shape === 'manifold') return 0.55 * Math.sin(0.9 * x) + 0.16 * x * x
  if (shape === 'smooth') return 0.35 * x * x * x - 0.8 * x + 0.4 * p
  return p * Math.sin(x) + 0.25 * x * x
}
export interface CurveResult { f: number; slope: number; curvature: number; area: number; points: { x: number; y: number }[] }
export function curveProbe(shape: CurveShape, p: number, x0: number): CurveResult {
  const h = 1e-4, f = curveValue(shape, x0, p)
  const slope = (curveValue(shape, x0 + h, p) - curveValue(shape, x0 - h, p)) / (2 * h)
  const curvature = (curveValue(shape, x0 + h, p) - 2 * f + curveValue(shape, x0 - h, p)) / (h * h)
  const points = Array.from({ length: 161 }, (_, i) => { const x = -3.2 + (6.4 * i) / 160; return { x, y: curveValue(shape, x, p) } })
  let area = 0; const n = 200, lo = Math.min(0, x0), hi = Math.max(0, x0)
  for (let i = 0; i < n; i++) { const xa = lo + ((hi - lo) * i) / n, xb = lo + ((hi - lo) * (i + 1)) / n; area += ((curveValue(shape, xa, p) + curveValue(shape, xb, p)) / 2) * (xb - xa) }
  return { f, slope, curvature, area: x0 < 0 ? -area : area, points }
}

/* ── samples: seeded draws from a distribution, histogram and moments ────── */
export type DistId = 'normal' | 'uniform' | 'exponential' | 'binomial'
export interface SamplesResult { values: number[]; bins: { x0: number; x1: number; count: number }[]; mean: number; sd: number; se: number; lo: number; hi: number }
export function drawSamples(dist: DistId, n: number, param: number, seed = 7): SamplesResult {
  const r = rng(seed), values: number[] = []
  for (let i = 0; i < n; i++) {
    if (dist === 'normal') values.push(param + 0.35 * gauss(r))
    else if (dist === 'uniform') values.push((r() - 0.5) * 2 * param)
    else if (dist === 'exponential') values.push(-Math.log(Math.max(1e-9, 1 - r())) / Math.max(0.2, param))
    else { let k = 0; const trials = Math.max(1, Math.round(param)); for (let t = 0; t < trials; t++) if (r() < 0.45) k++; values.push(k) }
  }
  const mean = values.reduce((s, v) => s + v, 0) / n
  const sd = Math.sqrt(values.reduce((s, v) => s + (v - mean) ** 2, 0) / Math.max(1, n - 1))
  const lo = Math.min(...values), hi = Math.max(...values), bins = 22, span = Math.max(1e-6, hi - lo)
  const counts = new Array(bins).fill(0)
  for (const v of values) counts[clamp(Math.floor(((v - lo) / span) * bins), 0, bins - 1)]++
  return { values, bins: counts.map((count, i) => ({ x0: lo + (span * i) / bins, x1: lo + (span * (i + 1)) / bins, count })), mean, sd, se: sd / Math.sqrt(n), lo, hi }
}

/* ── fit: polynomial least squares, train/validation error ───────────────── */
function solve(A: number[][], b: number[]): number[] | null {
  const n = b.length, M = A.map((row, i) => [...row, b[i]])
  for (let c = 0; c < n; c++) {
    let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r
    if (Math.abs(M[p][c]) < 1e-12) return null
    ;[M[c], M[p]] = [M[p], M[c]]
    for (let r = 0; r < n; r++) if (r !== c) { const f = M[r][c] / M[c][c]; for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k] }
  }
  return M.map((row, i) => row[n] / row[i])
}
export interface FitPoint { x: number; y: number; train: boolean }
export interface FitResult { points: FitPoint[]; curve: { x: number; y: number }[]; coefficients: number[]; trainMse: number; valMse: number; bestDegree: number; valByDegree: number[] }
export function fitPolynomial(degree: number, noise: number, trainFrac: number, seed = 11): FitResult {
  const r = rng(seed), n = 28, points: FitPoint[] = []
  const truth = (x: number) => 1.1 * Math.sin(1.7 * x) + 0.2 * x
  const trainCount = Math.max(4, Math.round(n * trainFrac))
  for (let i = 0; i < n; i++) { const x = -1 + (2 * i) / (n - 1); points.push({ x, y: truth(x) + noise * gauss(r), train: i < trainCount }) }
  const fit = (d: number) => {
    const m = d + 1, A = Array.from({ length: m }, () => new Array(m).fill(0)), b = new Array(m).fill(0)
    for (const p of points) if (p.train) { const pow = Array.from({ length: 2 * m }, (_, k) => p.x ** k); for (let i = 0; i < m; i++) { b[i] += pow[i] * p.y; for (let j = 0; j < m; j++) A[i][j] += pow[i + j] } }
    for (let i = 0; i < m; i++) A[i][i] += 1e-8
    return solve(A, b) ?? new Array(m).fill(0)
  }
  const evalMse = (c: number[], train: boolean) => { const pts = points.filter(p => p.train === train); if (!pts.length) return 0; return pts.reduce((s, p) => s + (p.y - c.reduce((a, k, i) => a + k * p.x ** i, 0)) ** 2, 0) / pts.length }
  const coefficients = fit(degree)
  const valByDegree = Array.from({ length: 8 }, (_, d) => evalMse(fit(d), false))
  const curve = Array.from({ length: 121 }, (_, i) => { const x = -1.05 + (2.1 * i) / 120; return { x, y: coefficients.reduce((a, k, j) => a + k * x ** j, 0) } })
  return { points, curve, coefficients, trainMse: evalMse(coefficients, true), valMse: evalMse(coefficients, false), bestDegree: valByDegree.indexOf(Math.min(...valByDegree)), valByDegree }
}

/* ── descent: gradient descent on a non-convex 1-D loss ──────────────────── */
export const lossOf = (w: number) => (w - 1) ** 2 + 0.15 * (w - 1) ** 4
export const gradOf = (w: number) => 2 * (w - 1) + 0.6 * (w - 1) ** 3
export interface DescentResult { path: { w: number; loss: number }[]; finalW: number; finalLoss: number; status: 'converged' | 'oscillating' | 'diverged' | 'descending' }
export function descend(lr: number, steps: number, w0: number): DescentResult {
  const path: { w: number; loss: number }[] = [{ w: w0, loss: lossOf(w0) }]
  let w = w0, diverged = false
  for (let i = 0; i < steps; i++) { w -= lr * gradOf(w); if (!Number.isFinite(w) || Math.abs(w) > 1e4) { diverged = true; break } path.push({ w, loss: lossOf(w) }) }
  const last = path[path.length - 1], prev = path[path.length - 2]
  const status: DescentResult['status'] = diverged ? 'diverged' : Math.abs(gradOf(last.w)) < 1e-2 ? 'converged' : prev && last.loss > prev.loss ? 'oscillating' : 'descending'
  return { path, finalW: last.w, finalLoss: last.loss, status }
}

/* ── k-means: Lloyd iterations on seeded 2-D points ──────────────────────── */
export interface KMeansResult { points: { x: number; y: number; c: number }[]; centroids: { x: number; y: number }[]; inertia: number; sizes: number[] }
export function kmeansData(seed = 21) {
  const r = rng(seed), centres = [[-0.6, 0.55], [0.65, 0.6], [0.05, -0.6], [0.9, -0.5]]
  const pts: { x: number; y: number }[] = []
  for (let i = 0; i < 24; i++) { const c = centres[i % 3]; pts.push({ x: c[0] + 0.24 * gauss(r), y: c[1] + 0.24 * gauss(r) }) }
  return pts
}
export function runKMeans(k: number, iterations: number, seed = 21): KMeansResult {
  const pts = kmeansData(seed)
  const centroids = pts.slice(0, k).map(p => ({ x: p.x, y: p.y }))
  let assign = new Array(pts.length).fill(0)
  for (let it = 0; it < iterations; it++) {
    assign = pts.map(p => { let best = 0, bd = Infinity; centroids.forEach((c, j) => { const d = (p.x - c.x) ** 2 + (p.y - c.y) ** 2; if (d < bd) { bd = d; best = j } }); return best })
    for (let j = 0; j < k; j++) { const mem = pts.filter((_, i) => assign[i] === j); if (mem.length) { centroids[j] = { x: mem.reduce((s, p) => s + p.x, 0) / mem.length, y: mem.reduce((s, p) => s + p.y, 0) / mem.length } } }
  }
  const inertia = pts.reduce((s, p, i) => s + (p.x - centroids[assign[i]].x) ** 2 + (p.y - centroids[assign[i]].y) ** 2, 0)
  const sizes = Array.from({ length: k }, (_, j) => assign.filter(a => a === j).length)
  return { points: pts.map((p, i) => ({ ...p, c: assign[i] })), centroids, inertia, sizes }
}

/* ── threshold: confusion matrix, PR/F1 and ROC for a binary scorer ──────── */
export interface ThresholdResult { tp: number; fp: number; tn: number; fn: number; precision: number; recall: number; f1: number; accuracy: number; tpr: number; fpr: number; auc: number; roc: { fpr: number; tpr: number }[]; pos: number[]; neg: number[] }
export function thresholdData(seed = 5) {
  const r = rng(seed), pos: number[] = [], neg: number[] = []
  for (let i = 0; i < 40; i++) { pos.push(clamp(0.68 + 0.15 * gauss(r), 0, 1)); neg.push(clamp(0.4 + 0.16 * gauss(r), 0, 1)) }
  return { pos, neg }
}
export function thresholdMetrics(t: number, seed = 5): ThresholdResult {
  const { pos, neg } = thresholdData(seed)
  const tp = pos.filter(s => s >= t).length, fn = pos.length - tp, fp = neg.filter(s => s >= t).length, tn = neg.length - fp
  const precision = tp + fp ? tp / (tp + fp) : 0, recall = tp / Math.max(1, tp + fn), f1 = precision + recall ? (2 * precision * recall) / (precision + recall) : 0
  const cuts = Array.from({ length: 101 }, (_, i) => i / 100)
  const roc = cuts.map(c => ({ fpr: neg.filter(s => s >= c).length / neg.length, tpr: pos.filter(s => s >= c).length / pos.length })).sort((a, b) => a.fpr - b.fpr)
  let auc = 0; for (let i = 1; i < roc.length; i++) auc += ((roc[i].tpr + roc[i - 1].tpr) / 2) * (roc[i].fpr - roc[i - 1].fpr)
  return { tp, fp, tn, fn, precision, recall, f1, accuracy: (tp + tn) / (pos.length + neg.length), tpr: recall, fpr: fp / neg.length, auc, roc, pos, neg }
}

/* ── retention: spaced-repetition forgetting curve ───────────────────────── */
export interface RetentionResult { curve: { d: number; r: number }[]; retention: number; reviews: number; stability: number; nextGap: number; due: boolean }
export function retention(days: number, reviews: number): RetentionResult {
  const gaps = [1, 3, 7, 14, 30], done: number[] = []; let t = 0
  for (let i = 0; i < reviews && i < gaps.length; i++) { t += gaps[i]; done.push(t) }
  const stability = 1.2 * 1.9 ** reviews
  const last = done.length ? done[done.length - 1] : 0
  const curve = Array.from({ length: 121 }, (_, i) => { const d = (days * i) / 120; const past = done.filter(x => x <= d); const base = past.length ? past[past.length - 1] : 0; const s = 1.2 * 1.9 ** past.length; return { d, r: Math.exp(-Math.max(0, d - base) / s) } })
  const past = done.filter(x => x <= days), base = past.length ? past[past.length - 1] : 0, s = 1.2 * 1.9 ** past.length
  const r = Math.exp(-Math.max(0, days - base) / s)
  const nextGap = Math.round(Math.max(0.5, s * 0.35))
  return { curve, retention: r, reviews: past.length, stability: stability, nextGap, due: r < 0.9 }
}

/* ── growth: compound growth of a fixed principal ────────────────────────── */
export interface GrowthResult { curve: { t: number; a: number; linear: number }[]; final: number; growth: number; effective: number; doubling: number }
export function compound(ratePct: number, years: number, compoundsPerYear: number, principal = 1000): GrowthResult {
  const r = ratePct / 100, n = Math.max(1, Math.round(compoundsPerYear))
  const value = (t: number) => principal * (1 + r / n) ** (n * t)
  const curve = Array.from({ length: 81 }, (_, i) => { const t = (years * i) / 80; return { t, a: value(t), linear: principal * (1 + r * t) } })
  const eff = (1 + r / n) ** n - 1
  return { curve, final: value(years), growth: value(years) - principal, effective: eff, doubling: eff > 0 ? Math.log(2) / Math.log(1 + eff) : Infinity }
}

/* ── conv: a 3×3 kernel applied to a small image ─────────────────────────── */
export type KernelId = 'edge' | 'blur' | 'sharpen' | 'emboss'
export const KERNELS: Record<KernelId, { name: string; k: number[] }> = {
  edge: { name: 'Edge (Laplacian)', k: [0, 1, 0, 1, -4, 1, 0, 1, 0] },
  blur: { name: 'Box blur', k: [1 / 9, 1 / 9, 1 / 9, 1 / 9, 1 / 9, 1 / 9, 1 / 9, 1 / 9, 1 / 9] },
  sharpen: { name: 'Sharpen', k: [0, -1, 0, -1, 5, -1, 0, -1, 0] },
  emboss: { name: 'Emboss', k: [-2, -1, 0, -1, 1, 1, 0, 1, 2] },
}
export const IMAGE_N = 9
export function sampleImage(): number[][] {
  const img: number[][] = []
  for (let y = 0; y < IMAGE_N; y++) { const row: number[] = []; for (let x = 0; x < IMAGE_N; x++) { const d = Math.hypot(x - 4, y - 4); const ring = Math.abs(d - 2.6) < 0.7 ? 0.95 : d < 1.2 ? 0.7 : 0.12; const edge = x === 1 || y === 7 ? 0.55 : 0; row.push(clamp(Math.max(ring, edge), 0, 1)) } img.push(row) }
  return img
}
export function convolve(img: number[][], kernel: number[]): number[][] {
  const n = img.length - 2, out: number[][] = []
  for (let y = 0; y < n; y++) { const row: number[] = []; for (let x = 0; x < n; x++) { let s = 0; for (let ky = 0; ky < 3; ky++) for (let kx = 0; kx < 3; kx++) s += img[y + ky][x + kx] * kernel[ky * 3 + kx]; row.push(s) } out.push(row) }
  return out
}

/* ── array: element-wise operations and column statistics ────────────────── */
export type ArrayOp = 'broadcast' | 'standardise' | 'stats' | 'cumsum'
export function arrayData(seed = 13) { const r = rng(seed); return Array.from({ length: 12 }, () => round(4 + 3.2 * gauss(r), 2)) }
export interface ArrayResult { raw: number[]; out: number[]; mean: number; sd: number; min: number; max: number; median: number; labels: string[] }
export function arrayProbe(op: ArrayOp, scalar: number, seed = 13): ArrayResult {
  const raw = arrayData(seed), n = raw.length
  const mean = raw.reduce((s, v) => s + v, 0) / n, sd = Math.sqrt(raw.reduce((s, v) => s + (v - mean) ** 2, 0) / (n - 1))
  const sorted = [...raw].sort((a, b) => a - b), median = (sorted[n / 2 - 1] + sorted[n / 2]) / 2
  let out: number[]
  if (op === 'broadcast') out = raw.map(v => v * scalar)
  else if (op === 'standardise') out = raw.map(v => (v - mean) / (sd || 1))
  else if (op === 'cumsum') { let acc = 0; out = raw.map(v => (acc += v)) }
  else out = sorted
  return { raw, out, mean, sd, min: sorted[0], max: sorted[n - 1], median, labels: [] }
}

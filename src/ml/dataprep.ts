// Batch 8b numeric core: data wrangling, missing values, outlier detection and feature engineering.
// Every number in the four Batch 8b guides and labs is computed from these pure functions.
import { betainc, inverse, lgamma, pearson } from './foundations'
import { fnv1a32, median, quantile, skewness } from './datasci'

// ---------------------------------------------------------------- tiny deterministic RNG (same LCG + Box-Muller as the rest of the project)
function rng(seed: number): () => number {
  let s = seed >>> 0
  return () => { s = (Math.imul(1664525, s) + 1013904223) >>> 0; return s / 4294967296 }
}
function gauss(u: () => number): () => number {
  let spare: number | null = null
  return () => {
    if (spare !== null) { const v = spare; spare = null; return v }
    const u1 = Math.max(u(), 1e-12), u2 = u()
    const r = Math.sqrt(-2 * Math.log(u1)), th = 2 * Math.PI * u2
    spare = r * Math.sin(th); return r * Math.cos(th)
  }
}
const round = (x: number, d = 1) => { const k = 10 ** d; return Math.round(x * k) / k }
const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x))

// ================================================================ 1. WRANGLING: frames, reshape, join, group-by

export type Cell = string | number | null
export interface Frame { columns: string[]; rows: Cell[][] }

const colIdx = (f: Frame, name: string): number => {
  const i = f.columns.indexOf(name)
  if (i < 0) throw new RangeError('unknown column: ' + name)
  return i
}
const keyOf = (cells: Cell[]): string => cells.map(c => (c === null ? '\u0000' : String(c))).join('\u0001')
const hasNull = (cells: Cell[]): boolean => cells.some(c => c === null)

/** Reshape wide to long: one output row per (input row, value column). */
export function melt(frame: Frame, idVars: string[], valueVars: string[], varName = 'variable', valueName = 'value'): Frame {
  if (!valueVars.length) throw new RangeError('melt: at least one value column is required')
  const idI = idVars.map(v => colIdx(frame, v)), valI = valueVars.map(v => colIdx(frame, v))
  const rows: Cell[][] = []
  for (const row of frame.rows) {
    for (let k = 0; k < valueVars.length; k++) rows.push([...idI.map(i => row[i]), valueVars[k], row[valI[k]]])
  }
  return { columns: [...idVars, varName, valueName], rows }
}

/** Reshape long to wide: ids become rows, variable values become columns, duplicates combined by agg. */
export function cast(frame: Frame, idVars: string[], varName: string, valueName: string, agg: 'first' | 'sum' | 'mean' = 'first'): Frame {
  const idI = idVars.map(v => colIdx(frame, v)), vI = colIdx(frame, varName), xI = colIdx(frame, valueName)
  const groups = new Map<string, { ids: Cell[]; vals: Map<string, number[]> }>()
  const vars: string[] = []
  const varSeen = new Set<string>()
  for (const row of frame.rows) {
    const k = keyOf(idI.map(i => row[i]))
    let g = groups.get(k)
    if (!g) { g = { ids: idI.map(i => row[i]), vals: new Map() }; groups.set(k, g) }
    const v = String(row[vI])
    if (!g.vals.has(v)) g.vals.set(v, [])
    if (!varSeen.has(v)) { varSeen.add(v); vars.push(v) }
    const num = typeof row[xI] === 'number' ? (row[xI] as number) : Number(row[xI])
    if (row[xI] !== null && Number.isFinite(num)) g.vals.get(v)!.push(num)
  }
  const rows: Cell[][] = []
  for (const g of groups.values()) {
    const out: Cell[] = [...g.ids]
    for (const v of vars) {
      const xs = g.vals.get(v) ?? []
      if (!xs.length) { out.push(null); continue }
      out.push(agg === 'first' ? xs[0] : agg === 'sum' ? xs.reduce((a, b) => a + b, 0) : xs.reduce((a, b) => a + b, 0) / xs.length)
    }
    rows.push(out)
  }
  return { columns: [...idVars, ...vars], rows }
}

export type JoinHow = 'inner' | 'left' | 'right' | 'full' | 'anti' | 'semi'

/** Relational join on one or more key columns. Null keys never match. Overlapping non-key columns get a _right suffix. */
export function join(left: Frame, right: Frame, on: string | string[], how: JoinHow = 'inner'): Frame {
  const keys = Array.isArray(on) ? on : [on]
  if (!keys.length) throw new RangeError('join: at least one key column is required')
  const lk = keys.map(k => colIdx(left, k)), rk = keys.map(k => colIdx(right, k))
  const keySet = new Set(keys)
  const rightCols: { idx: number; name: string }[] = []
  const used = new Set(left.columns)
  right.columns.forEach((c, idx) => {
    if (keySet.has(c)) return
    let name = c
    while (used.has(name)) name = name + '_right'
    used.add(name)
    rightCols.push({ idx, name })
  })
  const lKeys = left.rows.map(r => lk.map(i => r[i]))
  const rKeys = right.rows.map(r => rk.map(i => r[i]))
  const rIndex = new Map<string, number[]>()
  rKeys.forEach((k, i) => { if (hasNull(k)) return; const s = keyOf(k); const arr = rIndex.get(s); if (arr) arr.push(i); else rIndex.set(s, [i]) })
  const lIndex = new Map<string, number[]>()
  lKeys.forEach((k, i) => { if (hasNull(k)) return; const s = keyOf(k); const arr = lIndex.get(s); if (arr) arr.push(i); else lIndex.set(s, [i]) })
  const rPart = (ri: number): Cell[] => rightCols.map(c => right.rows[ri][c.idx])
  const lPart = (li: number): Cell[] => [...left.rows[li]]
  const nullLeft = (): Cell[] => left.columns.map(() => null)
  const outCols = how === 'semi' || how === 'anti' ? [...left.columns] : [...left.columns, ...rightCols.map(c => c.name)]
  const rows: Cell[][] = []
  if (how === 'right') {
    for (let ri = 0; ri < right.rows.length; ri++) {
      const k = rKeys[ri]
      const matches = hasNull(k) ? undefined : lIndex.get(keyOf(k))
      if (matches && matches.length) for (const li of matches) rows.push([...lPart(li), ...rPart(ri)])
      else rows.push([...nullLeft(), ...rPart(ri)])
    }
    return { columns: outCols, rows }
  }
  for (let li = 0; li < left.rows.length; li++) {
    const k = lKeys[li]
    const matches = hasNull(k) ? undefined : rIndex.get(keyOf(k))
    const found = matches && matches.length > 0
    if (how === 'semi') { if (found) rows.push(lPart(li)); continue }
    if (how === 'anti') { if (!found) rows.push(lPart(li)); continue }
    if (how === 'inner') { if (matches) for (const ri of matches) rows.push([...lPart(li), ...rPart(ri)]); continue }
    if (how === 'left') {
      if (matches) for (const ri of matches) rows.push([...lPart(li), ...rPart(ri)])
      else rows.push([...lPart(li), ...rightCols.map(() => null)])
      continue
    }
    // full: left-driven matches, then unmatched right rows appended below
    if (matches) for (const ri of matches) rows.push([...lPart(li), ...rPart(ri)])
    else rows.push([...lPart(li), ...rightCols.map(() => null)])
  }
  if (how === 'full') {
    for (let ri = 0; ri < right.rows.length; ri++) {
      const k = rKeys[ri]
      const matches = hasNull(k) ? undefined : lIndex.get(keyOf(k))
      if (!matches || !matches.length) rows.push([...nullLeft(), ...rPart(ri)])
    }
  }
  return { columns: outCols, rows }
}

export type AggOp = 'sum' | 'mean' | 'count' | 'min' | 'max' | 'median'
export interface AggSpec { col: string; op: AggOp; as?: string }

/** Split-apply-combine: one output row per distinct key tuple, groups in first-seen order. */
export function groupBy(frame: Frame, keys: string[], aggs: AggSpec[]): Frame {
  const kI = keys.map(k => colIdx(frame, k))
  const aI = aggs.map(a => ({ ...a, idx: colIdx(frame, a.col) }))
  const groups = new Map<string, { ids: Cell[]; rows: Cell[][] }>()
  for (const row of frame.rows) {
    const k = keyOf(kI.map(i => row[i]))
    let g = groups.get(k)
    if (!g) { g = { ids: kI.map(i => row[i]), rows: [] }; groups.set(k, g) }
    g.rows.push(row)
  }
  const rows: Cell[][] = []
  for (const g of groups.values()) {
    const out: Cell[] = [...g.ids]
    for (const a of aI) {
      const xs: number[] = []
      for (const r of g.rows) {
        const v = r[a.idx]
        if (v === null) continue
        const n = typeof v === 'number' ? v : Number(v)
        if (Number.isFinite(n)) xs.push(n)
      }
      if (a.op === 'count') { out.push(xs.length); continue }
      if (!xs.length) { out.push(a.op === 'sum' ? 0 : null); continue }
      if (a.op === 'sum') out.push(xs.reduce((s, x) => s + x, 0))
      else if (a.op === 'mean') out.push(xs.reduce((s, x) => s + x, 0) / xs.length)
      else if (a.op === 'min') out.push(Math.min(...xs))
      else if (a.op === 'max') out.push(Math.max(...xs))
      else out.push(median(xs))
    }
    rows.push(out)
  }
  return { columns: [...keys, ...aggs.map(a => a.as ?? `${a.op}_${a.col}`)], rows }
}

/** Trim and collapse internal whitespace; the first step of cleaning free-text keys. */
export const cleanText = (s: string): string => s.trim().replace(/\s+/g, ' ')
/** Distinct values of a column in first-seen order. */
export function uniqueValues(frame: Frame, col: string): Cell[] {
  const i = colIdx(frame, col), seen = new Set<string>(), out: Cell[] = []
  for (const r of frame.rows) { const k = keyOf([r[i]]); if (!seen.has(k)) { seen.add(k); out.push(r[i]) } }
  return out
}

/** Synthetic quarterly sales table (wide format) used by the wrangling guide and lab. */
export const STORE_WIDE: Frame = {
  columns: ['store', 'q1', 'q2', 'q3', 'q4'],
  rows: [
    ['North', 120, 135, 150, 160],
    ['South', 90, 95, 105, 100],
    ['West', 60, 80, 75, 95],
  ],
}

/** Synthetic order lines and customer dimension table used for joins and group-by. */
export const ORDERS: Frame = {
  columns: ['order_id', 'customer', 'product', 'qty', 'unit_price'],
  rows: [
    [1, 'c1', 'book', 2, 12.5],
    [2, 'c2', 'pen', 10, 1.2],
    [3, 'c1', 'book', 1, 12.5],
    [4, 'c3', 'lamp', 1, 24.0],
    [5, 'c9', 'pen', 5, 1.2],
  ],
}
export const CUSTOMERS: Frame = {
  columns: ['customer', 'name', 'city'],
  rows: [
    ['c1', 'Ada', 'Lahore'],
    ['c2', 'Bilal', 'Karachi'],
    ['c3', 'Chen', 'Lahore'],
    ['c4', 'Dina', 'Multan'],
  ],
}

// ================================================================ 2. MISSING VALUES

export type NumCell = number | null
const isNum = (v: NumCell): v is number => typeof v === 'number' && Number.isFinite(v)

/** Missingness patterns as strings of '.' (observed) and 'M' (missing), most frequent first. */
export function missingPatterns(X: NumCell[][]): { pattern: string; count: number; columns: number[] }[] {
  if (!X.length) return []
  const p = X[0].length
  const map = new Map<string, { pattern: string; count: number; columns: number[] }>()
  for (const row of X) {
    if (row.length !== p) throw new RangeError('missingPatterns: ragged matrix')
    const pattern = row.map(v => (isNum(v) ? '.' : 'M')).join('')
    let e = map.get(pattern)
    if (!e) { e = { pattern, count: 0, columns: row.map((v, i) => (isNum(v) ? -1 : i)).filter(i => i >= 0) }; map.set(pattern, e) }
    e.count++
  }
  return [...map.values()].sort((a, b) => b.count - a.count || a.pattern.localeCompare(b.pattern))
}

export function columnMissing(X: NumCell[][]): { count: number; rate: number }[] {
  if (!X.length) return []
  const p = X[0].length
  return Array.from({ length: p }, (_, j) => {
    let c = 0
    for (const row of X) if (!isNum(row[j])) c++
    return { count: c, rate: c / X.length }
  })
}

/** Rows with no missing cell. */
export function completeCases(X: NumCell[][]): number[][] {
  return X.filter(row => row.every(isNum)) as number[][]
}
export function completeCaseRate(X: NumCell[][]): number {
  return X.length ? completeCases(X).length / X.length : 0
}

/** Fill missing entries of one numeric column with a single summary statistic. */
export function imputeColumn(col: NumCell[], strategy: 'mean' | 'median' | 'mode' | 'constant', constant = 0): { values: number[]; fill: number } {
  const obs = col.filter(isNum)
  if (!obs.length) throw new RangeError('imputeColumn: column has no observed values')
  let fill: number
  if (strategy === 'mean') fill = obs.reduce((a, b) => a + b, 0) / obs.length
  else if (strategy === 'median') fill = median(obs)
  else if (strategy === 'mode') {
    const counts = new Map<number, number>()
    for (const x of obs) counts.set(x, (counts.get(x) ?? 0) + 1)
    let best = obs[0], bc = 0
    for (const [x, c] of [...counts.entries()].sort((a, b) => a[0] - b[0])) if (c > bc) { best = x; bc = c }
    fill = best
  } else fill = constant
  return { values: col.map(v => (isNum(v) ? v : fill)), fill }
}

/** Pairwise-complete covariance matrix (sample form, n - 1) and the count behind each entry. */
export function pairwiseCovariance(X: NumCell[][]): { cov: number[][]; counts: number[][] } {
  if (!X.length) throw new RangeError('pairwiseCovariance: empty matrix')
  const p = X[0].length
  const cov = Array.from({ length: p }, () => Array(p).fill(NaN))
  const counts = Array.from({ length: p }, () => Array(p).fill(0))
  for (let j = 0; j < p; j++) for (let k = j; k < p; k++) {
    let n = 0, sj = 0, sk = 0
    for (const row of X) if (isNum(row[j]) && isNum(row[k])) { n++; sj += row[j] as number; sk += row[k] as number }
    counts[j][k] = counts[k][j] = n
    if (n < 2) continue
    const mj = sj / n, mk = sk / n
    let s = 0
    for (const row of X) if (isNum(row[j]) && isNum(row[k])) s += ((row[j] as number) - mj) * ((row[k] as number) - mk)
    cov[j][k] = cov[k][j] = s / (n - 1)
  }
  return { cov, counts }
}

function invRidge(A: number[][], ridge = 1e-10): number[][] {
  try { return inverse(A) } catch {
    let eps = ridge
    for (let t = 0; t < 8; t++) {
      try { return inverse(A.map((row, i) => row.map((v, j) => (i === j ? v + eps : v)))) } catch { eps *= 10 }
    }
    throw new RangeError('matrix is singular even after ridge regularisation')
  }
}

/** Regression imputation of one column from all other columns (OLS on rows where the target is observed). */
export function linRegImpute(X: NumCell[][], target: number): { values: number[]; beta: number[] } {
  if (!X.length) throw new RangeError('linRegImpute: empty matrix')
  const p = X[0].length
  if (target < 0 || target >= p) throw new RangeError('linRegImpute: target column out of range')
  const preds = Array.from({ length: p }, (_, j) => j).filter(j => j !== target)
  const filled = preds.map(j => imputeColumn(X.map(r => r[j]), 'mean').values)
  const rowsObs: number[][] = []
  for (let i = 0; i < X.length; i++) if (isNum(X[i][target])) rowsObs.push([1, ...preds.map((_, k) => filled[k][i])])
  if (!rowsObs.length) throw new RangeError('linRegImpute: target column has no observed values')
  const yObs = X.filter(r => isNum(r[target])).map(r => r[target] as number)
  const d = preds.length + 1
  const XtX = Array.from({ length: d }, (_, a) => Array.from({ length: d }, (_, b) => rowsObs.reduce((s, r) => s + r[a] * r[b], 0)))
  const Xty = Array.from({ length: d }, (_, a) => rowsObs.reduce((s, r, i) => s + r[a] * yObs[i], 0))
  let beta: number[]
  try { beta = matVecLocal(invRidge(XtX, 1e-8), Xty) } catch {
    const m = yObs.reduce((a, b) => a + b, 0) / yObs.length
    beta = [m, ...preds.map(() => 0)]
  }
  const values = X.map((row, i) => {
    if (isNum(row[target])) return row[target] as number
    let pred = beta[0]
    preds.forEach((_, k) => { pred += beta[k + 1] * filled[k][i] })
    return pred
  })
  return { values, beta }
}
function matVecLocal(A: number[][], x: number[]): number[] { return A.map(row => row.reduce((s, v, j) => s + v * x[j], 0)) }

/** k-nearest-neighbour imputation: average the target of the k closest rows with an observed target. */
export function knnImpute(X: NumCell[][], target: number, k = 3): { values: number[] } {
  if (!X.length) throw new RangeError('knnImpute: empty matrix')
  const p = X[0].length
  if (target < 0 || target >= p) throw new RangeError('knnImpute: target column out of range')
  if (!Number.isInteger(k) || k < 1) throw new RangeError('knnImpute: k must be a positive integer')
  const preds = Array.from({ length: p }, (_, j) => j).filter(j => j !== target)
  const Z: number[][] = preds.map(j => {
    const col = X.map(r => r[j])
    const obs = col.filter(isNum) as number[]
    if (!obs.length) return col.map(() => 0)
    const m = obs.reduce((a, b) => a + b, 0) / obs.length
    const v = obs.reduce((s, x) => s + (x - m) ** 2, 0) / Math.max(1, obs.length - 1)
    const sd = Math.sqrt(v)
    return col.map(x => (isNum(x) && sd > 0 ? (x - m) / sd : 0))
  })
  const candidates = X.map((r, i) => (isNum(r[target]) ? i : -1)).filter(i => i >= 0)
  if (!candidates.length) throw new RangeError('knnImpute: target column has no observed values')
  const kk = Math.min(k, candidates.length)
  const values = X.map((row, i) => {
    if (isNum(row[target])) return row[target] as number
    const dists = candidates.map(c => ({ c, d: preds.reduce((s, _, q) => s + (Z[q][i] - Z[q][c]) ** 2, 0) }))
    dists.sort((a, b) => a.d - b.d || a.c - b.c)
    return dists.slice(0, kk).reduce((s, e) => s + (X[e.c][target] as number), 0) / kk
  })
  return { values }
}

function submatrix(A: number[][], rows: number[], cols: number[]): number[][] { return rows.map(i => cols.map(j => A[i][j])) }
function logDet(A: number[][]): number {
  const n = A.length
  if (n === 1) return Math.log(A[0][0])
  const M = A.map(r => [...r])
  let det = 1
  for (let c = 0; c < n; c++) {
    let pv = c
    for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[pv][c])) pv = r
    if (Math.abs(M[pv][c]) < 1e-300) return -Infinity
    if (pv !== c) { const t = M[pv]; M[pv] = M[c]; M[c] = t; det = -det }
    det *= M[c][c]
    for (let r = c + 1; r < n; r++) { const f = M[r][c] / M[c][c]; for (let j = c; j < n; j++) M[r][j] -= f * M[c][j] }
  }
  return Math.log(Math.abs(det))
}

/** EM for a multivariate normal with missing cells (MAR assumption). Returns the parameter path, log-likelihood and completed matrix. */
export function emGaussian(X: NumCell[][], iters = 30, tol = 1e-9): { mu: number[]; sigma: number[][]; loglik: number[]; imputed: number[][] } {
  if (!X.length) throw new RangeError('emGaussian: empty matrix')
  const n = X.length, p = X[0].length
  if (p < 1) throw new RangeError('emGaussian: at least one column is required')
  const mu = Array.from({ length: p }, (_, j) => {
    const obs = X.map(r => r[j]).filter(isNum) as number[]
    return obs.length ? obs.reduce((a, b) => a + b, 0) / obs.length : 0
  })
  const { cov } = pairwiseCovariance(X)
  const sigma: number[][] = Array.from({ length: p }, (_, j) => Array.from({ length: p }, (_, k) => {
    if (j === k) {
      const obs = X.map(r => r[j]).filter(isNum) as number[]
      if (obs.length > 1) { const v = obs.reduce((s, x) => s + (x - mu[j]) ** 2, 0) / (obs.length - 1); if (v > 0) return v }
      return 1
    }
    const c = cov[j][k]
    return Number.isFinite(c) ? c : 0
  }))
  for (let j = 0; j < p; j++) sigma[j][j] += 1e-6
  const loglik: number[] = []
  let prev = -Infinity
  for (let it = 0; it < iters; it++) {
    // E-step: expected sufficient statistics
    const sumX = Array(p).fill(0)
    const sumXX = Array.from({ length: p }, () => Array(p).fill(0))
    let ll = 0
    for (const row of X) {
      const O = row.map((v, j) => (isNum(v) ? j : -1)).filter(j => j >= 0)
      const M = row.map((v, j) => (isNum(v) ? -1 : j)).filter(j => j >= 0)
      const xhat = Array(p).fill(0)
      const C = Array.from({ length: p }, () => Array(p).fill(0))
      if (!O.length) {
        for (let j = 0; j < p; j++) xhat[j] = mu[j]
        for (let j = 0; j < p; j++) for (let k = 0; k < p; k++) C[j][k] = sigma[j][k]
      } else {
        const SOO = submatrix(sigma, O, O)
        const invOO = invRidge(SOO, 1e-9)
        const diffO = O.map(j => (row[j] as number) - mu[j])
        for (const j of O) xhat[j] = row[j] as number
        if (M.length) {
          const SMO = submatrix(sigma, M, O)
          const SMM = submatrix(sigma, M, M)
          const gain = SMO.map(r => matVecLocal(invOO, r)) // |M| x |O|: S_MO S_OO^{-1}
          const condMean = M.map((j, a) => mu[j] + gain[a].reduce((s, g, b) => s + g * diffO[b], 0))
          M.forEach((j, a) => { xhat[j] = condMean[a] })
          const condCov = M.map((_, a) => M.map((_, b) => SMM[a][b] - gain[a].reduce((s, g, c) => s + g * SMO[b][c], 0)))
          M.forEach((j, a) => M.forEach((k, b) => { C[j][k] = condCov[a][b] }))
        }
        const q = diffO.reduce((s, d, a) => s + d * matVecLocal(invOO, diffO)[a], 0)
        ll += -0.5 * (O.length * Math.log(2 * Math.PI) + logDet(SOO) + q)
      }
      for (let j = 0; j < p; j++) sumX[j] += xhat[j]
      for (let j = 0; j < p; j++) for (let k = 0; k < p; k++) sumXX[j][k] += xhat[j] * xhat[k] + C[j][k]
    }
    // M-step
    for (let j = 0; j < p; j++) mu[j] = sumX[j] / n
    for (let j = 0; j < p; j++) for (let k = 0; k < p; k++) sigma[j][k] = sumXX[j][k] / n - mu[j] * mu[k] + (j === k ? 1e-10 : 0)
    loglik.push(ll)
    if (it > 0 && Math.abs(ll - prev) < tol) break
    prev = ll
  }
  // conditional expectations at the final parameters complete the matrix
  const imputed = X.map(row => {
    const O = row.map((v, j) => (isNum(v) ? j : -1)).filter(j => j >= 0)
    const M = row.map((v, j) => (isNum(v) ? -1 : j)).filter(j => j >= 0)
    if (!M.length) return row.map(v => v as number)
    if (!O.length) return mu.map(v => v)
    const invOO = invRidge(submatrix(sigma, O, O), 1e-9)
    const diffO = O.map(j => (row[j] as number) - mu[j])
    const SMO = submatrix(sigma, M, O)
    const gain = SMO.map(r => matVecLocal(invOO, r))
    return row.map((v, j) => (isNum(v) ? v : mu[j] + gain[M.indexOf(j)].reduce((s, g, b) => s + g * diffO[b], 0)))
  })
  return { mu, sigma, loglik, imputed }
}

/** Rubin's rules for combining m completed-data estimates and their variances. */
export function rubinCombine(estimates: number[], variances: number[]): { m: number; qbar: number; ubar: number; b: number; t: number; se: number; riv: number; lambda: number } {
  if (!estimates.length || estimates.length !== variances.length) throw new RangeError('rubinCombine: need one variance per estimate')
  if (variances.some(v => !(v >= 0))) throw new RangeError('rubinCombine: variances must be non-negative')
  const m = estimates.length
  const qbar = estimates.reduce((a, b) => a + b, 0) / m
  const ubar = variances.reduce((a, b) => a + b, 0) / m
  const b = m > 1 ? estimates.reduce((s, q) => s + (q - qbar) ** 2, 0) / (m - 1) : 0
  const t = ubar + (1 + 1 / m) * b
  const se = Math.sqrt(t)
  const riv = ubar > 0 ? ((1 + 1 / m) * b) / ubar : (b > 0 ? Infinity : 0)
  const lambda = t > 0 ? ((1 + 1 / m) * b) / t : 0
  return { m, qbar, ubar, b, t, se, riv, lambda }
}

export const mae = (a: number[], b: number[]): number => {
  if (a.length !== b.length || !a.length) throw new RangeError('mae: vectors must be non-empty and equal length')
  return a.reduce((s, x, i) => s + Math.abs(x - b[i]), 0) / a.length
}
export const rmse = (a: number[], b: number[]): number => {
  if (a.length !== b.length || !a.length) throw new RangeError('rmse: vectors must be non-empty and equal length')
  return Math.sqrt(a.reduce((s, x, i) => s + (x - b[i]) ** 2, 0) / a.length)
}

export interface SurveyData { n: number; mechanism: 'MCAR' | 'MAR' | 'MNAR'; age: number[]; spend: number[]; income: number[]; incomeMissing: NumCell[]; missingIdx: number[] }
/**
 * Reproducible survey with a single incomplete column (income).
 * income = 15 + 0.9 * age + 8 * noise; spend = 2 + 0.12 * income + 0.6 * noise.
 * MCAR deletes at random, MAR deletes mostly older respondents, MNAR deletes mostly high incomes.
 */
export function syntheticSurvey(mechanism: 'MCAR' | 'MAR' | 'MNAR', seed = 7, n = 200, rate = 0.25): SurveyData {
  const r = rng(seed), g = gauss(r)
  const age: number[] = [], income: number[] = [], spend: number[] = []
  for (let i = 0; i < n; i++) {
    const a = clamp(round(38 + 10 * g(), 1), 18, 70)
    const inc = round(15 + 0.9 * a + 8 * g(), 1)
    const sp = round(Math.max(0.2, 2 + 0.12 * inc + 0.6 * g()), 1)
    age.push(a); income.push(inc); spend.push(sp)
  }
  const m = Math.round(rate * n)
  const lo = Math.min(...income), hi = Math.max(...income)
  const score = income.map((inc, i) => {
    if (mechanism === 'MCAR') return r()
    if (mechanism === 'MAR') return (age[i] - 18) / 52 + 0.5 * r()
    return (inc - lo) / (hi - lo) + 0.3 * r()
  })
  const order = income.map((_, i) => i).sort((a, b) => score[b] - score[a] || a - b)
  const missing = new Set(order.slice(0, m))
  const missingIdx = [...missing].sort((a, b) => a - b)
  const incomeMissing: NumCell[] = income.map((v, i) => (missing.has(i) ? null : v))
  return { n, mechanism, age, spend, income, incomeMissing, missingIdx }
}

// ================================================================ 3. OUTLIER DETECTION

/** Classic z-scores (x - mean) / sd with the sample standard deviation. Returns zeros when sd = 0. */
export function zScores(v: number[]): number[] {
  if (v.length < 2) return v.map(() => 0)
  const m = v.reduce((a, b) => a + b, 0) / v.length
  const sd = Math.sqrt(v.reduce((s, x) => s + (x - m) ** 2, 0) / (v.length - 1))
  return sd > 0 ? v.map(x => (x - m) / sd) : v.map(() => 0)
}

/** Modified z-score 0.6745 (x - median) / MAD; infinite when MAD = 0 and x differs from the median. */
export function modifiedZ(v: number[]): number[] {
  const med = median(v)
  const madV = median(v.map(x => Math.abs(x - med)))
  if (madV === 0) return v.map(x => (x === med ? 0 : x > med ? Infinity : -Infinity))
  return v.map(x => (0.6745 * (x - med)) / madV)
}

/** Tukey's fence rule on one variable. */
export function tukeyFlags(v: number[], k = 1.5): boolean[] {
  const q1 = quantile(v, 0.25), q3 = quantile(v, 0.75), i = q3 - q1
  const lo = q1 - k * i, hi = q3 + k * i
  return v.map(x => x < lo || x > hi)
}

/** Student t CDF via the regularised incomplete beta function. */
export function tCdf(t: number, df: number): number {
  if (!(df > 0)) throw new RangeError('tCdf: df must be positive')
  if (t === 0) return 0.5
  const x = df / (df + t * t)
  const tail = 0.5 * betainc(x, df / 2, 0.5)
  return t > 0 ? 1 - tail : tail
}
export function tQuantile(p: number, df: number): number {
  if (!(p > 0 && p < 1)) throw new RangeError('tQuantile: p must lie in (0, 1)')
  if (!(df > 0)) throw new RangeError('tQuantile: df must be positive')
  if (p === 0.5) return 0
  const upper = p > 0.5
  const target = upper ? p : 1 - p
  let lo = 0, hi = 1
  while (tCdf(hi, df) < target && hi < 1e8) hi *= 2
  for (let it = 0; it < 200; it++) { const mid = 0.5 * (lo + hi); if (tCdf(mid, df) < target) lo = mid; else hi = mid }
  const q = 0.5 * (lo + hi)
  return upper ? q : -q
}

function gser(a: number, x: number): number {
  let ap = a, sum = 1 / a, del = sum
  for (let n = 1; n <= 500; n++) { ap++; del *= x / ap; sum += del; if (Math.abs(del) < Math.abs(sum) * 1e-15) break }
  return sum * Math.exp(-x + a * Math.log(x) - lgamma(a))
}
function gcf(a: number, x: number): number {
  const FPMIN = 1e-300
  let b = x + 1 - a, c = 1 / FPMIN, d = 1 / b, h = d
  for (let i = 1; i <= 500; i++) {
    const an = -i * (i - a); b += 2
    d = an * d + b; if (Math.abs(d) < FPMIN) d = FPMIN
    c = b + an / c; if (Math.abs(c) < FPMIN) c = FPMIN
    d = 1 / d; const del = d * c; h *= del
    if (Math.abs(del - 1) < 1e-15) break
  }
  return Math.exp(-x + a * Math.log(x) - lgamma(a)) * h
}
/** Regularised lower incomplete gamma P(a, x). */
export function gammaincP(a: number, x: number): number {
  if (!(a > 0)) throw new RangeError('gammaincP: a must be positive')
  if (x < 0) throw new RangeError('gammaincP: x must be non-negative')
  if (x === 0) return 0
  return x < a + 1 ? gser(a, x) : 1 - gcf(a, x)
}
export function chi2Cdf(x: number, df: number): number {
  if (!(df > 0)) throw new RangeError('chi2Cdf: df must be positive')
  if (x < 0) throw new RangeError('chi2Cdf: x must be non-negative')
  return gammaincP(df / 2, x / 2)
}
export const chi2Survival = (x: number, df: number): number => 1 - chi2Cdf(x, df)
export function chi2Quantile(p: number, df: number): number {
  if (!(p > 0 && p < 1)) throw new RangeError('chi2Quantile: p must lie in (0, 1)')
  if (!(df > 0)) throw new RangeError('chi2Quantile: df must be positive')
  let lo = 0, hi = 1
  while (chi2Cdf(hi, df) < p && hi < 1e12) hi *= 2
  for (let it = 0; it < 200; it++) { const mid = 0.5 * (lo + hi); if (chi2Cdf(mid, df) < p) lo = mid; else hi = mid }
  return 0.5 * (lo + hi)
}

/** Grubbs' test for a single outlier (two-sided, alpha = 0.05 by default). */
export function grubbs(v: number[], alpha = 0.05): { G: number; critical: number; index: number; isOutlier: boolean } {
  const n = v.length
  if (n < 3) throw new RangeError('grubbs: at least three observations are required')
  const m = v.reduce((a, b) => a + b, 0) / n
  const sd = Math.sqrt(v.reduce((s, x) => s + (x - m) ** 2, 0) / (n - 1))
  if (sd === 0) return { G: 0, critical: 0, index: 0, isOutlier: false }
  let index = 0, best = -1
  v.forEach((x, i) => { const d = Math.abs(x - m); if (d > best) { best = d; index = i } })
  const G = best / sd
  const t = tQuantile(1 - alpha / (2 * n), n - 2)
  const critical = ((n - 1) / Math.sqrt(n)) * Math.sqrt((t * t) / (n - 2 + t * t))
  return { G, critical, index, isOutlier: G > critical }
}

/** Sample covariance matrix (columns are variables, rows observations). */
export function covMatrix(X: number[][]): number[][] {
  if (X.length < 2) throw new RangeError('covMatrix: at least two observations are required')
  const p = X[0].length
  if (X.some(r => r.length !== p)) throw new RangeError('covMatrix: ragged matrix')
  const mu = Array.from({ length: p }, (_, j) => X.reduce((s, r) => s + r[j], 0) / X.length)
  return Array.from({ length: p }, (_, j) => Array.from({ length: p }, (_, k) => X.reduce((s, r) => s + (r[j] - mu[j]) * (r[k] - mu[k]), 0) / (X.length - 1)))
}

/** Classical Mahalanobis distances using the sample mean and sample covariance (inverse by Gauss-Jordan). */
export function mahalanobis(X: number[][]): { mu: number[]; cov: number[][]; d2: number[]; d: number[] } {
  if (X.length < 2) throw new RangeError('mahalanobis: at least two observations are required')
  const p = X[0].length
  const mu = Array.from({ length: p }, (_, j) => X.reduce((s, r) => s + r[j], 0) / X.length)
  const cov = covMatrix(X)
  const inv = invRidge(cov)
  const d2 = X.map(r => { const diff = r.map((v, j) => v - mu[j]); const t = matVecLocal(inv, diff); return diff.reduce((s, d, j) => s + d * t[j], 0) })
  return { mu, cov, d2, d: d2.map(v => Math.sqrt(Math.max(0, v))) }
}
/** Mahalanobis distance of a single point from a given centre and covariance. */
export function mahalanobisAt(x: number[], mu: number[], cov: number[][]): number {
  if (x.length !== mu.length || cov.length !== mu.length) throw new RangeError('mahalanobisAt: dimension mismatch')
  const inv = invRidge(cov)
  const diff = x.map((v, j) => v - mu[j]); const t = matVecLocal(inv, diff)
  return Math.sqrt(Math.max(0, diff.reduce((s, d, j) => s + d * t[j], 0)))
}

/** Local Outlier Factor (Breunig et al., 2000) with Euclidean distance and k neighbours. */
export function lof(X: number[][], k: number): { lof: number[]; lrd: number[]; kDistance: number[] } {
  const n = X.length
  if (n < 2) throw new RangeError('lof: at least two points are required')
  if (!Number.isInteger(k) || k < 1 || k > n - 1) throw new RangeError('lof: k must be an integer between 1 and n - 1')
  const p = X[0].length
  const dist = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => {
    if (i === j) return 0
    let s = 0
    for (let q = 0; q < p; q++) s += (X[i][q] - X[j][q]) ** 2
    return Math.sqrt(s)
  }))
  const kDistance: number[] = [], neighbours: number[][] = []
  for (let i = 0; i < n; i++) {
    const ds = dist[i].map((d, j) => ({ d, j })).filter(e => e.j !== i).sort((a, b) => a.d - b.d || a.j - b.j)
    kDistance.push(ds[k - 1].d)
    neighbours.push(ds.filter(e => e.d <= ds[k - 1].d).map(e => e.j))
  }
  const lrd = X.map((_, i) => {
    const meanReach = neighbours[i].reduce((s, j) => s + Math.max(kDistance[j], dist[i][j]), 0) / neighbours[i].length
    return meanReach > 0 ? 1 / meanReach : Infinity
  })
  const lofV = X.map((_, i) => neighbours[i].reduce((s, j) => s + lrd[j], 0) / neighbours[i].length / lrd[i])
  return { lof: lofV, lrd, kDistance }
}

interface IsoNode { size: number; col?: number; split?: number; left?: IsoNode; right?: IsoNode }
function harmonic(i: number): number { return i <= 1 ? 0 : Math.log(i) + 0.5772156649015329 }
const isoPathFactor = (n: number): number => (n <= 1 ? 0 : 2 * harmonic(n - 1) - (2 * (n - 1)) / n)
function buildIsoTree(idx: number[], X: number[][], depth: number, limit: number, r: () => number): IsoNode {
  if (depth >= limit || idx.length <= 1) return { size: idx.length }
  const p = X[0].length
  const cols: number[] = []
  for (let c = 0; c < p; c++) {
    let lo = Infinity, hi = -Infinity
    for (const i of idx) { const v = X[i][c]; if (v < lo) lo = v; if (v > hi) hi = v }
    if (hi > lo) cols.push(c)
  }
  if (!cols.length) return { size: idx.length }
  const col = cols[Math.floor(r() * cols.length)]
  let lo = Infinity, hi = -Infinity
  for (const i of idx) { const v = X[i][col]; if (v < lo) lo = v; if (v > hi) hi = v }
  const split = lo + r() * (hi - lo)
  const leftIdx = idx.filter(i => X[i][col] < split), rightIdx = idx.filter(i => X[i][col] >= split)
  if (!leftIdx.length || !rightIdx.length) return { size: idx.length }
  return { size: idx.length, col, split, left: buildIsoTree(leftIdx, X, depth + 1, limit, r), right: buildIsoTree(rightIdx, X, depth + 1, limit, r) }
}
function isoPath(node: IsoNode, x: number[], depth: number): number {
  if (node.left === undefined || node.right === undefined) return depth + isoPathFactor(node.size)
  return isoPath(x[node.col!] < node.split! ? node.left : node.right, x, depth + 1)
}
/**
 * Isolation Forest anomaly score (Liu, Ting & Zhou, 2008), deterministic given the seed.
 * Score in (0, 1): values above 0.5 are candidates for inspection; 1 is maximally isolated.
 */
export function isolationScores(X: number[][], opts: { trees?: number; subsample?: number; seed?: number } = {}): number[] {
  const n = X.length
  if (n < 2) throw new RangeError('isolationScores: at least two points are required')
  const trees = opts.trees ?? 100, seed = opts.seed ?? 42
  const m = Math.max(2, Math.min(opts.subsample ?? 64, n))
  const r = rng(seed)
  const limit = Math.ceil(Math.log2(m))
  const forests: IsoNode[] = []
  for (let t = 0; t < trees; t++) {
    const idx = Array.from({ length: n }, (_, i) => i)
    for (let i = n - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); const tmp = idx[i]; idx[i] = idx[j]; idx[j] = tmp }
    forests.push(buildIsoTree(idx.slice(0, m), X, 0, limit, r))
  }
  const c = isoPathFactor(m) || 1
  return X.map(x => {
    const h = forests.reduce((s, t) => s + isoPath(t, x, 0), 0) / forests.length
    return 2 ** (-h / c)
  })
}

export interface OlsMulti { beta: number[]; fitted: number[]; residuals: number[]; sse: number; sst: number; r2: number; adjR2: number; s2: number; se: number[]; hDiag: number[] }
/** Ordinary least squares with an intercept by default. X is n x p predictors, y is length n. */
export function olsMulti(X: number[][], y: number[], intercept = true): OlsMulti {
  const n = X.length
  if (!n || y.length !== n) throw new RangeError('olsMulti: X and y must be non-empty and the same length')
  const p = X[0].length
  if (X.some(r => r.length !== p)) throw new RangeError('olsMulti: ragged X')
  const D = X.map((r, i) => (intercept ? [1, ...r] : [...r]))
  const d = D[0].length
  if (n < d) throw new RangeError('olsMulti: fewer observations than parameters')
  const XtX = Array.from({ length: d }, (_, a) => Array.from({ length: d }, (_, b) => D.reduce((s, r) => s + r[a] * r[b], 0)))
  const Xty = Array.from({ length: d }, (_, a) => D.reduce((s, r, i) => s + r[a] * y[i], 0))
  const inv = invRidge(XtX, 1e-12)
  const beta = matVecLocal(inv, Xty)
  const fitted = D.map(r => r.reduce((s, v, j) => s + v * beta[j], 0))
  const residuals = y.map((v, i) => v - fitted[i])
  const sse = residuals.reduce((s, e) => s + e * e, 0)
  const ybar = y.reduce((a, b) => a + b, 0) / n
  const sst = y.reduce((s, v) => s + (v - ybar) ** 2, 0)
  const r2 = sst > 0 ? 1 - sse / sst : sse === 0 ? 1 : 0
  const s2 = n > d ? sse / (n - d) : NaN
  const se = inv.map((row, j) => Math.sqrt(Math.max(0, s2 * row[j])))
  const hDiag = D.map(r => { const t = matVecLocal(inv, r); return r.reduce((s, v, j) => s + v * t[j], 0) })
  const adjR2 = n > d && sst > 0 ? 1 - (sse / (n - d)) / (sst / (n - 1)) : NaN
  return { beta, fitted, residuals, sse, sst, r2, adjR2, s2, se, hDiag }
}

/** Leverage h_ii of each observation (intercept included automatically). */
export function hatValues(X: number[][]): number[] {
  if (!X.length) throw new RangeError('hatValues: empty X')
  const y = X.map((_, i) => i)
  return olsMulti(X, y).hDiag
}

/** Cook's distance for each observation (intercept included automatically). */
export function cooksDistance(X: number[][], y: number[]): number[] {
  const fit = olsMulti(X, y)
  const p = X[0].length + 1
  if (!(fit.s2 > 0)) throw new RangeError("cooksDistance: residual variance is zero")
  return fit.residuals.map((e, i) => {
    const h = fit.hDiag[i]
    return h >= 1 ? Infinity : (e * e * h) / (p * fit.s2 * (1 - h) ** 2)
  })
}

// ================================================================ 4. FEATURE ENGINEERING

/** Box-Cox transform; requires strictly positive inputs. */
export function boxCox(x: number[], lambda: number): number[] {
  if (!x.length) throw new RangeError('boxCox: empty vector')
  if (x.some(v => !(v > 0))) throw new RangeError('boxCox: all values must be positive')
  return Math.abs(lambda) < 1e-10 ? x.map(v => Math.log(v)) : x.map(v => (v ** lambda - 1) / lambda)
}
/** Yeo-Johnson transform; defined for all real inputs. */
export function yeoJohnson(x: number[], lambda: number): number[] {
  if (!x.length) throw new RangeError('yeoJohnson: empty vector')
  return x.map(v => {
    if (v >= 0) return Math.abs(lambda) < 1e-10 ? Math.log(v + 1) : ((v + 1) ** lambda - 1) / lambda
    return Math.abs(lambda - 2) < 1e-10 ? -Math.log(1 - v) : -(((1 - v) ** (2 - lambda) - 1) / (2 - lambda))
  })
}
export interface LambdaProfile { lambda: number; loglik: number; profile: { lambda: number; loglik: number }[] }
/** Box-Cox lambda by profile likelihood: coarse grid on [-2, 2] then golden-section refinement. */
export function boxCoxLambda(x: number[]): LambdaProfile {
  if (!x.length) throw new RangeError('boxCoxLambda: empty vector')
  if (x.some(v => !(v > 0))) throw new RangeError('boxCoxLambda: all values must be positive')
  const n = x.length, sumLog = x.reduce((s, v) => s + Math.log(v), 0)
  const ll = (lam: number) => {
    const z = boxCox(x, lam)
    const m = z.reduce((a, b) => a + b, 0) / n
    const v = z.reduce((s, q) => s + (q - m) ** 2, 0) / n
    return v > 0 ? -0.5 * n * Math.log(v) + (lam - 1) * sumLog : -Infinity
  }
  const profile: { lambda: number; loglik: number }[] = []
  let bestLam = 0, bestLl = -Infinity
  for (let i = 0; i <= 40; i++) {
    const lam = -2 + i * 0.1
    const v = ll(lam)
    profile.push({ lambda: round(lam, 2), loglik: v })
    if (v > bestLl) { bestLl = v; bestLam = lam }
  }
  let a = bestLam - 0.1, b = bestLam + 0.1
  const phi = (Math.sqrt(5) - 1) / 2
  let c = b - phi * (b - a), d = a + phi * (b - a), fc = ll(c), fd = ll(d)
  for (let it = 0; it < 80; it++) {
    if (fc > fd) { b = d; d = c; fd = fc; c = b - phi * (b - a); fc = ll(c) }
    else { a = c; c = d; fc = fd; d = a + phi * (b - a); fd = ll(d) }
  }
  const lambda = 0.5 * (a + b)
  return { lambda, loglik: ll(lambda), profile }
}
/** Yeo-Johnson lambda by profile likelihood: coarse grid on [-2, 2] then golden-section refinement. */
export function yeoJohnsonLambda(x: number[]): LambdaProfile {
  if (!x.length) throw new RangeError('yeoJohnsonLambda: empty vector')
  const n = x.length
  const sumJacob = x.reduce((s, v) => s + Math.sign(v) * Math.log(Math.abs(v) + 1), 0)
  const ll = (lam: number) => {
    const z = yeoJohnson(x, lam)
    const m = z.reduce((a, b) => a + b, 0) / n
    const v = z.reduce((s, q) => s + (q - m) ** 2, 0) / n
    return v > 0 ? -0.5 * n * Math.log(v) + (lam - 1) * sumJacob : -Infinity
  }
  const profile: { lambda: number; loglik: number }[] = []
  let bestLam = 1, bestLl = -Infinity
  for (let i = 0; i <= 40; i++) {
    const lam = -2 + i * 0.1
    const v = ll(lam)
    profile.push({ lambda: round(lam, 2), loglik: v })
    if (v > bestLl) { bestLl = v; bestLam = lam }
  }
  let a = bestLam - 0.1, b = bestLam + 0.1
  const phi = (Math.sqrt(5) - 1) / 2
  let c = b - phi * (b - a), d = a + phi * (b - a), fc = ll(c), fd = ll(d)
  for (let it = 0; it < 80; it++) {
    if (fc > fd) { b = d; d = c; fd = fc; c = b - phi * (b - a); fc = ll(c) }
    else { a = c; c = d; fc = fd; d = a + phi * (b - a); fd = ll(d) }
  }
  const lambda = 0.5 * (a + b)
  return { lambda, loglik: ll(lambda), profile }
}

/** Equal-width binning on [min, max]; the last bin includes the maximum. */
export function equalWidthBins(x: number[], bins: number): { edges: number[]; bin: number[] } {
  if (!x.length) throw new RangeError('equalWidthBins: empty vector')
  if (!Number.isInteger(bins) || bins < 1) throw new RangeError('equalWidthBins: bins must be a positive integer')
  const lo = Math.min(...x), hi = Math.max(...x), w = (hi - lo) / bins
  const edges = Array.from({ length: bins + 1 }, (_, i) => lo + i * w)
  edges[bins] = hi
  return { edges, bin: x.map(v => (w === 0 ? 0 : Math.min(bins - 1, Math.floor((v - lo) / w)))) }
}
/** Quantile binning: edges are type-7 sample quantiles at i/bins; ties go to the lower bin, maximum to the last. */
export function quantileBins(x: number[], bins: number): { edges: number[]; bin: number[] } {
  if (!x.length) throw new RangeError('quantileBins: empty vector')
  if (!Number.isInteger(bins) || bins < 1) throw new RangeError('quantileBins: bins must be a positive integer')
  const edges = Array.from({ length: bins + 1 }, (_, i) => quantile(x, i / bins))
  return { edges, bin: x.map(v => { for (let b = 0; b < bins - 1; b++) if (v <= edges[b + 1]) return b; return bins - 1 }) }
}

/** Polynomial features [x, x^2, ..., x^degree] for one predictor. */
export function polyFeatures(x: number[], degree: number): number[][] {
  if (!Number.isInteger(degree) || degree < 1) throw new RangeError('polyFeatures: degree must be a positive integer')
  return x.map(v => Array.from({ length: degree }, (_, k) => v ** (k + 1)))
}
/** All pairwise products x_i * x_j (i < j) with readable column names. */
export function interactionFeatures(X: number[][], names: string[]): { columns: string[]; matrix: number[][] } {
  if (!X.length) throw new RangeError('interactionFeatures: empty matrix')
  const p = X[0].length
  if (names.length !== p) throw new RangeError('interactionFeatures: need one name per column')
  const columns: string[] = [], pairs: [number, number][] = []
  for (let i = 0; i < p; i++) for (let j = i + 1; j < p; j++) { columns.push(`${names[i]}*${names[j]}`); pairs.push([i, j]) }
  return { columns, matrix: X.map(r => pairs.map(([i, j]) => r[i] * r[j])) }
}
/** Cyclical encoding of a periodic variable: sin(2 pi v / period), cos(2 pi v / period). */
export function cyclicalEncode(values: number[], period: number): { sin: number[]; cos: number[] } {
  if (!(period > 0)) throw new RangeError('cyclicalEncode: period must be positive')
  return {
    sin: values.map(v => Math.sin((2 * Math.PI * v) / period)),
    cos: values.map(v => Math.cos((2 * Math.PI * v) / period)),
  }
}
/** Min-max scaling to [0, 1]; a constant column maps to zeros. */
export function minMaxScale(x: number[]): { z: number[]; min: number; max: number } {
  if (!x.length) throw new RangeError('minMaxScale: empty vector')
  const lo = Math.min(...x), hi = Math.max(...x), w = hi - lo
  return { z: x.map(v => (w === 0 ? 0 : (v - lo) / w)), min: lo, max: hi }
}
/** Robust scaling (x - median) / IQR. */
export function robustScale(x: number[]): { z: number[]; center: number; scale: number } {
  if (!x.length) throw new RangeError('robustScale: empty vector')
  const center = median(x), scale = quantile(x, 0.75) - quantile(x, 0.25)
  if (!(scale > 0)) throw new RangeError('robustScale: IQR is zero')
  return { z: x.map(v => (v - center) / scale), center, scale }
}
/**
 * Smoothed target (mean) encoding: (sum_y + smoothing * prior) / (count + smoothing).
 * With leaveOneOut the row's own target is removed from its category before smoothing.
 */
export function targetEncode(categories: (string | number)[], y: number[], smoothing = 10, leaveOneOut = false): { mapping: Record<string, number>; encoded: number[]; prior: number } {
  if (!categories.length || categories.length !== y.length) throw new RangeError('targetEncode: need one target per category')
  if (!(smoothing >= 0)) throw new RangeError('targetEncode: smoothing must be non-negative')
  const prior = y.reduce((a, b) => a + b, 0) / y.length
  const stats = new Map<string, { n: number; sum: number }>()
  categories.forEach((c, i) => { const k = String(c); const s = stats.get(k) ?? { n: 0, sum: 0 }; s.n++; s.sum += y[i]; stats.set(k, s) })
  const mapping: Record<string, number> = {}
  for (const [k, s] of stats) mapping[k] = (s.sum + smoothing * prior) / (s.n + smoothing)
  const encoded = categories.map((c, i) => {
    if (!leaveOneOut) return mapping[String(c)]
    const s = stats.get(String(c))!
    const denom = s.n - 1 + smoothing
    return denom === 0 ? prior : (s.sum - y[i] + smoothing * prior) / denom
  })
  return { mapping, encoded, prior }
}

/** Hash a token into one of `buckets` columns with 32-bit FNV-1a. */
export function hashBucket(token: string, buckets: number): number {
  if (!Number.isInteger(buckets) || buckets < 1) throw new RangeError('hashBucket: buckets must be a positive integer')
  return fnv1a32(new TextEncoder().encode(token)) % buckets
}

/** Plug-in mutual information (nats) between two discrete variables. */
export function mutualInformation(x: (string | number)[], y: (string | number)[]): number {
  if (!x.length || x.length !== y.length) throw new RangeError('mutualInformation: need two non-empty vectors of equal length')
  const n = x.length
  const cx = new Map<string, number>(), cy = new Map<string, number>(), cxy = new Map<string, number>()
  for (let i = 0; i < n; i++) {
    const a = String(x[i]), b = String(y[i])
    cx.set(a, (cx.get(a) ?? 0) + 1); cy.set(b, (cy.get(b) ?? 0) + 1); cxy.set(a + '\u0001' + b, (cxy.get(a + '\u0001' + b) ?? 0) + 1)
  }
  let mi = 0
  for (const [k, c] of cxy) {
    const [a, b] = k.split('\u0001')
    const pxy = c / n
    mi += pxy * Math.log(pxy / ((cx.get(a)! / n) * (cy.get(b)! / n)))
  }
  return Math.max(0, mi)
}

/** Pearson chi-square test of independence for a contingency table. */
export function chiSquareStat(table: number[][]): { stat: number; df: number; p: number } {
  if (!table.length || !table[0].length) throw new RangeError('chiSquareStat: empty table')
  const r = table.length, c = table[0].length
  if (table.some(row => row.length !== c)) throw new RangeError('chiSquareStat: ragged table')
  const total = table.flat().reduce((a, b) => a + b, 0)
  if (!(total > 0)) throw new RangeError('chiSquareStat: table has no counts')
  const rowSums = table.map(row => row.reduce((a, b) => a + b, 0))
  const colSums = Array.from({ length: c }, (_, j) => table.reduce((s, row) => s + row[j], 0))
  let stat = 0
  for (let i = 0; i < r; i++) for (let j = 0; j < c; j++) {
    const e = (rowSums[i] * colSums[j]) / total
    if (e === 0) { if (table[i][j] !== 0) return { stat: Infinity, df: (r - 1) * (c - 1), p: 0 }; continue }
    stat += (table[i][j] - e) ** 2 / e
  }
  const df = (r - 1) * (c - 1)
  return { stat, df, p: df > 0 ? chi2Survival(stat, df) : NaN }
}

/** Population variance of each column. */
export function varianceThreshold(X: number[][]): number[] {
  if (!X.length) throw new RangeError('varianceThreshold: empty matrix')
  const p = X[0].length
  return Array.from({ length: p }, (_, j) => {
    const m = X.reduce((s, r) => s + r[j], 0) / X.length
    return X.reduce((s, r) => s + (r[j] - m) ** 2, 0) / X.length
  })
}
/** Pearson correlation of each column of X with y. */
export function correlationWithTarget(X: number[][], y: number[]): number[] {
  if (!X.length || y.length !== X.length) throw new RangeError('correlationWithTarget: need one target per row')
  const p = X[0].length
  return Array.from({ length: p }, (_, j) => pearson(X.map(r => r[j]), y))
}

/** Coefficient of determination; returns 1 when y is constant and predicted exactly, otherwise 0. */
export function r2Score(yTrue: number[], yPred: number[]): number {
  if (!yTrue.length || yTrue.length !== yPred.length) throw new RangeError('r2Score: vectors must be non-empty and equal length')
  const m = yTrue.reduce((a, b) => a + b, 0) / yTrue.length
  const sst = yTrue.reduce((s, v) => s + (v - m) ** 2, 0), sse = yTrue.reduce((s, v, i) => s + (v - yPred[i]) ** 2, 0)
  return sst > 0 ? 1 - sse / sst : sse === 0 ? 1 : 0
}

/** K-fold cross-validated R^2 using pooled out-of-fold predictions (deterministic shuffle from the seed). */
export function cvR2(X: number[][], y: number[], k = 5, seed = 0): number {
  const n = X.length
  if (n < 4 || y.length !== n) throw new RangeError('cvR2: need at least four observations and matching y')
  if (!Number.isInteger(k) || k < 2 || k > n) throw new RangeError('cvR2: k must be an integer between 2 and n')
  const r = rng(seed)
  const idx = Array.from({ length: n }, (_, i) => i)
  for (let i = n - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); const t = idx[i]; idx[i] = idx[j]; idx[j] = t }
  const pred = Array(n).fill(0)
  for (let f = 0; f < k; f++) {
    const test = idx.filter((_, i) => i % k === f)
    const train = idx.filter((_, i) => i % k !== f)
    const fit = olsMulti(train.map(i => X[i]), train.map(i => y[i]))
    for (const i of test) pred[i] = fit.beta[0] + X[i].reduce((s, v, j) => s + v * fit.beta[j + 1], 0)
  }
  return r2Score(y, pred)
}

export interface HouseData { n: number; area: number[]; rooms: number[]; age: number[]; distance: number[]; neighbourhood: string[]; price: number[] }
/**
 * Reproducible synthetic house-price table. Price is generated multiplicatively:
 * log(price) = 3.0 + 0.011 area + 0.12 rooms - 0.006 age - 0.012 distance + neighbourhood effect + noise.
 * The raw price is therefore right-skewed and curved in area, while log(price) is linear in the features.
 */
export function syntheticHouses(n = 120, seed = 5): HouseData {
  const r = rng(seed), g = gauss(r)
  const effect: Record<string, number> = { A: 0.12, B: 0.06, C: 0, D: -0.06, E: -0.12 }
  const names = ['A', 'B', 'C', 'D', 'E']
  const area: number[] = [], rooms: number[] = [], age: number[] = [], distance: number[] = [], neighbourhood: string[] = [], price: number[] = []
  for (let i = 0; i < n; i++) {
    const a = clamp(round(120 + 45 * g(), 1), 35, 240)
    const rm = clamp(Math.round(3 + 0.8 * g()), 1, 7)
    const ag = clamp(round(18 + 12 * g(), 1), 0, 60)
    const ds = clamp(round(10 + 6 * g(), 1), 0.5, 35)
    const nb = names[Math.min(4, Math.floor(r() * 5))]
    const logPrice = 3.0 + 0.011 * a + 0.12 * rm - 0.006 * ag - 0.012 * ds + effect[nb] + 0.06 * g()
    area.push(a); rooms.push(rm); age.push(ag); distance.push(ds); neighbourhood.push(nb); price.push(round(Math.exp(logPrice), 2))
  }
  return { n, area, rooms, age, distance, neighbourhood, price }
}

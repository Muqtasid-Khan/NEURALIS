// Batch 8c numeric core: feature scaling, categorical encodings, dataset-card evaluation
// and preprocessing pipelines with leakage experiments. Pure TypeScript, deterministic.
import { olsMulti, hashBucket } from './dataprep'
import { quantile, median } from './datasci'
import { pearson, jacobiEigen, transpose, matMul } from './foundations'

// ---------------------------------------------------------------- shared helpers
const rng = (seed: number) => {
  let s = seed >>> 0
  return () => { s = (Math.imul(1664525, s) + 1013904223) >>> 0; return s / 4294967296 }
}
const gauss = (u: () => number) => {
  let spare: number | null = null
  return () => {
    if (spare !== null) { const v = spare; spare = null; return v }
    const u1 = Math.max(u(), 1e-12), u2 = u()
    const r = Math.sqrt(-2 * Math.log(u1)), th = 2 * Math.PI * u2
    spare = r * Math.sin(th)
    return r * Math.cos(th)
  }
}
const round = (x: number, d = 4) => { const k = 10 ** d; return Math.round(x * k) / k }
const clamp01 = (x: number) => Math.max(0, Math.min(1, x))
const mean = (v: number[]): number => v.reduce((a, b) => a + b, 0) / v.length
const sdSample = (v: number[]): number => {
  if (v.length < 2) return 0
  const m = mean(v)
  return Math.sqrt(v.reduce((s, x) => s + (x - m) ** 2, 0) / (v.length - 1))
}
const checkMatrix = (X: number[][], where: string): number => {
  if (!X.length || !X[0].length) throw new RangeError(where + ': empty matrix')
  const p = X[0].length
  if (X.some(r => r.length !== p)) throw new RangeError(where + ': ragged matrix')
  if (X.some(r => r.some(v => !Number.isFinite(v)))) throw new RangeError(where + ': non-finite value')
  return p
}

// ================================================================ 1. SCALING

export type ScaleMethod = 'standard' | 'minmax' | 'maxabs' | 'robust'

/** Column-wise scaler: z_j = (x_j - center_j) / scale_j. A zero spread is stored as scale 1 so the column maps to 0. */
export interface ColumnScaler { method: ScaleMethod; center: number[]; scale: number[] }

export function fitScaler(X: number[][], method: ScaleMethod): ColumnScaler {
  const p = checkMatrix(X, 'fitScaler')
  const center: number[] = [], scale: number[] = []
  for (let j = 0; j < p; j++) {
    const col = X.map(r => r[j])
    let c = 0, s = 1
    if (method === 'standard') { c = mean(col); s = sdSample(col) }
    else if (method === 'minmax') { c = Math.min(...col); s = Math.max(...col) - c }
    else if (method === 'maxabs') { c = 0; s = Math.max(...col.map(Math.abs)) }
    else if (method === 'robust') { c = median(col); s = quantile(col, 0.75) - quantile(col, 0.25) }
    else throw new RangeError('fitScaler: unknown method')
    center.push(c); scale.push(s > 0 ? s : 1)
  }
  return { method, center, scale }
}

export function applyScaler(X: number[][], s: ColumnScaler): number[][] {
  if (!X.length) return []
  if (X[0].length !== s.center.length) throw new RangeError('applyScaler: column count mismatch')
  return X.map(r => { if (r.length !== s.center.length) throw new RangeError('applyScaler: ragged matrix'); return r.map((v, j) => (v - s.center[j]) / s.scale[j]) })
}

export function standardize(x: number[]): { z: number[]; mean: number; sd: number } {
  if (!x.length) throw new RangeError('standardize: empty input')
  const m = mean(x), s = sdSample(x)
  return { z: s > 0 ? x.map(v => (v - m) / s) : x.map(() => 0), mean: m, sd: s }
}
export function minMaxScale(x: number[]): { z: number[]; min: number; max: number } {
  if (!x.length) throw new RangeError('minMaxScale: empty input')
  const lo = Math.min(...x), hi = Math.max(...x), w = hi - lo
  return { z: w > 0 ? x.map(v => (v - lo) / w) : x.map(() => 0), min: lo, max: hi }
}
export function maxAbsScale(x: number[]): { z: number[]; scale: number } {
  if (!x.length) throw new RangeError('maxAbsScale: empty input')
  const s = Math.max(...x.map(Math.abs))
  return { z: s > 0 ? x.map(v => v / s) : x.map(() => 0), scale: s }
}
export function robustScale(x: number[]): { z: number[]; center: number; scale: number } {
  if (!x.length) throw new RangeError('robustScale: empty input')
  const c = median(x), s = quantile(x, 0.75) - quantile(x, 0.25)
  return { z: s > 0 ? x.map(v => (v - c) / s) : x.map(() => 0), center: c, scale: s }
}

/** Row-wise unit-norm scaling (L1 or L2). A zero row stays zero. */
export function unitNormRows(X: number[][], norm: 'l1' | 'l2' = 'l2'): number[][] {
  if (!X.length) return []
  return X.map(r => {
    const n = norm === 'l1' ? r.reduce((s, v) => s + Math.abs(v), 0) : Math.sqrt(r.reduce((s, v) => s + v * v, 0))
    return n > 0 ? r.map(v => v / n) : r.map(() => 0)
  })
}

export function columnStats(Z: number[][]): { min: number; max: number; mean: number; sd: number }[] {
  const p = checkMatrix(Z, 'columnStats')
  return Array.from({ length: p }, (_, j) => {
    const col = Z.map(r => r[j])
    return { min: Math.min(...col), max: Math.max(...col), mean: mean(col), sd: sdSample(col) }
  })
}

/** Nearest neighbours by Euclidean distance, ties broken by the lower row index. */
export function nearestNeighbours(X: number[][], q: number[], k: number): { index: number; dist: number }[] {
  if (!X.length) throw new RangeError('nearestNeighbours: empty data')
  if (!Number.isInteger(k) || k < 1 || k > X.length) throw new RangeError('nearestNeighbours: k out of range')
  const d = X.map((r, i) => {
    if (r.length !== q.length) throw new RangeError('nearestNeighbours: dimension mismatch')
    return { index: i, dist: Math.sqrt(r.reduce((s, v, j) => s + (v - q[j]) ** 2, 0)) }
  })
  d.sort((a, b) => a.dist - b.dist || a.index - b.index)
  return d.slice(0, k)
}

/** Condition number of the normal-equation matrix X_aug^T X_aug / n (with an intercept column when requested). */
export function gramCondition(X: number[][], intercept = true): number {
  checkMatrix(X, 'gramCondition')
  const A = intercept ? X.map(r => [1, ...r]) : X
  const G = matMul(transpose(A), A).map(r => r.map(v => v / A.length))
  const eig = jacobiEigen(G)
  const lo = Math.min(...eig.values)
  return lo > 1e-12 ? Math.max(...eig.values) / lo : Infinity
}

export interface GdPath { losses: number[]; lr: number; beta: number[]; iterations: number }

/** Batch gradient descent on the mean squared error of y on [1, X], starting from zero coefficients. */
export function gdPath(X: number[][], y: number[], lr: number, steps: number, intercept = true): GdPath {
  const p = checkMatrix(X, 'gdPath')
  if (X.length !== y.length) throw new RangeError('gdPath: X and y lengths differ')
  if (!(lr > 0) || !Number.isFinite(lr)) throw new RangeError('gdPath: learning rate must be positive')
  if (!Number.isInteger(steps) || steps < 1) throw new RangeError('gdPath: steps must be a positive integer')
  const A = intercept ? X.map(r => [1, ...r]) : X
  const d = intercept ? p + 1 : p
  const beta = new Array<number>(d).fill(0)
  const n = y.length
  const lossOf = () => A.reduce((s, r, i) => s + (r.reduce((a, v, j) => a + v * beta[j], 0) - y[i]) ** 2, 0) / n
  const losses: number[] = [lossOf()]
  for (let t = 0; t < steps; t++) {
    const g = new Array<number>(d).fill(0)
    for (let i = 0; i < n; i++) {
      const pred = A[i].reduce((a, v, j) => a + v * beta[j], 0)
      const e = pred - y[i]
      for (let j = 0; j < d; j++) g[j] += (2 / n) * e * A[i][j]
    }
    for (let j = 0; j < d; j++) beta[j] -= lr * g[j]
    losses.push(lossOf())
  }
  return { losses, lr, beta, iterations: steps }
}

/** Reproducible customer table with three columns on very different scales: age (years), income (currency units), spend (0-10 score). */
export const SCALING_TABLE: { columns: string[]; rows: number[][] } = {
  columns: ['age', 'income', 'spend'],
  rows: [
    [25, 32000, 4.2],
    [32, 48000, 5.8],
    [41, 61000, 6.1],
    [29, 39000, 3.9],
    [55, 95000, 8.4],
    [47, 74000, 7.0],
    [38, 56000, 5.2],
    [61, 118000, 9.1],
    [34, 45000, 4.8],
    [52, 88000, 7.7],
  ],
}

// ================================================================ 2. ENCODING

export type EncodedValue = string | number

export interface OneHotSpec { columns: string[]; categories: EncodedValue[]; kept: EncodedValue[]; dropFirst: boolean; prefix: string }

/** One-hot (or dummy) specification. Categories are recorded in first-seen order; the first category is dropped when dropFirst is true. */
export function fitOneHot(values: EncodedValue[], opts: { dropFirst?: boolean; prefix?: string } = {}): OneHotSpec {
  if (!values.length) throw new RangeError('fitOneHot: empty input')
  const dropFirst = opts.dropFirst ?? false
  const prefix = opts.prefix ?? 'cat'
  const categories: EncodedValue[] = []
  for (const v of values) if (!categories.includes(v)) categories.push(v)
  if (categories.length < 2) throw new RangeError('fitOneHot: at least two categories are required')
  const kept = dropFirst ? categories.slice(1) : categories
  return { columns: kept.map(c => `${prefix}_${c}`), categories, kept, dropFirst, prefix }
}

/** Applies a stored one-hot specification. Unseen categories produce an all-zero row and are counted. */
export function applyOneHot(values: EncodedValue[], spec: OneHotSpec): { matrix: number[][]; unknown: number } {
  let unknown = 0
  const matrix = values.map(v => {
    if (!spec.categories.includes(v)) { unknown++; return spec.kept.map(() => 0) }
    return spec.kept.map(c => (c === v ? 1 : 0))
  })
  return { matrix, unknown }
}

/** Ordinal encoding against an explicit level order. Unknown levels raise RangeError. */
export function ordinalEncode(values: string[], order: string[]): number[] {
  if (!order.length || new Set(order).size !== order.length) throw new RangeError('ordinalEncode: order must contain distinct levels')
  const idx = new Map(order.map((v, i) => [v, i]))
  return values.map(v => { const k = idx.get(v); if (k === undefined) throw new RangeError('ordinalEncode: unknown level ' + v); return k })
}

/** Count (frequency) encoding: each category is replaced by how many rows carry it. */
export function countEncode(values: EncodedValue[]): { mapping: Record<string, number>; encoded: number[] } {
  if (!values.length) throw new RangeError('countEncode: empty input')
  const mapping: Record<string, number> = {}
  for (const v of values) mapping[String(v)] = (mapping[String(v)] ?? 0) + 1
  return { mapping, encoded: values.map(v => mapping[String(v)]) }
}

/** Binary encoding: the first-seen category index is written in base 2, least significant bit first. */
export function binaryEncode(values: EncodedValue[]): { columns: string[]; categories: EncodedValue[]; matrix: number[][] } {
  if (!values.length) throw new RangeError('binaryEncode: empty input')
  const categories: EncodedValue[] = []
  for (const v of values) if (!categories.includes(v)) categories.push(v)
  const bits = Math.max(1, Math.ceil(Math.log2(Math.max(2, categories.length))))
  const matrix = values.map(v => { const k = categories.indexOf(v); return Array.from({ length: bits }, (_, b) => (k >> b) & 1) })
  return { columns: Array.from({ length: bits }, (_, b) => 'bit' + b), categories, matrix }
}

/** Hashing trick: FNV-1a of the category string modulo B, written as an indicator over B columns. */
export function hashEncode(values: EncodedValue[], buckets: number): { columns: string[]; matrix: number[][]; collisions: number; distinct: number } {
  if (!values.length) throw new RangeError('hashEncode: empty input')
  if (!Number.isInteger(buckets) || buckets < 1) throw new RangeError('hashEncode: buckets must be a positive integer')
  const matrix = values.map(v => { const h = hashBucket(String(v), buckets); return Array.from({ length: buckets }, (_, b) => (b === h ? 1 : 0)) })
  const seen = new Map<number, Set<string>>()
  for (const v of values) { const h = hashBucket(String(v), buckets); if (!seen.has(h)) seen.set(h, new Set()); seen.get(h)!.add(String(v)) }
  let collisions = 0
  for (const s of seen.values()) collisions += s.size - 1
  return { columns: Array.from({ length: buckets }, (_, b) => 'h' + b), matrix, collisions, distinct: new Set(values.map(String)).size }
}

/** Rank of a matrix by Gaussian elimination with partial pivoting. */
export function matrixRank(A: number[][], tol = 1e-9): number {
  if (!A.length) return 0
  const p = A[0].length
  if (A.some(r => r.length !== p)) throw new RangeError('matrixRank: ragged matrix')
  const M = A.map(r => [...r])
  let rank = 0
  for (let c = 0; c < p && rank < M.length; c++) {
    let piv = rank
    for (let i = rank + 1; i < M.length; i++) if (Math.abs(M[i][c]) > Math.abs(M[piv][c])) piv = i
    if (Math.abs(M[piv][c]) <= tol) continue
    const tmp = M[rank]; M[rank] = M[piv]; M[piv] = tmp
    for (let i = rank + 1; i < M.length; i++) {
      const f = M[i][c] / M[rank][c]
      for (let j = c; j < p; j++) M[i][j] -= f * M[rank][j]
    }
    rank++
  }
  return rank
}

export function matrixStats(M: number[][]): { rows: number; cols: number; nnz: number; density: number; bytes: number } {
  const rows = M.length, cols = rows ? M[0].length : 0
  let nnz = 0
  for (const r of M) for (const v of r) if (v !== 0) nnz++
  return { rows, cols, nnz, density: rows * cols ? nnz / (rows * cols) : 0, bytes: rows * cols * 8 }
}

/** Reproducible subscriber table for encoding examples: plan, education (ordered), channel, city and a numeric target spend. */
export const ENCODING_TABLE: { columns: string[]; rows: (string | number)[][] } = {
  columns: ['plan', 'education', 'channel', 'city', 'spend'],
  rows: [
    ['basic', 'high_school', 'web', 'Lahore', 42],
    ['plus', 'bachelor', 'app', 'Karachi', 78],
    ['pro', 'master', 'web', 'Lahore', 120],
    ['basic', 'bachelor', 'store', 'Multan', 55],
    ['plus', 'master', 'app', 'Karachi', 92],
    ['pro', 'phd', 'web', 'Islamabad', 135],
    ['basic', 'high_school', 'app', 'Multan', 38],
    ['plus', 'bachelor', 'store', 'Lahore', 70],
    ['pro', 'master', 'app', 'Karachi', 110],
    ['basic', 'high_school', 'web', 'Quetta', 35],
    ['plus', 'phd', 'web', 'Islamabad', 105],
    ['pro', 'bachelor', 'store', 'Lahore', 98],
    ['basic', 'bachelor', 'app', 'Quetta', 48],
    ['plus', 'master', 'store', 'Multan', 85],
    ['pro', 'phd', 'app', 'Islamabad', 128],
    ['basic', 'high_school', 'store', 'Karachi', 45],
  ],
}
export const EDUCATION_ORDER = ['high_school', 'bachelor', 'master', 'phd']

// ================================================================ 3. DATASET REPOSITORY

export type TaskType = 'classification' | 'regression' | 'clustering' | 'other'
export type LicenseType = 'cc0' | 'mit' | 'cc-by' | 'cc-by-nc' | 'odbl' | 'research-only' | 'unknown'
export type CollectionMethod = 'observed' | 'survey' | 'scraped' | 'synthetic' | 'derived'
export type DocKey = 'description' | 'schema' | 'provenance' | 'license' | 'preprocessing' | 'limitations' | 'citation'
export const DOC_KEYS: DocKey[] = ['description', 'schema', 'provenance', 'license', 'preprocessing', 'limitations', 'citation']
export const DOC_LABELS: Record<DocKey, string> = {
  description: 'Description and intended use', schema: 'Schema and data dictionary', provenance: 'Provenance and collection method', license: 'Licence and reuse terms',
  preprocessing: 'Preprocessing and cleaning steps', limitations: 'Known limitations and biases', citation: 'Citation and contact',
}
export const LICENSE_LABEL: Record<LicenseType, string> = {
  cc0: 'CC0 1.0 (public domain dedication)', mit: 'MIT (permissive software licence)', 'cc-by': 'CC BY 4.0 (attribution)',
  odbl: 'ODbL (share-alike database licence)', 'cc-by-nc': 'CC BY-NC 4.0 (attribution, no commercial use)', 'research-only': 'Research use only (custom terms)', unknown: 'Unknown or internal-only terms',
}

export interface DatasetCard {
  id: string; name: string; domain: string; source: string; year: number; license: string; licenseType: LicenseType
  rows: number; features: number; target: string; task: TaskType; missingPct: number | null; majorityShare: number | null
  docs: Record<DocKey, boolean>; version: string; checksum: string; personalData: boolean; collection: CollectionMethod
  limitations: string[]; summary: string; warnings?: string[]
}

/**
 * Seven synthetic catalogue entries for teaching dataset evaluation. They are modelled on the documentation fields of real
 * repositories; the names, numbers and sources are invented and are not claims about any real dataset.
 */
export const DATASET_CARDS: DatasetCard[] = [
  {
    id: 'city-bikes', name: 'City Bike Trips', domain: 'Mobility', source: 'City Open Data Portal (synthetic example)', year: 2023,
    license: 'CC BY 4.0', licenseType: 'cc-by', rows: 48210, features: 11, target: 'trip_duration_min', task: 'regression', missingPct: 1.8, majorityShare: null,
    docs: { description: true, schema: true, provenance: true, license: true, preprocessing: false, limitations: true, citation: true },
    version: 'v2.1', checksum: '9f3c1a7e', personalData: false, collection: 'observed',
    limitations: ['Trips shorter than one minute are removed by the publisher', 'Only stations inside the ring road are covered', 'Weather variables are not included'],
    summary: 'Dock-based bike share trips with start and end station, time of day and duration.',
  },
  {
    id: 'clinic-no-show', name: 'Clinic Appointment Attendance', domain: 'Health', source: 'Regional Health Authority (synthetic example)', year: 2021,
    license: 'CC BY-NC 4.0', licenseType: 'cc-by-nc', rows: 1840, features: 9, target: 'attended', task: 'classification', missingPct: 12.4, majorityShare: 0.79,
    docs: { description: true, schema: true, provenance: true, license: true, preprocessing: false, limitations: true, citation: false },
    version: 'v1.0', checksum: '4b8e2d90', personalData: true, collection: 'survey',
    limitations: ['Patients who never booked are absent', 'Attendance is recorded by reception staff and can be wrong', 'Contains sensitive health attributes'],
    summary: 'Booked appointments with attendance flag, age band, referral source and waiting time.',
  },
  {
    id: 'ticket-labels', name: 'Support Ticket Categories', domain: 'Software', source: 'Company ticketing export (synthetic example)', year: 2024,
    license: 'Internal use only', licenseType: 'unknown', rows: 9120, features: 5, target: 'category', task: 'classification', missingPct: 3.1, majorityShare: 0.41,
    docs: { description: true, schema: true, provenance: false, license: false, preprocessing: true, limitations: false, citation: false },
    version: '2024-06', checksum: 'c17a55e2', personalData: false, collection: 'derived',
    limitations: ['Labels were assigned by a single support agent', 'Only one product line is represented'],
    summary: 'Ticket subject, channel, priority and queue with a single human category label.',
  },
  {
    id: 'sensor-air', name: 'Air Quality Sensor Hourly', domain: 'Environment', source: 'Municipal sensor network (synthetic example)', year: 2022,
    license: 'CC0 1.0', licenseType: 'cc0', rows: 87600, features: 8, target: 'pm25', task: 'regression', missingPct: 6.5, majorityShare: null,
    docs: { description: true, schema: true, provenance: true, license: true, preprocessing: true, limitations: true, citation: true },
    version: 'v3', checksum: 'e2d49b71', personalData: false, collection: 'observed',
    limitations: ['Sensors are clustered in the city centre', 'Calibration drifts between maintenance visits', 'Hourly gaps during sensor outages'],
    summary: 'Hourly readings of particulate matter, temperature and humidity from fixed monitoring stations.',
  },
  {
    id: 'house-listing', name: 'Housing Listings Snapshot', domain: 'Housing', source: 'Property listing site (synthetic example)', year: 2020,
    license: 'CC BY 4.0', licenseType: 'cc-by', rows: 520, features: 14, target: 'price', task: 'regression', missingPct: 22.7, majorityShare: null,
    docs: { description: true, schema: true, provenance: true, license: true, preprocessing: true, limitations: true, citation: true },
    version: 'v1.2', checksum: '7a0c9f34', personalData: false, collection: 'scraped',
    limitations: ['Listings are asking prices, not sale prices', 'Duplicate listings were removed with a rule, not verified', 'Collected during a single month of one city'],
    summary: 'Asking price, floor area, rooms, location and age for advertised homes.',
  },
  {
    id: 'survey-wellbeing', name: 'Student Wellbeing Survey', domain: 'Education', source: 'University survey (synthetic example)', year: 2023,
    license: 'Research use only', licenseType: 'research-only', rows: 310, features: 42, target: 'wellbeing_score', task: 'regression', missingPct: 8.9, majorityShare: null,
    docs: { description: true, schema: false, provenance: true, license: true, preprocessing: false, limitations: true, citation: false },
    version: 'v0.9', checksum: 'unknown', personalData: true, collection: 'survey',
    limitations: ['Self-reported answers', 'Volunteer bias: 310 of 1200 invited students responded', 'Free-text comments may identify respondents'],
    summary: 'Questionnaire scores on sleep, workload and support, with free-text comments.',
  },
  {
    id: 'retail-orders', name: 'Retail Order Lines', domain: 'Retail', source: 'Retail analytics team (synthetic example)', year: 2024,
    license: 'MIT', licenseType: 'mit', rows: 24000, features: 12, target: 'returned', task: 'classification', missingPct: 4.2, majorityShare: 0.62,
    docs: { description: true, schema: true, provenance: true, license: true, preprocessing: true, limitations: false, citation: false },
    version: 'v1.0', checksum: '3d5f8a12', personalData: false, collection: 'derived',
    limitations: ['Returns are recorded only for orders with a registered account', 'Prices are in nominal currency units, not adjusted for inflation'],
    summary: 'Order lines with product category, channel, quantity and a return flag.',
  },
]

export interface Requirement {
  task: 'any' | 'classification' | 'regression'
  minRows: number
  maxMissingPct: number
  licenses: LicenseType[]
  allowPersonalData: boolean
  maxMajorityShare: number
}
export const DEFAULT_REQUIREMENT: Requirement = { task: 'any', minRows: 1000, maxMissingPct: 15, licenses: ['cc0', 'mit', 'cc-by', 'odbl'], allowPersonalData: false, maxMajorityShare: 0.7 }

export interface Check { id: string; label: string; pass: boolean; detail: string; weight: number }

/** Provenance and documentation-integrity checks with fixed weights (total 12). */
export function provenanceChecks(card: DatasetCard): { score: number; checks: Check[] } {
  const validChecksum = /^[0-9a-f]{8,}$/i.test(card.checksum)
  const checks: Check[] = [
    { id: 'source', label: 'Named source or publisher', pass: card.source.trim().length > 0, detail: card.source || 'no source recorded', weight: 2 },
    { id: 'year', label: 'Publication year plausible', pass: Number.isInteger(card.year) && card.year >= 1990 && card.year <= 2026, detail: String(card.year), weight: 1 },
    { id: 'version', label: 'Version identifier', pass: card.version.trim().length > 0, detail: card.version || 'none', weight: 1 },
    { id: 'checksum', label: 'Content checksum (8 or more hex digits)', pass: validChecksum, detail: card.checksum, weight: 2 },
    { id: 'provdoc', label: 'Provenance documented in the card', pass: card.docs.provenance, detail: card.docs.provenance ? 'documented' : 'missing', weight: 2 },
    { id: 'schema', label: 'Schema documented in the card', pass: card.docs.schema, detail: card.docs.schema ? 'documented' : 'missing', weight: 1 },
    { id: 'citation', label: 'Citation or contact given', pass: card.docs.citation, detail: card.docs.citation ? 'given' : 'missing', weight: 1 },
    { id: 'license', label: 'Licence recognised', pass: card.licenseType !== 'unknown', detail: LICENSE_LABEL[card.licenseType], weight: 2 },
  ]
  const total = checks.reduce((s, c) => s + c.weight, 0)
  const passed = checks.reduce((s, c) => s + (c.pass ? c.weight : 0), 0)
  return { score: passed / total, checks }
}

export interface Suitability {
  overall: number
  verdict: 'suitable' | 'caveats' | 'unsuitable'
  components: { id: string; label: string; score: number; weight: number }[]
  failures: string[]
  warnings: string[]
  docsPresent: number
}

const SUIT_WEIGHTS = { task: 0.2, size: 0.1, completeness: 0.1, balance: 0.1, license: 0.15, documentation: 0.15, provenance: 0.1, privacy: 0.1 } as const

/** Weighted suitability of a dataset card against a stated requirement, with hard failures and soft warnings. */
export function suitability(card: DatasetCard, req: Requirement = DEFAULT_REQUIREMENT): Suitability {
  if (!(req.minRows > 0)) throw new RangeError('suitability: minRows must be positive')
  if (!(req.maxMissingPct >= 0 && req.maxMissingPct <= 100)) throw new RangeError('suitability: maxMissingPct must be in [0, 100]')
  if (!(req.maxMajorityShare > 0 && req.maxMajorityShare <= 1)) throw new RangeError('suitability: maxMajorityShare must be in (0, 1]')
  const taskScore = req.task === 'any' || card.task === req.task ? 1 : 0
  const sizeScore = clamp01(Math.log(Math.max(card.rows, 1)) / Math.log(Math.max(req.minRows, 10)))
  const completenessScore = card.missingPct === null ? 0 : clamp01(1 - card.missingPct / 100)
  const balanceUnknown = card.task === 'classification' && card.majorityShare === null
  const balanceScore = balanceUnknown ? 0 : card.majorityShare === null ? 1 : card.majorityShare <= 0.5 ? 1 : clamp01(1 - (card.majorityShare - 0.5) / 0.5)
  const licenseScore = req.licenses.includes(card.licenseType) ? 1 : 0
  const docsPresent = DOC_KEYS.filter(k => card.docs[k]).length
  const docsScore = docsPresent / DOC_KEYS.length
  const prov = provenanceChecks(card).score
  const privacyScore = !card.personalData ? 1 : req.allowPersonalData ? 0.6 : 0
  const components = [
    { id: 'task', label: 'Task fit', score: taskScore, weight: SUIT_WEIGHTS.task },
    { id: 'size', label: 'Size against minimum', score: sizeScore, weight: SUIT_WEIGHTS.size },
    { id: 'completeness', label: 'Completeness', score: completenessScore, weight: SUIT_WEIGHTS.completeness },
    { id: 'balance', label: 'Class balance', score: balanceScore, weight: SUIT_WEIGHTS.balance },
    { id: 'license', label: 'Licence compatibility', score: licenseScore, weight: SUIT_WEIGHTS.license },
    { id: 'documentation', label: 'Documentation', score: docsScore, weight: SUIT_WEIGHTS.documentation },
    { id: 'provenance', label: 'Provenance', score: prov, weight: SUIT_WEIGHTS.provenance },
    { id: 'privacy', label: 'Privacy policy fit', score: privacyScore, weight: SUIT_WEIGHTS.privacy },
  ]
  const overall = components.reduce((s, c) => s + c.score * c.weight, 0)
  const failures: string[] = [], warnings: string[] = []
  if (taskScore === 0) failures.push(`Task mismatch: the card declares ${card.task}, the requirement asks for ${req.task}.`)
  if (card.rows < req.minRows) failures.push(`Too small: ${card.rows} rows against a minimum of ${req.minRows}.`)
  if (balanceUnknown) failures.push('Class balance is not verified, so the imbalance limit cannot be checked.')
  if (card.missingPct === null) failures.push('Missing-value share is not verified, so the limit cannot be checked.')
  else if (card.missingPct > req.maxMissingPct) failures.push(`Too many missing values: ${card.missingPct}% against a maximum of ${req.maxMissingPct}%.`)
  if (card.majorityShare !== null && card.majorityShare > req.maxMajorityShare) failures.push(`Class imbalance: the majority class holds ${(card.majorityShare * 100).toFixed(0)}% of rows against a maximum of ${(req.maxMajorityShare * 100).toFixed(0)}%.`)
  if (licenseScore === 0) failures.push(`Licence not permitted: ${LICENSE_LABEL[card.licenseType]}.`)
  if (card.personalData && !req.allowPersonalData) failures.push('Contains personal data, which the requirement does not allow.')
  warnings.push(...(card.warnings ?? []))
  const missingDocs = DOC_KEYS.filter(k => !card.docs[k])
  if (missingDocs.length) warnings.push('Documentation gaps: ' + missingDocs.map(k => DOC_LABELS[k].toLowerCase()).join('; ') + '.')
  if (!/^[0-9a-f]{8,}$/i.test(card.checksum)) warnings.push('No valid content checksum: pin the version and hash before reuse.')
  if (card.collection === 'scraped') warnings.push('Scraped data: confirm terms of service and robots.txt permissions before reuse.')
  if (card.personalData && req.allowPersonalData) warnings.push('Contains personal data: confirm consent, purpose limitation and anonymisation before modelling.')
  if (card.licenseType === 'odbl' && req.licenses.includes('odbl')) warnings.push('Share-alike licence: derived datasets must be released under compatible terms.')
  const verdict: Suitability['verdict'] = failures.length ? 'unsuitable' : (warnings.length || overall < 0.85) ? 'caveats' : 'suitable'
  return { overall, verdict, components, failures, warnings, docsPresent }
}

export function rankDatasets(cards: DatasetCard[], req: Requirement = DEFAULT_REQUIREMENT): { id: string; name: string; overall: number; verdict: Suitability['verdict'] }[] {
  return cards.map(c => ({ id: c.id, name: c.name, overall: suitability(c, req).overall, verdict: suitability(c, req).verdict }))
    .sort((a, b) => b.overall - a.overall || a.id.localeCompare(b.id))
}

// ================================================================ 4. PREPROCESSING AND LEAKAGE

export interface Split { train: number[]; test: number[] }

/** Deterministic shuffled train/test split of the row indices 0..n-1. */
export function trainTestSplit(n: number, testFraction = 0.25, seed = 0): Split {
  if (!Number.isInteger(n) || n < 2) throw new RangeError('trainTestSplit: n must be an integer of at least 2')
  if (!(testFraction > 0 && testFraction < 1)) throw new RangeError('trainTestSplit: testFraction must be in (0, 1)')
  const r = rng(seed)
  const idx = Array.from({ length: n }, (_, i) => i)
  for (let i = n - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); const t = idx[i]; idx[i] = idx[j]; idx[j] = t }
  const nTest = Math.max(1, Math.min(n - 1, Math.round(n * testFraction)))
  return { train: idx.slice(nTest).sort((a, b) => a - b), test: idx.slice(0, nTest).sort((a, b) => a - b) }
}

/** Class-stratified split: each class contributes about testFraction of its rows to the test set (at least one when it has two or more rows). */
export function stratifiedSplit(y: (string | number)[], testFraction = 0.25, seed = 0): Split {
  if (y.length < 2) throw new RangeError('stratifiedSplit: at least two rows are required')
  if (!(testFraction > 0 && testFraction < 1)) throw new RangeError('stratifiedSplit: testFraction must be in (0, 1)')
  const r = rng(seed)
  const classes: (string | number)[] = []
  for (const v of y) if (!classes.includes(v)) classes.push(v)
  const train: number[] = [], test: number[] = []
  for (const c of classes) {
    const idx = y.map((v, i) => (v === c ? i : -1)).filter(i => i >= 0)
    for (let i = idx.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); const t = idx[i]; idx[i] = idx[j]; idx[j] = t }
    const nTest = idx.length >= 2 ? Math.max(1, Math.min(idx.length - 1, Math.round(idx.length * testFraction))) : 0
    test.push(...idx.slice(0, nTest)); train.push(...idx.slice(nTest))
  }
  return { train: train.sort((a, b) => a - b), test: test.sort((a, b) => a - b) }
}

/** Sets a deterministic fraction of cells to null; a column that would become entirely null keeps its first value. */
export function injectMissing(X: number[][], rate: number, seed = 0): (number | null)[][] {
  const p = checkMatrix(X, 'injectMissing')
  if (!(rate > 0 && rate < 1)) throw new RangeError('injectMissing: rate must be in (0, 1)')
  const r = rng(seed)
  const out: (number | null)[][] = X.map(row => row.map(v => (r() < rate ? null : v)))
  for (let j = 0; j < p; j++) if (out.every(row => row[j] === null)) out[0][j] = X[0][j]
  return out
}

export function fitImputer(X: (number | null)[][], strategy: 'mean' | 'median' = 'mean'): { fill: number[] } {
  if (!X.length || !X[0].length) throw new RangeError('fitImputer: empty matrix')
  const p = X[0].length
  if (X.some(r => r.length !== p)) throw new RangeError('fitImputer: ragged matrix')
  const fill = Array.from({ length: p }, (_, j) => {
    const obs = X.map(r => r[j]).filter((v): v is number => v !== null)
    if (!obs.length) return 0
    return strategy === 'median' ? median(obs) : mean(obs)
  })
  return { fill }
}

export function applyImputer(X: (number | null)[][], fill: number[]): number[][] {
  if (!X.length) return []
  if (X[0].length !== fill.length) throw new RangeError('applyImputer: column count mismatch')
  return X.map(r => { if (r.length !== fill.length) throw new RangeError('applyImputer: ragged matrix'); return r.map((v, j) => (v === null ? fill[j] : v)) })
}

export interface PipelineSpec { impute: 'none' | 'mean' | 'median'; scale: 'none' | ScaleMethod }
export interface FittedPreprocessor { spec: PipelineSpec; fill: number[] | null; scaler: ColumnScaler | null; nIn: number; nOut: number }

/** Fits the imputer (if any) and then the scaler (if any) on the rows it is given. Store the result and reuse it on new rows. */
export function fitPreprocessor(X: (number | null)[][], spec: PipelineSpec): FittedPreprocessor {
  if (!X.length || !X[0].length) throw new RangeError('fitPreprocessor: empty matrix')
  const p = X[0].length
  if (X.some(r => r.length !== p)) throw new RangeError('fitPreprocessor: ragged matrix')
  let fill: number[] | null = null
  let dense: number[][]
  if (spec.impute === 'none') {
    if (X.some(r => r.some(v => v === null))) throw new RangeError('fitPreprocessor: null values with impute none')
    dense = X as number[][]
  } else {
    fill = fitImputer(X, spec.impute).fill
    dense = applyImputer(X, fill)
  }
  const scaler = spec.scale === 'none' ? null : fitScaler(dense, spec.scale)
  return { spec, fill, scaler, nIn: p, nOut: p }
}

export function applyPreprocessor(X: (number | null)[][], f: FittedPreprocessor): number[][] {
  if (!X.length) return []
  if (X[0].length !== f.nIn) throw new RangeError('applyPreprocessor: column count mismatch')
  let dense: number[][]
  if (f.spec.impute === 'none') {
    if (X.some(r => r.some(v => v === null))) throw new RangeError('applyPreprocessor: null values with impute none')
    dense = X as number[][]
  } else {
    if (!f.fill) throw new RangeError('applyPreprocessor: missing stored fill values')
    dense = applyImputer(X, f.fill)
  }
  return f.scaler ? applyScaler(dense, f.scaler) : dense
}

/** k-nearest-neighbour regression: average of the k closest training targets, ties by row index. */
export function knnRegress(Xtr: number[][], ytr: number[], Xte: number[][], k: number): number[] {
  if (!Xtr.length || Xtr.length !== ytr.length) throw new RangeError('knnRegress: mismatched training data')
  if (!Number.isInteger(k) || k < 1 || k > Xtr.length) throw new RangeError('knnRegress: k out of range')
  return Xte.map(q => { const nn = nearestNeighbours(Xtr, q, k); return nn.reduce((s, n) => s + ytr[n.index], 0) / nn.length })
}

export interface LeakageResult { leaky: number[]; proper: number[]; leakyPooled: number; properPooled: number }

export function foldIds(n: number, folds: number, seed: number): number[] {
  const r = rng(seed)
  const idx = Array.from({ length: n }, (_, i) => i)
  for (let i = n - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); const t = idx[i]; idx[i] = idx[j]; idx[j] = t }
  const f = new Array<number>(n)
  idx.forEach((row, pos) => { f[row] = pos % folds })
  return f
}
function pooledR2(y: number[], pred: number[]): number {
  const m = mean(y)
  let sse = 0, sst = 0
  for (let i = 0; i < y.length; i++) { sse += (y[i] - pred[i]) ** 2; sst += (y[i] - m) ** 2 }
  return sst > 0 ? 1 - sse / sst : (sse === 0 ? 1 : 0)
}
function foldR2(y: number[], pred: number[]): number {
  const m = mean(y)
  let sse = 0, sst = 0
  for (let i = 0; i < y.length; i++) { sse += (y[i] - pred[i]) ** 2; sst += (y[i] - m) ** 2 }
  return sst > 0 ? 1 - sse / sst : 0
}
function olsPredict(Xtr: number[][], ytr: number[], Xte: number[][]): number[] {
  const fit = olsMulti(Xtr, ytr, true)
  return Xte.map(row => fit.beta[0] + row.reduce((s, v, j) => s + v * fit.beta[j + 1], 0))
}
function checkFolds(n: number, folds: number): void {
  if (!Number.isInteger(folds) || folds < 2 || folds > n) throw new RangeError('folds must be an integer between 2 and n')
}

/**
 * Feature-selection leakage. Leaky: rank every feature by |correlation with y| on all rows once, then cross-validate OLS on
 * the top k. Proper: rank the features inside each training fold and evaluate on the held-out rows.
 */
export function selectionLeakage(X: number[][], y: number[], kFeatures: number, folds = 5, seed = 0): LeakageResult {
  const n = y.length
  if (!n || X.length !== n) throw new RangeError('selectionLeakage: X and y lengths differ')
  const p = checkMatrix(X, 'selectionLeakage')
  if (!Number.isInteger(kFeatures) || kFeatures < 1 || kFeatures > p) throw new RangeError('selectionLeakage: kFeatures out of range')
  checkFolds(n, folds)
  const fold = foldIds(n, folds, seed)
  const allRows = Array.from({ length: n }, (_, i) => i)
  const topK = (rows: number[]): number[] => {
    const scored = Array.from({ length: p }, (_, j) => {
      const r = pearson(rows.map(i => X[i][j]), rows.map(i => y[i]))
      return { j, r: Number.isFinite(r) ? Math.abs(r) : -1 }
    })
    scored.sort((a, b) => b.r - a.r || a.j - b.j)
    return scored.slice(0, kFeatures).map(s => s.j)
  }
  const pick = (rows: number[], keep: number[]) => rows.map(i => keep.map(j => X[i][j]))
  const leakyKeep = topK(allRows)
  const leakyPred = new Array<number>(n).fill(0), properPred = new Array<number>(n).fill(0)
  const leaky: number[] = [], proper: number[] = []
  for (let f = 0; f < folds; f++) {
    const te = allRows.filter(i => fold[i] === f), tr = allRows.filter(i => fold[i] !== f)
    if (!te.length) continue
    const yte = te.map(i => y[i])
    const p1 = olsPredict(pick(tr, leakyKeep), tr.map(i => y[i]), pick(te, leakyKeep))
    te.forEach((i, k) => { leakyPred[i] = p1[k] }); leaky.push(foldR2(yte, p1))
    const keep = topK(tr)
    const p2 = olsPredict(pick(tr, keep), tr.map(i => y[i]), pick(te, keep))
    te.forEach((i, k) => { properPred[i] = p2[k] }); proper.push(foldR2(yte, p2))
  }
  return { leaky, proper, leakyPooled: pooledR2(y, leakyPred), properPooled: pooledR2(y, properPred) }
}

/**
 * Target-encoding leakage. Leaky: encode every category by its smoothed mean on all rows, then cross-validate OLS on the
 * single encoded column. Proper: build the encoding from the training rows of each fold only; unseen categories fall back to the prior.
 */
export function targetEncodeLeakage(categories: (string | number)[], y: number[], smoothing = 0, folds = 5, seed = 0): LeakageResult {
  const n = y.length
  if (!n || categories.length !== n) throw new RangeError('targetEncodeLeakage: categories and y lengths differ')
  if (!(smoothing >= 0)) throw new RangeError('targetEncodeLeakage: smoothing must be non-negative')
  checkFolds(n, folds)
  const fold = foldIds(n, folds, seed)
  const allRows = Array.from({ length: n }, (_, i) => i)
  const fitMap = (rows: number[]) => {
    const prior = mean(rows.map(i => y[i]))
    const sums = new Map<string, { s: number; c: number }>()
    for (const i of rows) { const k = String(categories[i]); const e = sums.get(k) ?? { s: 0, c: 0 }; e.s += y[i]; e.c++; sums.set(k, e) }
    const mapping = new Map<string, number>()
    for (const [k, e] of sums) mapping.set(k, (e.s + smoothing * prior) / (e.c + smoothing))
    return { prior, mapping }
  }
  const all = fitMap(allRows)
  const encAll = allRows.map(i => all.mapping.get(String(categories[i])) ?? all.prior)
  const leakyPred = new Array<number>(n).fill(0), properPred = new Array<number>(n).fill(0)
  const leaky: number[] = [], proper: number[] = []
  for (let f = 0; f < folds; f++) {
    const te = allRows.filter(i => fold[i] === f), tr = allRows.filter(i => fold[i] !== f)
    if (!te.length) continue
    const yte = te.map(i => y[i])
    const p1 = olsPredict(tr.map(i => [encAll[i]]), tr.map(i => y[i]), te.map(i => [encAll[i]]))
    te.forEach((i, k) => { leakyPred[i] = p1[k] }); leaky.push(foldR2(yte, p1))
    const m = fitMap(tr)
    const enc = (i: number) => m.mapping.get(String(categories[i])) ?? m.prior
    const p2 = olsPredict(tr.map(i => [enc(i)]), tr.map(i => y[i]), te.map(i => [enc(i)]))
    te.forEach((i, k) => { properPred[i] = p2[k] }); proper.push(foldR2(yte, p2))
  }
  return { leaky, proper, leakyPooled: pooledR2(y, leakyPred), properPooled: pooledR2(y, properPred) }
}

/** Scaling leakage with a distance-based model: kNN regression. Leaky fits the standard scaler on all rows once; proper refits it in every fold. */
export function scalingLeakage(X: number[][], y: number[], k = 5, folds = 5, seed = 0): LeakageResult {
  const n = y.length
  if (!n || X.length !== n) throw new RangeError('scalingLeakage: X and y lengths differ')
  checkMatrix(X, 'scalingLeakage')
  checkFolds(n, folds)
  const fold = foldIds(n, folds, seed)
  const allRows = Array.from({ length: n }, (_, i) => i)
  const all = applyScaler(X, fitScaler(X, 'standard'))
  const leakyPred = new Array<number>(n).fill(0), properPred = new Array<number>(n).fill(0)
  const leaky: number[] = [], proper: number[] = []
  for (let f = 0; f < folds; f++) {
    const te = allRows.filter(i => fold[i] === f), tr = allRows.filter(i => fold[i] !== f)
    if (!te.length) continue
    const kk = Math.min(k, tr.length)
    const yte = te.map(i => y[i])
    const p1 = knnRegress(tr.map(i => all[i]), tr.map(i => y[i]), te.map(i => all[i]), kk)
    te.forEach((i, q) => { leakyPred[i] = p1[q] }); leaky.push(foldR2(yte, p1))
    const sc = fitScaler(tr.map(i => X[i]), 'standard')
    const p2 = knnRegress(applyScaler(tr.map(i => X[i]), sc), tr.map(i => y[i]), applyScaler(te.map(i => X[i]), sc), kk)
    te.forEach((i, q) => { properPred[i] = p2[q] }); proper.push(foldR2(yte, p2))
  }
  return { leaky, proper, leakyPooled: pooledR2(y, leakyPred), properPooled: pooledR2(y, properPred) }
}

/** Imputation leakage: mean imputation fitted on all rows once (leaky) versus fitted inside each training fold (proper), then OLS. */
export function imputationLeakage(X: (number | null)[][], y: number[], folds = 5, seed = 0): LeakageResult {
  const n = y.length
  if (!n || X.length !== n) throw new RangeError('imputationLeakage: X and y lengths differ')
  if (!X.length || !X[0].length) throw new RangeError('imputationLeakage: empty matrix')
  checkFolds(n, folds)
  const fold = foldIds(n, folds, seed)
  const allRows = Array.from({ length: n }, (_, i) => i)
  const all = applyImputer(X, fitImputer(X, 'mean').fill)
  const leakyPred = new Array<number>(n).fill(0), properPred = new Array<number>(n).fill(0)
  const leaky: number[] = [], proper: number[] = []
  for (let f = 0; f < folds; f++) {
    const te = allRows.filter(i => fold[i] === f), tr = allRows.filter(i => fold[i] !== f)
    if (!te.length) continue
    const yte = te.map(i => y[i])
    const p1 = olsPredict(tr.map(i => all[i]), tr.map(i => y[i]), te.map(i => all[i]))
    te.forEach((i, q) => { leakyPred[i] = p1[q] }); leaky.push(foldR2(yte, p1))
    const fill = fitImputer(tr.map(i => X[i]), 'mean').fill
    const p2 = olsPredict(applyImputer(tr.map(i => X[i]), fill), tr.map(i => y[i]), applyImputer(te.map(i => X[i]), fill))
    te.forEach((i, q) => { properPred[i] = p2[q] }); proper.push(foldR2(yte, p2))
  }
  return { leaky, proper, leakyPooled: pooledR2(y, leakyPred), properPooled: pooledR2(y, properPred) }
}

/** Cross-validated R² of an impute/scale pipeline followed by OLS; leaky=true fits the preprocessor once on all rows. */
export function pipelineCvR2(X: (number | null)[][], y: number[], spec: PipelineSpec, folds = 5, seed = 0, leaky = false): { scores: number[]; pooled: number } {
  const n = y.length
  if (!n || X.length !== n) throw new RangeError('pipelineCvR2: X and y lengths differ')
  checkFolds(n, folds)
  const fold = foldIds(n, folds, seed)
  const allRows = Array.from({ length: n }, (_, i) => i)
  const all = leaky ? applyPreprocessor(X, fitPreprocessor(X, spec)) : null
  const pred = new Array<number>(n).fill(0)
  const scores: number[] = []
  for (let f = 0; f < folds; f++) {
    const te = allRows.filter(i => fold[i] === f), tr = allRows.filter(i => fold[i] !== f)
    if (!te.length) continue
    let trM: number[][], teM: number[][]
    if (all) { trM = tr.map(i => all[i]); teM = te.map(i => all[i]) }
    else {
      const pre = fitPreprocessor(tr.map(i => X[i]), spec)
      trM = applyPreprocessor(tr.map(i => X[i]), pre); teM = applyPreprocessor(te.map(i => X[i]), pre)
    }
    const p = olsPredict(trM, tr.map(i => y[i]), teM)
    te.forEach((i, q) => { pred[i] = p[q] }); scores.push(foldR2(te.map(i => y[i]), p))
  }
  return { scores, pooled: pooledR2(y, pred) }
}

/** Synthetic regression table with three informative features and many pure-noise features (n rows, p columns). */
export function syntheticNoiseRegression(n = 80, p = 200, informative = 3, noiseSd = 2, seed = 13): { X: number[][]; y: number[]; informative: number[] } {
  if (!Number.isInteger(n) || n < 10) throw new RangeError('syntheticNoiseRegression: n must be an integer of at least 10')
  if (!Number.isInteger(p) || p < 1 || !Number.isInteger(informative) || informative < 1 || informative > p) throw new RangeError('syntheticNoiseRegression: need 1 <= informative <= p')
  if (!(noiseSd >= 0)) throw new RangeError('syntheticNoiseRegression: noiseSd must be non-negative')
  const r = rng(seed); const g = gauss(r)
  const COEF = [1.2, 0.9, -0.7, 0.5, 0.4, -0.3]
  const X: number[][] = []
  for (let i = 0; i < n; i++) { const row: number[] = []; for (let j = 0; j < p; j++) row.push(round(g(), 4)); X.push(row) }
  const y = X.map(row => {
    let s = 0
    for (let j = 0; j < informative; j++) s += (j < COEF.length ? COEF[j] : (j % 2 === 0 ? 0.2 : -0.2)) * row[j]
    return round(s + noiseSd * g(), 4)
  })
  return { X, y, informative: Array.from({ length: informative }, (_, j) => j) }
}

/** High-cardinality categorical table: groups categories with two rows each and a noisy group effect as target. */
export function syntheticHighCardinality(n = 120, groups = 60, seed = 21): { categories: string[]; y: number[]; groupEffect: number[] } {
  if (!Number.isInteger(n) || n < 2) throw new RangeError('syntheticHighCardinality: n must be an integer of at least 2')
  if (!Number.isInteger(groups) || groups < 1 || groups > n) throw new RangeError('syntheticHighCardinality: need 1 <= groups <= n')
  const r = rng(seed); const g = gauss(r)
  const effect = Array.from({ length: groups }, () => round(2 * g(), 4))
  const categories: string[] = [], y: number[] = []
  for (let i = 0; i < n; i++) {
    const k = i % groups
    categories.push('g' + String(k + 1).padStart(2, '0'))
    y.push(round(effect[k] + g(), 4))
  }
  return { categories, y, groupEffect: effect }
}

// ================================================================ 5. UNSEEN CATEGORIES AND MIXED PIPELINES

export type EncodingScheme = 'onehot' | 'dummy' | 'ordinal' | 'count' | 'binary' | 'hash' | 'target'
export type UnknownPolicy = 'represent' | 'error'
export interface UnseenResult { seen: boolean; head: string[]; values: number[] }

/** Encodes one new value with an encoder fitted on `train` only. The encoder is never refitted on the new value. */
export function encodeNewValue(value: string, train: string[], scheme: EncodingScheme, opts: { policy?: UnknownPolicy; order?: string[] | null; y?: number[]; smoothing?: number; buckets?: number } = {}): UnseenResult {
  const { policy = 'represent', order = null, y = [], smoothing = 10, buckets = 4 } = opts
  const categories = Array.from(new Set(train))
  const seen = categories.includes(value)
  if (!seen && policy === 'error') throw new RangeError(`unseen category "${value}": not present in the training data`)
  if (scheme === 'hash') { const h = hashBucket(value, buckets); return { seen, head: Array.from({ length: buckets }, (_, b) => 'h' + b), values: Array.from({ length: buckets }, (_, b) => (b === h ? 1 : 0)) } }
  if (scheme === 'onehot') return { seen, head: categories, values: categories.map(c => (c === value ? 1 : 0)) }
  // Dropped-first and binary codes use all zeros for a real category, so an extra flag keeps "unknown" distinct.
  if (scheme === 'dummy') return { seen, head: [...categories.slice(1), 'is_unknown'], values: [...categories.slice(1).map(c => (c === value ? 1 : 0)), seen ? 0 : 1] }
  if (scheme === 'binary') {
    const b = binaryEncode(train), k = Math.max(0, categories.indexOf(value))
    return { seen, head: [...b.columns, 'is_unknown'], values: [...b.columns.map((_, i) => (seen ? (k >> i) & 1 : 0)), seen ? 0 : 1] }
  }
  if (scheme === 'ordinal') { if (!order) throw new RangeError('ordinal encoding needs a stated order'); return { seen, head: ['code'], values: [seen ? order.indexOf(value) : -1] } }
  if (scheme === 'count') return { seen, head: ['count'], values: [train.filter(v => v === value).length] }
  if (y.length !== train.length) throw new RangeError('target encoding needs one target per training row')
  const prior = mean(y), ys = y.filter((_, i) => train[i] === value)
  return { seen, head: ['target'], values: [ys.length ? (ys.reduce((a, v) => a + v, 0) + smoothing * prior) / (ys.length + smoothing) : prior] }
}

export interface MixedRow { num: (number | null)[]; cat: (string | null)[] }
export interface MixedSpec { numImpute: 'mean' | 'median'; scale: ScaleMethod; catImpute: 'mode' | 'constant'; unknown: 'zero' | 'error' }
export interface FittedMixed { spec: MixedSpec; numeric: FittedPreprocessor; catFill: string[]; encoders: OneHotSpec[] }

/** Numerical columns: impute then scale. Categorical columns: impute then one-hot. Everything is fitted on the rows given. */
export function fitMixed(rows: MixedRow[], spec: MixedSpec, catNames: string[]): FittedMixed {
  if (!rows.length) throw new RangeError('fitMixed: empty input')
  const numeric = fitPreprocessor(rows.map(r => r.num), { impute: spec.numImpute, scale: spec.scale })
  const catFill = catNames.map((_, j) => {
    if (spec.catImpute === 'constant') return '(missing)'
    const counts = new Map<string, number>()
    for (const r of rows) { const v = r.cat[j]; if (v !== null) counts.set(v, (counts.get(v) ?? 0) + 1) }
    let best = '(missing)', n = 0
    for (const [v, c] of counts) if (c > n) { best = v; n = c }
    return best
  })
  const encoders = catNames.map((name, j) => fitOneHot(rows.map(r => r.cat[j] ?? catFill[j]), { prefix: name }))
  return { spec, numeric, catFill, encoders }
}

export function applyMixed(rows: MixedRow[], f: FittedMixed): { matrix: number[][]; columns: string[]; unknown: number } {
  const num = applyPreprocessor(rows.map(r => r.num), f.numeric)
  let unknown = 0
  const encoded = f.encoders.map((enc, j) => {
    const values = rows.map(r => r.cat[j] ?? f.catFill[j])
    const res = applyOneHot(values, enc)
    if (res.unknown && f.spec.unknown === 'error') throw new RangeError(`unseen category in ${enc.prefix}: ${values.find(v => !enc.categories.includes(v))}`)
    unknown += res.unknown
    return res.matrix
  })
  return { matrix: num.map((r, i) => [...r, ...encoded.flatMap(m => m[i])]), columns: f.encoders.flatMap(e => e.columns), unknown }
}

/** The house table as mixed rows. The neighbourhood is removed from every 17th row (from row 5) so there is something to impute. */
export function mixedHouseRows(num: (number | null)[][], neighbourhood: (string | number)[]): MixedRow[] {
  return num.map((r, i) => ({ num: r, cat: [i % 17 === 4 ? null : String(neighbourhood[i])] }))
}

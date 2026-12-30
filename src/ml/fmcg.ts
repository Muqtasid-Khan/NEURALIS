/**
 * FMCG Demand Intelligence & Replenishment — deterministic, dependency-free engine.
 *
 * Everything here is computed live in the browser from a fixed, seeded synthetic history of
 * six food SKUs (52 weeks of daily sales). No network calls, no stored results: the laboratory
 * re-runs the forecast, the backtest, the inventory model and the Replenishment Score whenever
 * an input changes.
 *
 * Models
 *  - harmonic ridge regression: level + trend + weekly/annual Fourier harmonics + promo & holiday flags
 *  - Holt-Winters additive (level, trend, weekly season m = 7), parameters chosen by grid search
 *  - seasonal naive: y(t) = y(t - 7)
 * Models are compared by a rolling-origin backtest on the final 56 days using WAPE and bias.
 */

export interface Sku {
  id: string
  name: string
  category: string
  /** Units per case — orders are rounded up to whole cases. */
  casePack: number
  shelfLifeDays: number
  /** Selling price per unit in PKR. */
  price: number
  unitCost: number
  baseDemand: number
  weekendLift: number
  summerAmp: number
  winterAmp: number
  promoUplift: number
  trendPerYear: number
  noise: number
  /** Default on-hand stock as a multiple of the reorder point (the lab lets the user change it). */
  defaultCoverFactor: number
}

export const FMCG_SKUS: Sku[] = [
  { id: 'yogurt', name: 'Chilled Yogurt 500 g', category: 'Dairy · chilled', casePack: 12, shelfLifeDays: 14, price: 190, unitCost: 128, baseDemand: 176, weekendLift: 0.18, summerAmp: 0.12, winterAmp: 0.02, promoUplift: 0.22, trendPerYear: 0.04, noise: 0.075, defaultCoverFactor: 0.94 },
  { id: 'juice', name: 'Fruit Juice 1 L', category: 'Beverages · ambient', casePack: 6, shelfLifeDays: 120, price: 260, unitCost: 171, baseDemand: 238, weekendLift: 0.22, summerAmp: 0.42, winterAmp: -0.18, promoUplift: 0.28, trendPerYear: 0.06, noise: 0.06, defaultCoverFactor: 1.45 },
  { id: 'water', name: 'Sparkling Water 1 L', category: 'Beverages · ambient', casePack: 12, shelfLifeDays: 240, price: 110, unitCost: 66, baseDemand: 312, weekendLift: 0.26, summerAmp: 0.5, winterAmp: -0.22, promoUplift: 0.16, trendPerYear: 0.09, noise: 0.055, defaultCoverFactor: 1.6 },
  { id: 'noodles', name: 'Instant Noodles 12-pack', category: 'Staples · ambient', casePack: 6, shelfLifeDays: 300, price: 540, unitCost: 402, baseDemand: 142, weekendLift: 0.11, summerAmp: -0.08, winterAmp: 0.24, promoUplift: 0.31, trendPerYear: 0.02, noise: 0.07, defaultCoverFactor: 0.975 },
  { id: 'biscuits', name: 'Biscuit Family Pack', category: 'Snacks · ambient', casePack: 24, shelfLifeDays: 180, price: 150, unitCost: 101, baseDemand: 204, weekendLift: 0.15, summerAmp: -0.04, winterAmp: 0.08, promoUplift: 0.26, trendPerYear: 0.05, noise: 0.065, defaultCoverFactor: 1.65 },
  { id: 'milkpowder', name: 'Milk Powder 400 g', category: 'Dairy · ambient', casePack: 12, shelfLifeDays: 365, price: 790, unitCost: 601, baseDemand: 118, weekendLift: 0.08, summerAmp: -0.05, winterAmp: 0.17, promoUplift: 0.19, trendPerYear: 0.03, noise: 0.06, defaultCoverFactor: 1.7 },
]

export const skuById = (id: string) => FMCG_SKUS.find(s => s.id === id) ?? FMCG_SKUS[0]

export const HISTORY_DAYS = 364
export const HORIZON_DAYS = 84
export const BACKTEST_DAYS = 56
/** Calendar anchor: the 52-week history ends on Sunday 27 December 2026. */
export const CALENDAR_START = '2025-12-29'

export interface DayInfo {
  /** Days since the calendar start (history starts at 0). */
  index: number
  iso: string
  /** 0 = Monday … 6 = Sunday. */
  dow: number
  /** Day of year, 1–366. */
  doy: number
  promo: boolean
  holiday: boolean
  inHistory: boolean
}

const pad = (n: number) => String(n).padStart(2, '0')
const isoOf = (ms: number) => { const d = new Date(ms); return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}` }
const dowOf = (ms: number) => (new Date(ms).getUTCDay() + 6) % 7
const doyOf = (ms: number) => {
  const d = new Date(ms)
  const start = Date.UTC(d.getUTCFullYear(), 0, 1)
  return Math.floor((ms - start) / 86400000) + 1
}

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
export const weekdayLabel = (iso: string) => WEEKDAYS[dowOf(Date.parse(iso + 'T00:00:00Z'))]

/** Deterministic trade calendar: a promo weekend every fourth week, two mega-campaign weeks, and holiday peaks. */
function flags(index: number, doy: number): { promo: boolean; holiday: boolean } {
  const week = Math.floor(index / 7), wd = index % 7
  const mega = week === 17 || week === 44
  const weekendPromo = week % 4 === 2 && wd >= 4
  const promo = mega || weekendPromo
  const holiday = doy === 1 || (index >= 110 && index <= 113) || (index >= 250 && index <= 252)
  return { promo, holiday }
}

export const CALENDAR: DayInfo[] = (() => {
  const start = Date.parse(CALENDAR_START + 'T00:00:00Z')
  return Array.from({ length: HISTORY_DAYS + HORIZON_DAYS }, (_, index) => {
    const ms = start + index * 86400000
    const doy = doyOf(ms)
    const { promo, holiday } = flags(index, doy)
    return { index, iso: isoOf(ms), dow: dowOf(ms), doy, promo, holiday, inHistory: index < HISTORY_DAYS }
  })
})()

const HISTORY_CAL = CALENDAR.slice(0, HISTORY_DAYS)
export const FORECAST_CAL = CALENDAR.slice(HISTORY_DAYS)

function rng(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const seedOf = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) } return h >>> 0 }

/** Mean demand of a SKU on one calendar day (before random noise). */
export function expectedDemand(sku: Sku, day: DayInfo, opts: { trend?: number; promoUplift?: number } = {}): number {
  const trend = opts.trend ?? sku.trendPerYear
  const uplift = opts.promoUplift ?? sku.promoUplift
  const level = sku.baseDemand * (1 + trend * (day.index / 365))
  const weekend = day.dow === 5 || day.dow === 6 ? sku.weekendLift : day.dow === 4 ? sku.weekendLift * 0.45 : 0
  const summer = sku.summerAmp * Math.cos((2 * Math.PI * (day.doy - 200)) / 365.25)
  const winter = sku.winterAmp * Math.cos((2 * Math.PI * (day.doy - 20)) / 365.25)
  const promo = day.promo ? uplift : 0
  const holiday = day.holiday ? 0.16 : 0
  return Math.max(0, level * (1 + weekend) * (1 + summer + winter) * (1 + promo + holiday))
}

const historyCache = new Map<string, number[]>()
/** Seeded 52-week daily sales history for a SKU. */
export function historyFor(sku: Sku): number[] {
  const cached = historyCache.get(sku.id)
  if (cached) return cached
  const rand = rng(seedOf('fmcg:' + sku.id))
  const gauss = () => { const u = Math.max(1e-9, rand()), v = rand(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v) }
  const out = HISTORY_CAL.map(day => Math.max(0, Math.round(expectedDemand(sku, day) * (1 + sku.noise * gauss()))))
  historyCache.set(sku.id, out)
  return out
}

/* ------------------------------------------------------------------ distributions */

/** Standard normal CDF (Abramowitz & Stegun 26.2.17, |error| < 7.5e-8). */
export function normalCdf(x: number): number {
  const sign = x < 0 ? -1 : 1
  const z = Math.abs(x) / Math.SQRT2
  const t = 1 / (1 + 0.3275911 * z)
  const poly = t * (0.254829592 + t * (-0.284496736 + t * (1.421413741 + t * (-1.453152027 + t * 1.061405429))))
  const erf = 1 - poly * Math.exp(-z * z)
  return 0.5 * (1 + sign * erf)
}

/** Service factor z such that P(D ≤ μ + zσ) = service level. */
export function zForService(level: number): number {
  const p = Math.min(0.999, Math.max(0.5, level))
  // Bisection on the monotone normal CDF: deterministic and accurate to 1e-6.
  let lo = 0, hi = 4
  for (let i = 0; i < 40; i++) { const mid = (lo + hi) / 2; if (normalCdf(mid) < p) lo = mid; else hi = mid }
  return Math.round(((lo + hi) / 2) * 1000) / 1000
}

/* ------------------------------------------------------------------ forecasting */

export type ModelId = 'harmonic' | 'holt-winters' | 'seasonal-naive'
export const MODEL_IDS: ModelId[] = ['harmonic', 'holt-winters', 'seasonal-naive']
export const MODEL_LABELS: Record<ModelId, string> = {
  harmonic: 'Harmonic regression (ridge)',
  'holt-winters': 'Holt–Winters (weekly season)',
  'seasonal-naive': 'Seasonal naive (lag 7)',
}

export interface ForecastPoint {
  iso: string
  dow: number
  promo: boolean
  holiday: boolean
  mean: number
  /** One-step predictive standard deviation used for uncertainty bands. */
  sigma: number
  lo80: number
  hi80: number
  lo95: number
  hi95: number
}

export interface FitResult {
  mean: (day: DayInfo) => number
  sigma: (day: DayInfo) => number
  residualSigma: number
}

const W1 = (2 * Math.PI) / 7, W2 = (2 * Math.PI) / 3.5, A1 = (2 * Math.PI) / 365.25, A2 = (2 * Math.PI) / 182.625

/** Harmonic design vector: level, scaled trend, two weekly and two annual harmonics, promo and holiday flags. */
export function harmonicFeatures(day: DayInfo): number[] {
  const t = day.index
  return [1, t / 365, Math.sin(W1 * t), Math.cos(W1 * t), Math.sin(W2 * t), Math.cos(W2 * t), Math.sin(A1 * t), Math.cos(A1 * t), Math.sin(A2 * t), Math.cos(A2 * t), day.promo ? 1 : 0, day.holiday ? 1 : 0]
}

function solveLinear(A: number[][], b: number[]): number[] {
  const n = A.length
  const M = A.map((row, i) => [...row, b[i]])
  for (let col = 0; col < n; col++) {
    let piv = col
    for (let r = col + 1; r < n; r++) if (Math.abs(M[r][col]) > Math.abs(M[piv][col])) piv = r
    if (Math.abs(M[piv][col]) < 1e-12) continue
    ;[M[col], M[piv]] = [M[piv], M[col]]
    const d = M[col][col]
    for (let c = col; c <= n; c++) M[col][c] /= d
    for (let r = 0; r < n; r++) {
      if (r === col) continue
      const f = M[r][col]
      if (f === 0) continue
      for (let c = col; c <= n; c++) M[r][c] -= f * M[col][c]
    }
  }
  return M.map(row => row[n])
}

function invert(A: number[][]): number[][] {
  const n = A.length
  const M = A.map((row, i) => [...row, ...Array.from({ length: n }, (_, j) => (i === j ? 1 : 0))])
  for (let col = 0; col < n; col++) {
    let piv = col
    for (let r = col + 1; r < n; r++) if (Math.abs(M[r][col]) > Math.abs(M[piv][col])) piv = r
    ;[M[col], M[piv]] = [M[piv], M[col]]
    const d = M[col][col] || 1e-12
    for (let c = col; c < 2 * n; c++) M[col][c] /= d
    for (let r = 0; r < n; r++) {
      if (r === col) continue
      const f = M[r][col]
      if (f === 0) continue
      for (let c = col; c < 2 * n; c++) M[r][c] -= f * M[col][c]
    }
  }
  return M.map(row => row.slice(n))
}

const harmonicCache = new Map<string, { w: number[]; inv: number[][]; resid: number; key: string }>()

/** Ridge-regularised harmonic regression on a training window of the history. */
function fitHarmonic(sku: Sku, history: number[], days: DayInfo[]): FitResult {
  const key = `${sku.id}:${history.length}`
  let cached = harmonicCache.get(key)
  if (!cached) {
    const X = days.map(harmonicFeatures), p = X[0].length, n = days.length
    const A = Array.from({ length: p }, () => new Array<number>(p).fill(0))
    const b = new Array<number>(p).fill(0)
    for (let i = 0; i < n; i++) {
      for (let a = 0; a < p; a++) {
        b[a] += X[i][a] * history[i]
        for (let c = 0; c < p; c++) A[a][c] += X[i][a] * X[i][c]
      }
    }
    const lambda = 1e-3 * n
    for (let a = 1; a < p; a++) A[a][a] += lambda
    const w = solveLinear(A, b)
    let sse = 0
    for (let i = 0; i < n; i++) { let yhat = 0; for (let a = 0; a < p; a++) yhat += X[i][a] * w[a]; sse += (history[i] - yhat) ** 2 }
    const resid = Math.sqrt(sse / Math.max(1, n - p))
    cached = { w, inv: invert(A), resid, key }
    harmonicCache.set(key, cached)
  }
  const { w, inv, resid } = cached
  return {
    mean: day => { const x = harmonicFeatures(day); let y = 0; for (let a = 0; a < x.length; a++) y += x[a] * w[a]; return Math.max(0, y) },
    sigma: day => {
      const x = harmonicFeatures(day)
      let q = 0
      for (let a = 0; a < x.length; a++) { let s = 0; for (let c = 0; c < x.length; c++) s += inv[a][c] * x[c]; q += x[a] * s }
      return resid * Math.sqrt(Math.max(1, 1 + q))
    },
    residualSigma: resid,
  }
}

const holtCache = new Map<string, { alpha: number; beta: number; gamma: number; level: number; trend: number; season: number[]; resid: number }>()

/** Additive Holt-Winters with weekly seasonality (m = 7); smoothing constants chosen by SSE grid search. */
function fitHoltWinters(sku: Sku, history: number[], days: DayInfo[]): FitResult {
  const key = `${sku.id}:${history.length}`
  let cached = holtCache.get(key)
  if (!cached) {
    const n = history.length, m = 7
    let best = { sse: Infinity, alpha: 0.2, beta: 0.02, gamma: 0.2 }
    const run = (alpha: number, beta: number, gamma: number) => {
      let level = 0, trend = 0
      for (let i = 0; i < m; i++) level += history[i] / m
      let second = 0
      for (let i = m; i < 2 * m; i++) second += history[i] / m
      trend = (second - level) / m
      const season = Array.from({ length: m }, (_, i) => history[i] - level)
      let sse = 0
      for (let t = 0; t < n; t++) {
        const s = season[t % m]
        const yhat = level + trend + s
        const e = history[t] - yhat
        if (t >= 2 * m) sse += e * e
        const l = level + trend + alpha * e
        const b = trend + beta * e
        season[t % m] = s + gamma * e
        level = l
        trend = b
      }
      return { sse, level, trend, season }
    }
    for (let a = 0.05; a <= 0.65; a += 0.1) for (let b = 0.005; b <= 0.125; b += 0.02) for (let g = 0.05; g <= 0.65; g += 0.1) {
      const r = run(a, b, g)
      if (r.sse < best.sse) best = { sse: r.sse, alpha: a, beta: b, gamma: g }
    }
    const fitted = run(best.alpha, best.beta, best.gamma)
    let sse = 0
    for (let t = 2 * m; t < n; t++) {
      // one-step residuals of the chosen parameters
      const e = history[t] - (fitted.level + fitted.trend + fitted.season[t % m])
      sse += e * e
    }
    // Re-run to obtain residuals honestly (cheap: n steps).
    let level = 0, trend = 0
    for (let i = 0; i < m; i++) level += history[i] / m
    let second = 0
    for (let i = m; i < 2 * m; i++) second += history[i] / m
    trend = (second - level) / m
    const season = Array.from({ length: m }, (_, i) => history[i] - level)
    let rs = 0, cnt = 0
    for (let t = 0; t < n; t++) {
      const e = history[t] - (level + trend + season[t % m])
      if (t >= 2 * m) { rs += e * e; cnt++ }
      const l = level + trend + best.alpha * e, b = trend + best.beta * e
      season[t % m] += best.gamma * e
      level = l; trend = b
    }
    cached = { ...best, level: fitted.level, trend: fitted.trend, season: fitted.season, resid: Math.sqrt(rs / Math.max(1, cnt)) }
    holtCache.set(key, cached)
  }
  const { level, trend, season, resid } = cached
  return {
    mean: day => Math.max(0, level + trend * (day.index - (days[days.length - 1].index + 1) + 1) + season[day.index % 7]),
    sigma: () => resid,
    residualSigma: resid,
  }
}

/** Seasonal naive: repeat the value from seven days earlier (recursive when forecasting beyond the history). */
function fitSeasonalNaive(history: number[]): FitResult {
  let sse = 0, cnt = 0
  for (let t = 14; t < history.length; t++) { sse += (history[t] - history[t - 7]) ** 2; cnt++ }
  const resid = Math.sqrt(sse / Math.max(1, cnt))
  return {
    mean: day => history[day.index - 7] ?? history[history.length - 1],
    sigma: () => resid,
    residualSigma: resid,
  }
}

export interface BacktestResult { model: ModelId; wape: number; mae: number; rmse: number; bias: number }

/** Rolling-origin backtest: fit on the first n − 56 days, forecast the final 56 days, score errors. */
export function backtest(sku: Sku, history: number[], model: ModelId): BacktestResult {
  const cut = history.length - BACKTEST_DAYS
  const train = history.slice(0, cut), trainDays = HISTORY_CAL.slice(0, cut), testDays = HISTORY_CAL.slice(cut)
  let pred: (day: DayInfo) => number
  if (model === 'harmonic') { const f = fitHarmonic(sku, train, trainDays); pred = f.mean }
  else if (model === 'holt-winters') { const f = fitHoltWinters(sku, train, trainDays); pred = f.mean }
  else {
    const rec: number[] = [...train]
    const naive = fitSeasonalNaive(rec)
    pred = day => {
      const v = day.index - 7 < rec.length ? rec[day.index - 7] : naive.mean(day)
      while (rec.length <= day.index) rec.push(v)
      return v
    }
  }
  let abs = 0, sq = 0, biasSum = 0, total = 0
  for (const day of testDays) {
    const y = history[day.index], yhat = Math.max(0, pred(day))
    abs += Math.abs(y - yhat); sq += (y - yhat) ** 2; biasSum += yhat - y; total += y
  }
  const n = testDays.length
  return { model, wape: abs / Math.max(1e-9, total), mae: abs / n, rmse: Math.sqrt(sq / n), bias: biasSum / Math.max(1e-9, total) }
}

export function backtestAll(sku: Sku, history: number[]): BacktestResult[] {
  return MODEL_IDS.map(m => backtest(sku, history, m))
}

export function bestModel(results: BacktestResult[]): ModelId {
  return results.reduce((a, b) => (b.wape < a.wape ? b : a)).model
}

export interface ForecastOptions {
  /** Forward demand shift, e.g. +0.1 = 10% higher demand than the history suggests. */
  demandShift?: number
  /** Promo uplift used for future promo days (defaults to the SKU's historical uplift). */
  promoUplift?: number
  /** Multiplier on the predictive standard deviation. */
  volatility?: number
}

export interface ForecastResult {
  model: ModelId
  points: ForecastPoint[]
  /** Predictive standard deviation before the volatility multiplier. */
  residualSigma: number
}

/** Forecast the next 84 days with uncertainty bands. */
export function forecast(sku: Sku, history: number[], model: ModelId, opts: ForecastOptions = {}): ForecastResult {
  const shift = opts.demandShift ?? 0
  const uplift = opts.promoUplift ?? sku.promoUplift
  const vol = opts.volatility ?? 1
  const fit = model === 'harmonic' ? fitHarmonic(sku, history, HISTORY_CAL)
    : model === 'holt-winters' ? fitHoltWinters(sku, history, HISTORY_CAL)
    : fitSeasonalNaive(history)
  const upliftDelta = 1 + (uplift - sku.promoUplift)
  const points: ForecastPoint[] = FORECAST_CAL.map(day => {
    const base = fit.mean(day)
    // A promo-uplift change only touches future promo days; a demand shift scales the whole curve.
    const promoScale = day.promo ? upliftDelta : 1
    const mean = Math.max(0, base * (1 + shift) * promoScale)
    const sigma = fit.sigma(day) * Math.max(0.1, vol) * (1 + Math.abs(shift) * 0.5)
    return {
      iso: day.iso, dow: day.dow, promo: day.promo, holiday: day.holiday,
      mean, sigma,
      lo80: Math.max(0, mean - 1.2816 * sigma), hi80: mean + 1.2816 * sigma,
      lo95: Math.max(0, mean - 1.96 * sigma), hi95: mean + 1.96 * sigma,
    }
  })
  return { model, points, residualSigma: fit.residualSigma }
}

/* ------------------------------------------------------------------ aggregation */

export interface Bucket { label: string; iso: string; mean: number; sigma: number; lo95: number; hi95: number; promoDays: number; holidayDays: number; days: number }

function isoWeekStart(iso: string): string {
  const ms = Date.parse(iso + 'T00:00:00Z')
  const dow = (new Date(ms).getUTCDay() + 6) % 7
  return isoOf(ms - dow * 86400000)
}

/** Aggregate daily forecast points into weeks (Mon–Sun) or calendar months. */
export function aggregate(points: ForecastPoint[], unit: 'week' | 'month'): Bucket[] {
  const groups = new Map<string, ForecastPoint[]>()
  for (const p of points) {
    const key = unit === 'week' ? isoWeekStart(p.iso) : p.iso.slice(0, 7)
    const list = groups.get(key)
    if (list) list.push(p); else groups.set(key, [p])
  }
  return [...groups.entries()].map(([key, list]) => {
    const mean = list.reduce((s, p) => s + p.mean, 0)
    const sigma = Math.sqrt(list.reduce((s, p) => s + p.sigma * p.sigma, 0))
    return {
      label: unit === 'week' ? key.slice(5) : key,
      iso: key,
      mean, sigma,
      lo95: Math.max(0, mean - 1.96 * sigma),
      hi95: mean + 1.96 * sigma,
      promoDays: list.filter(p => p.promo).length,
      holidayDays: list.filter(p => p.holiday).length,
      days: list.length,
    }
  })
}

/* ------------------------------------------------------------------ inventory & replenishment */

export interface WhatIf {
  skuId: string
  /** Cycle service level target, e.g. 0.95. */
  serviceLevel: number
  leadTimeDays: number
  reviewPeriodDays: number
  /** Future promo uplift (0–0.6). */
  promoUplift: number
  /** Forward demand shift (−0.3 … +0.3). */
  demandShift: number
  /** Multiplier on forecast uncertainty (0.5 … 2). */
  volatility: number
  onHand: number
  onOrder: number
  /** Model choice, or 'auto' to use the best backtested model. */
  model: ModelId | 'auto'
}

export function defaultWhatIf(skuId: string): WhatIf {
  const sku = skuById(skuId)
  // Start the scenario at a realistic inventory position: a multiple of the current reorder point.
  const fc = forecast(sku, historyFor(sku), 'harmonic').points.slice(0, 4)
  const muL = fc.reduce((s, p) => s + p.mean, 0)
  const sigmaL = Math.sqrt(fc.reduce((s, p) => s + p.sigma * p.sigma, 0))
  const rop = muL + zForService(0.95) * sigmaL
  return { skuId: sku.id, serviceLevel: 0.95, leadTimeDays: 4, reviewPeriodDays: 7, promoUplift: sku.promoUplift, demandShift: 0, volatility: 1, onHand: Math.round(rop * sku.defaultCoverFactor), onOrder: 0, model: 'auto' }
}

export interface ScoreParts { service: number; efficiency: number; freshness: number; accuracy: number }
export interface RiskBand { label: string; tone: 'good' | 'watch' | 'risk' | 'critical' }

export function riskBand(score: number): RiskBand {
  if (score >= 95) return { label: 'Healthy', tone: 'good' }
  if (score >= 85) return { label: 'Watch', tone: 'watch' }
  if (score >= 70) return { label: 'At risk', tone: 'risk' }
  return { label: 'Critical', tone: 'critical' }
}

export interface ProjectionPoint { iso: string; day: number; onHand: number; reorderPoint: number; orderUpTo: number; incoming: number }

export interface ReplenishmentPlan {
  sku: Sku
  whatIf: WhatIf
  model: ModelId
  modelChosenByBacktest: boolean
  backtests: BacktestResult[]
  forecast: ForecastResult
  weekly: Bucket[]
  monthly: Bucket[]
  /** Mean demand over the lead time and its standard deviation. */
  muL: number
  sigmaL: number
  /** Mean demand over lead time + review period. */
  muLR: number
  sigmaLR: number
  z: number
  safetyStock: number
  reorderPoint: number
  orderUpTo: number
  inventoryPosition: number
  /** Raw order-up-to requirement before case rounding. */
  rawOrder: number
  orderQty: number
  cases: number
  daysOfCover: number
  /** P(demand over lead time > inventory position). */
  stockoutRisk: number
  /** P(demand over shelf life < stock on hand): stock that expires before it can sell. */
  expiryRisk: number
  excess: number
  excessRatio: number
  /** 1 − WAPE of the chosen model's backtest (clipped to [0, 1]). */
  accuracy: number
  wape: number
  score: number
  parts: ScoreParts
  band: RiskBand
  recommendation: string
  nextReviewIso: string
  projection: ProjectionPoint[]
  promoDaysInLeadTime: number
  /** Value of stock tied up above the order-up-to level (PKR). */
  excessValue: number
}

/** Weights of the Replenishment Score — documented in the guide and in the lab's method note. */
export const SCORE_WEIGHTS = { service: 0.4, efficiency: 0.25, freshness: 0.2, accuracy: 0.15 } as const

export function planReplenishment(whatIf: WhatIf): ReplenishmentPlan {
  const sku = skuById(whatIf.skuId)
  const history = historyFor(sku)
  const backtests = backtestAll(sku, history)
  const autoModel = bestModel(backtests)
  const model: ModelId = whatIf.model === 'auto' ? autoModel : whatIf.model
  const chosen = backtests.find(b => b.model === model) ?? backtests[0]
  const fc = forecast(sku, history, model, { demandShift: whatIf.demandShift, promoUplift: whatIf.promoUplift, volatility: whatIf.volatility })
  const points = fc.points
  const L = Math.max(0, Math.round(whatIf.leadTimeDays))
  const R = Math.max(1, Math.round(whatIf.reviewPeriodDays))
  const z = zForService(whatIf.serviceLevel)
  const sum = (n: number) => {
    const slice = points.slice(0, Math.min(n, points.length))
    const mean = slice.reduce((s, p) => s + p.mean, 0)
    const sigma = Math.sqrt(slice.reduce((s, p) => s + p.sigma * p.sigma, 0))
    return { mean, sigma }
  }
  const lead = sum(L)
  const cycle = sum(L + R)
  const muL = lead.mean, sigmaL = lead.sigma
  const muLR = cycle.mean, sigmaLR = cycle.sigma
  const safetyStock = z * sigmaL
  const reorderPoint = muL + safetyStock
  const orderUpTo = muLR + z * sigmaLR
  const onHand = Math.max(0, whatIf.onHand), onOrder = Math.max(0, whatIf.onOrder)
  const inventoryPosition = onHand + onOrder
  const rawOrder = Math.max(0, orderUpTo - inventoryPosition)
  const cases = rawOrder > 0 ? Math.ceil(rawOrder / sku.casePack) : 0
  const orderQty = cases * sku.casePack

  const stockoutRisk = sigmaL > 1e-9 ? 1 - normalCdf((inventoryPosition - muL) / sigmaL) : inventoryPosition >= muL ? 0 : 1
  // Expiry: demand over the shelf-life horizon compared with the stock physically on hand.
  const shelf = Math.min(sku.shelfLifeDays, points.length)
  const overShelf = sum(shelf)
  const expiryRisk = overShelf.sigma > 1e-9 ? normalCdf((onHand - overShelf.mean) / overShelf.sigma) : onHand > overShelf.mean ? 1 : 0
  const excess = Math.max(0, inventoryPosition - orderUpTo)
  const excessRatio = excess / Math.max(1, orderUpTo)
  const dailyMean = Math.max(1e-6, points.slice(0, 7).reduce((s, p) => s + p.mean, 0) / 7)
  const daysOfCover = onHand / dailyMean
  const wape = chosen.wape
  const accuracy = Math.max(0, Math.min(1, 1 - wape))
  const parts: ScoreParts = {
    service: 1 - Math.min(1, Math.max(0, stockoutRisk)),
    efficiency: 1 - Math.min(1, excessRatio),
    freshness: 1 - Math.min(1, Math.max(0, expiryRisk)),
    accuracy,
  }
  const score = 100 * (SCORE_WEIGHTS.service * parts.service + SCORE_WEIGHTS.efficiency * parts.efficiency + SCORE_WEIGHTS.freshness * parts.freshness + SCORE_WEIGHTS.accuracy * parts.accuracy)
  const band = riskBand(score)

  // Projected stock: demand draws down on-hand, the pipeline arrives on day L and today's order on day L.
  const projection: ProjectionPoint[] = []
  let stock = onHand
  const horizon = Math.min(points.length, L + R + 7)
  for (let d = 0; d < horizon; d++) {
    let incoming = 0
    if (d === L) incoming = onOrder + orderQty
    stock = Math.max(0, stock - points[d].mean) + incoming
    projection.push({ iso: points[d].iso, day: d, onHand: stock, reorderPoint, orderUpTo, incoming })
  }

  const arrivalIso = points[Math.max(0, L - 1)]?.iso ?? points[0].iso
  const reviewIso = points[Math.max(0, R - 1)]?.iso ?? points[0].iso
  let recommendation: string
  if (orderQty > 0 && excess > 0) recommendation = `Order ${orderQty} units (${cases} cases) to cover the review cycle; ${excess} units sit above the order-up-to level, so consider delaying or trimming the next order.`
  else if (orderQty > 0) recommendation = `Order ${orderQty} units (${cases} cases) today — expected arrival ${arrivalIso}. Inventory position ${Math.round(inventoryPosition)} is below the order-up-to level ${Math.round(orderUpTo)}.`
  else if (expiryRisk > 0.25) recommendation = `Hold the next order: ${Math.round(onHand)} units on hand exceed expected demand over the ${shelf}-day shelf-life window (expiry risk ${(expiryRisk * 100).toFixed(0)}%).`
  else recommendation = `No order needed now. Inventory position ${Math.round(inventoryPosition)} covers the order-up-to level ${Math.round(orderUpTo)}; re-check at the next review on ${reviewIso}.`

  return {
    sku, whatIf, model, modelChosenByBacktest: whatIf.model === 'auto', backtests, forecast: fc,
    weekly: aggregate(points, 'week'), monthly: aggregate(points, 'month'),
    muL, sigmaL, muLR, sigmaLR, z, safetyStock, reorderPoint, orderUpTo, inventoryPosition,
    rawOrder, orderQty, cases, daysOfCover, stockoutRisk, expiryRisk, excess, excessRatio,
    accuracy, wape, score, parts, band, recommendation, nextReviewIso: reviewIso, projection,
    promoDaysInLeadTime: points.slice(0, L).filter(p => p.promo).length,
    excessValue: excess * sku.unitCost,
  }
}

/** Format a PKR amount with thousands separators. */
export const pkr = (n: number) => 'Rs ' + Math.round(n).toLocaleString('en-PK')

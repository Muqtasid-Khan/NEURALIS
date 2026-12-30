/**
 * Predictive Maintenance Intelligence — deterministic, dependency-free engine.
 *
 * Four centrifugal pumps are simulated for 120 days of daily telemetry (vibration, bearing
 * temperature, motor current, discharge pressure). Each unit has a hidden wear trajectory
 * wear(t) = (e^{b·t} − 1) / (e^{b·T} − 1) that reaches 1 at its (hidden) failure day T.
 * The laboratory never sees T: it builds a degradation index from sensor deviations, fits an
 * exponential trend to estimate the remaining useful life (RUL) with an uncertainty interval,
 * flags anomalies against a robust trailing baseline and chooses the maintenance day that
 * minimises expected cost = preventive cost + failure cost × P(failure before intervention).
 */

export type SensorKey = 'vibration' | 'temperature' | 'current' | 'pressure'

export interface SensorSpec { key: SensorKey; label: string; unit: string; baseline: number; scale: number; direction: 1 | -1; weight: number }
export const SENSORS: SensorSpec[] = [
  { key: 'vibration', label: 'Vibration RMS', unit: 'mm/s', baseline: 2.1, scale: 0.55, direction: 1, weight: 0.4 },
  { key: 'temperature', label: 'Bearing temperature', unit: '°C', baseline: 61.5, scale: 3.2, direction: 1, weight: 0.3 },
  { key: 'current', label: 'Motor current', unit: 'A', baseline: 18.4, scale: 0.55, direction: 1, weight: 0.2 },
  { key: 'pressure', label: 'Discharge pressure', unit: 'bar', baseline: 4.35, scale: 0.09, direction: -1, weight: 0.1 },
]

export interface UnitSpec {
  id: string
  name: string
  service: string
  /** Days of telemetry available (the unit is "today" at this day index). */
  days: number
  /** Hidden failure day — used only to generate data and to score the estimator honestly. */
  failureDay: number
  /** Exponential wear rate; larger means faster acceleration of wear late in life. */
  rate: number
  /** Sensor wear gains relative to the engineering scale. */
  gain: number
  /** Daily noise standard deviation in sensor-scale units. */
  noise: number
  /** Load sensitivity of the machine (load cycles move all sensors). */
  loadSens: number
}

export const UNITS: UnitSpec[] = [
  { id: 'P-101', name: 'Feed Pump P-101', service: 'Boiler feed · 6 years in service', days: 120, failureDay: 420, rate: 3.1, gain: 1.08, noise: 0.06, loadSens: 0.16 },
  { id: 'P-102', name: 'Cooling Pump P-102', service: 'Chiller loop · 9 years in service', days: 120, failureDay: 158, rate: 3.4, gain: 1.12, noise: 0.06, loadSens: 0.18 },
  { id: 'P-103', name: 'Process Pump P-103', service: 'Reactor feed · 11 years in service', days: 120, failureDay: 128, rate: 3.6, gain: 1.15, noise: 0.065, loadSens: 0.2 },
  { id: 'P-104', name: 'Transfer Pump P-104', service: 'Tank farm · 7 years in service', days: 120, failureDay: 196, rate: 3.2, gain: 1.1, noise: 0.07, loadSens: 0.17 },
]

export const unitById = (id: string) => UNITS.find(u => u.id === id) ?? UNITS[0]

/** Degradation index at which the unit is considered failed (dimensionless). */
export const D_FAIL = 1
/** Ground-truth "degraded" state: hidden wear above this fraction of the failure wear. */
export const DEGRADED_WEAR = 0.12
/** Days at the start of the record assumed healthy, used as the anomaly reference window. */
export const REFERENCE_DAYS = 21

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

export const wearAt = (unit: UnitSpec, day: number) => Math.max(0, (Math.exp((unit.rate * day) / unit.failureDay) - 1) / (Math.exp(unit.rate) - 1))

/** Deterministic daily load cycle: ±8% weekly rhythm plus a small slow drift. */
export const loadAt = (day: number) => 1 + 0.08 * Math.sin((2 * Math.PI * day) / 7 - 0.6) + 0.03 * Math.sin((2 * Math.PI * day) / 31)

export interface TelemetryRow { day: number; load: number; wear: number; vibration: number; temperature: number; current: number; pressure: number }

const cache = new Map<string, TelemetryRow[]>()
/** Simulated daily sensor readings for a unit, days 0 … days − 1. */
export function telemetryFor(unit: UnitSpec): TelemetryRow[] {
  const cached = cache.get(unit.id)
  if (cached) return cached
  const rand = rng(seedOf('pdm:' + unit.id))
  const gauss = () => { const u = Math.max(1e-9, rand()), v = rand(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v) }
  const rows: TelemetryRow[] = []
  for (let day = 0; day < unit.days; day++) {
    const load = loadAt(day), wear = wearAt(unit, day)
    const noise = () => unit.noise * gauss()
    rows.push({
      day, load, wear,
      vibration: SENSORS[0].baseline * (1 + unit.loadSens * (load - 1)) + SENSORS[0].scale * (unit.gain * wear + noise()),
      temperature: SENSORS[1].baseline + 5.5 * (load - 1) + SENSORS[1].scale * (unit.gain * wear + noise()),
      current: SENSORS[2].baseline * (1 + 0.9 * unit.loadSens * (load - 1)) + SENSORS[2].scale * (unit.gain * wear + noise()),
      pressure: SENSORS[3].baseline * (1 + 0.35 * (load - 1)) - SENSORS[3].scale * (unit.gain * wear + noise()),
    })
  }
  cache.set(unit.id, rows)
  return rows
}

/* ------------------------------------------------------------------ health index & anomalies */

export interface ScoredRow extends TelemetryRow { deviation: number; degradation: number; health: number; anomaly: boolean; degraded: boolean }

export interface HealthOptions {
  /** Load adjustment: 1 = measured load, values below 1 normalise part of the load away. */
  loadAdjust?: number
  /** Multiplier on the engineering-scale deviations (e.g. sensor calibration drift). */
  gainScale?: number
}

/** Deviation of one sensor from its healthy baseline, load-compensated and signed so positive = worse. */
export function sensorDeviation(row: TelemetryRow, spec: SensorSpec, opts: HealthOptions = {}): number {
  const adjust = opts.loadAdjust ?? 1
  const load = 1 + adjust * (row.load - 1)
  const expected = spec.key === 'temperature' ? spec.baseline + 5.5 * (load - 1)
    : spec.key === 'current' ? spec.baseline * (1 + 0.9 * 0.18 * (load - 1))
    : spec.key === 'pressure' ? spec.baseline * (1 + 0.35 * (load - 1))
    : spec.baseline * (1 + 0.18 * (load - 1))
  const raw = (row[spec.key] - expected) / spec.scale
  return spec.direction * raw * (opts.gainScale ?? 1)
}

export function healthIndex(rows: TelemetryRow[], opts: HealthOptions & { dFail?: number } = {}): { deviation: number; degradation: number; health: number }[] {
  const dFail = opts.dFail ?? D_FAIL
  return rows.map(row => {
    let dev = 0
    for (const spec of SENSORS) dev += spec.weight * Math.max(0, sensorDeviation(row, spec, opts))
    return { deviation: dev, degradation: dev, health: 100 * Math.max(0, 1 - dev / dFail) }
  })
}

/** Median of a numeric array (does not mutate the input). */
export function median(values: number[]): number {
  if (!values.length) return 0
  const s = [...values].sort((a, b) => a - b)
  const m = Math.floor(s.length / 2)
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2
}

/** Robust z-score of the degradation index against the healthy reference window (median and MAD × 1.4826). */
export function robustZ(series: number[], index: number, reference = REFERENCE_DAYS): number {
  const ref = series.slice(0, Math.min(reference, series.length))
  if (ref.length < 4) return 0
  const med = median(ref)
  const mad = median(ref.map(v => Math.abs(v - med))) * 1.4826
  return (series[index] - med) / Math.max(mad, 0.02)
}

export interface ScoredSeries extends ScoredRow { z: number }

export function scoreUnit(unit: UnitSpec, opts: { zThreshold?: number; loadAdjust?: number; gainScale?: number; dFail?: number } = {}): ScoredSeries[] {
  const rows = telemetryFor(unit)
  const th = opts.zThreshold ?? 3.5
  const hi = healthIndex(rows, opts)
  const series = hi.map(r => r.degradation)
  return rows.map((row, i) => {
    const z = robustZ(series, i)
    return { ...row, deviation: hi[i].deviation, degradation: hi[i].degradation, health: hi[i].health, z, anomaly: z > th, degraded: row.wear > DEGRADED_WEAR }
  })
}

export interface AnomalyStats { flagged: number; truePositives: number; falsePositives: number; falseNegatives: number; precision: number; recall: number; f1: number }

export function anomalyStats(series: { anomaly: boolean; degraded: boolean }[]): AnomalyStats {
  let tp = 0, fp = 0, fn = 0, flagged = 0
  for (const r of series) {
    if (r.anomaly) { flagged++; if (r.degraded) tp++; else fp++ }
    else if (r.degraded) fn++
  }
  const precision = flagged ? tp / flagged : 0
  const recall = tp + fn ? tp / (tp + fn) : 0
  const f1 = precision + recall ? (2 * precision * recall) / (precision + recall) : 0
  return { flagged, truePositives: tp, falsePositives: fp, falseNegatives: fn, precision, recall, f1 }
}

/* ------------------------------------------------------------------ RUL estimation */

export interface TrendFit { slope: number; slopeSe: number; intercept: number; r2: number; n: number; window: number }

/** OLS of ln(degradation) on day over the trailing window. Degradation is floored so the log is defined. */
export function fitLogTrend(degradation: number[], window: number): TrendFit {
  const n = degradation.length
  const from = Math.max(0, n - Math.max(4, Math.min(window, n)))
  const xs: number[] = [], ys: number[] = []
  for (let i = from; i < n; i++) { xs.push(i); ys.push(Math.log(Math.max(0.02, degradation[i]))) }
  const m = xs.length
  const mx = xs.reduce((a, b) => a + b, 0) / m, my = ys.reduce((a, b) => a + b, 0) / m
  let sxx = 0, sxy = 0, syy = 0
  for (let i = 0; i < m; i++) { const dx = xs[i] - mx, dy = ys[i] - my; sxx += dx * dx; sxy += dx * dy; syy += dy * dy }
  const slope = sxx > 0 ? sxy / sxx : 0
  const intercept = my - slope * mx
  let sse = 0
  for (let i = 0; i < m; i++) { const e = ys[i] - (intercept + slope * xs[i]); sse += e * e }
  const dof = Math.max(1, m - 2)
  const slopeSe = Math.sqrt(sse / dof / Math.max(1e-9, sxx))
  const r2 = syy > 0 ? Math.max(0, Math.min(1, (sxy * sxy) / (sxx * syy))) : 0
  return { slope, slopeSe, intercept, r2, n: m, window: m }
}

export interface RulEstimate {
  /** Estimated remaining useful life in days (Infinity when no degradation trend is detected). */
  rul: number
  lo: number
  hi: number
  /** Standard deviation of the RUL estimate used for failure probabilities. */
  sigma: number
  /** Current degradation index and the day at which it crosses dFail at the fitted slope. */
  degradation: number
  dFail: number
  reliable: boolean
  trend: TrendFit
}

/**
 * RUL from an exponential degradation trend: D(t) ≈ D₀·e^{b t}, so RUL = ln(D_fail / D_now) / b.
 * The uncertainty follows from the slope standard error: dRUL/db = −RUL / b.
 */
export function estimateRul(degradation: number[], opts: { window?: number; dFail?: number; noiseScale?: number } = {}): RulEstimate {
  const dFail = opts.dFail ?? D_FAIL
  const noiseScale = opts.noiseScale ?? 1
  const window = opts.window ?? 28
  const trend = fitLogTrend(degradation, window)
  const dNow = Math.max(0.02, degradation[degradation.length - 1])
  const slope = trend.slope
  const slopeSe = trend.slopeSe * noiseScale
  if (!(slope > 1e-4)) {
    return { rul: Infinity, lo: Infinity, hi: Infinity, sigma: 0, degradation: dNow, dFail, reliable: false, trend }
  }
  const reliable = trend.r2 > 0.5 && trend.n >= 7
  if (!reliable) return { rul: Infinity, lo: Infinity, hi: Infinity, sigma: 0, degradation: dNow, dFail, reliable, trend }
  const rul = Math.max(0, Math.log(dFail / dNow) / slope)
  const sigma = Math.min(rul * 2, (rul * slopeSe) / Math.max(1e-6, slope))
  const lo = Math.max(0, rul - 1.2816 * sigma)
  const hi = rul + 1.2816 * sigma
  return { rul, lo, hi, sigma, degradation: dNow, dFail, reliable, trend }
}

/* ------------------------------------------------------------------ cost-based decision */

/**
 * Age-replacement decision (Barlow & Hunter, 1960). Scheduling maintenance after k operating
 * days gives an expected cost per operating day
 *
 *   R(k) = [ C_pm · P(RUL ≥ k) + C_fail · P(RUL < k) ]
 *          / [ E[min(RUL, k)] + d_pm · P(RUL ≥ k) + d_fail · P(RUL < k) ]
 *
 * where d_pm and d_fail are downtime days. The optimal day k* minimises R(k): waiting too long
 * pays the failure cost, intervening too early pays for maintenance too often.
 */
export interface CostOptions { preventiveCost: number; failureCost: number; preventiveDowntime: number; failureDowntime: number }

/** Standard normal CDF (Abramowitz & Stegun 26.2.17). */
export function normalCdf(x: number): number {
  const sign = x < 0 ? -1 : 1
  const z = Math.abs(x) / Math.SQRT2
  const t = 1 / (1 + 0.3275911 * z)
  const poly = t * (0.254829592 + t * (-0.284496736 + t * (1.421413741 + t * (-1.453152027 + t * 1.061405429))))
  return 0.5 * (1 + sign * (1 - poly * Math.exp(-z * z)))
}

export interface CostPoint { day: number; costPerDay: number; pFail: number; expectedCost: number; expectedDays: number }

export interface Decision extends CostOptions {
  curve: CostPoint[]
  optimalDay: number
  optimalCostPerDay: number
  runToFailureCostPerDay: number
  savingsPct: number
  expectedCostAtOptimal: number
  horizon: number
  /** True when no finite RUL was estimated, so waiting is always cheaper. */
  deferOnly: boolean
}

/** Search maintenance days 0 … horizon for the minimum expected cost per operating day. */
export function decideMaintenance(rul: RulEstimate, opts: CostOptions, horizon = 60): Decision {
  const mu = rul.rul, sigma = rul.sigma
  const pFailAt = (k: number) => !Number.isFinite(mu) ? 0 : sigma > 1e-9 ? normalCdf((k - mu) / sigma) : k >= mu ? 1 : 0
  const curve: CostPoint[] = []
  let survivalSum = 0
  let optimalDay = horizon, optimalCostPerDay = Infinity, expectedCostAtOptimal = opts.preventiveCost
  for (let day = 0; day <= horizon; day++) {
    if (day > 0) survivalSum += 1 - pFailAt(day - 1)       // E[min(RUL, day)] = Σ_{t=0}^{day-1} P(RUL > t)
    const pFail = pFailAt(day)
    const expectedCost = opts.preventiveCost * (1 - pFail) + opts.failureCost * pFail
    const expectedDays = survivalSum + opts.preventiveDowntime * (1 - pFail) + opts.failureDowntime * pFail
    const costPerDay = expectedCost / Math.max(1e-6, expectedDays)
    curve.push({ day, costPerDay, pFail, expectedCost, expectedDays })
    if (costPerDay < optimalCostPerDay - 1e-9) { optimalCostPerDay = costPerDay; optimalDay = day; expectedCostAtOptimal = expectedCost }
  }
  const deferOnly = !Number.isFinite(mu)
  const runToFailureCostPerDay = !Number.isFinite(mu) ? opts.failureCost / Math.max(1e-6, horizon + opts.failureDowntime) : opts.failureCost / Math.max(1e-6, Math.max(0, mu) + opts.failureDowntime)
  return {
    ...opts, curve, optimalDay, optimalCostPerDay, runToFailureCostPerDay,
    savingsPct: runToFailureCostPerDay > 0 ? (runToFailureCostPerDay - optimalCostPerDay) / runToFailureCostPerDay : 0,
    expectedCostAtOptimal, horizon, deferOnly,
  }
}

/* ------------------------------------------------------------------ scenario */

export interface WhatIf {
  unitId: string
  zThreshold: number
  window: number
  dFail: number
  preventiveCost: number
  failureCost: number
  preventiveDowntime: number
  failureDowntime: number
  /** Load normalisation: 0 = raw readings, 1 = remove the measured load effect from deviations. */
  loadAdjust: number
  /** Sensor calibration gain multiplier applied to deviations. */
  gainScale: number
  /** Multiplier on the regression slope standard error (sensor noise / data quality). */
  noiseScale: number
  horizon: number
}

export const DEFAULT_COSTS: CostOptions = { preventiveCost: 45000, failureCost: 380000, preventiveDowntime: 0.5, failureDowntime: 4 }

export function defaultWhatIf(unitId: string): WhatIf {
  return { unitId: unitById(unitId).id, zThreshold: 3.5, window: 28, dFail: D_FAIL, preventiveCost: DEFAULT_COSTS.preventiveCost, failureCost: DEFAULT_COSTS.failureCost, preventiveDowntime: DEFAULT_COSTS.preventiveDowntime, failureDowntime: DEFAULT_COSTS.failureDowntime, loadAdjust: 0.7, gainScale: 1, noiseScale: 1, horizon: 60 }
}

export interface MaintenancePlan {
  unit: UnitSpec
  whatIf: WhatIf
  series: ScoredSeries[]
  anomaly: AnomalyStats
  rul: RulEstimate
  /** Ground-truth remaining life (hidden from the "model", used to score the estimate). */
  trueRul: number
  rulError: number
  decision: Decision
  riskBand: { label: string; tone: 'good' | 'watch' | 'risk' | 'critical' }
  recommendation: string
  sensorSummary: { key: SensorKey; label: string; unit: string; baseline: number; latest: number; changePct: number; deviation: number }[]
  healthNow: number
  degradationNow: number
}

export function riskBandFor(rul: number, sigma: number): { label: string; tone: 'good' | 'watch' | 'risk' | 'critical' } {
  const conservative = Math.max(0, rul - 1.2816 * sigma)
  if (conservative <= 3) return { label: 'Critical', tone: 'critical' }
  if (conservative <= 10) return { label: 'At risk', tone: 'risk' }
  if (conservative <= 25) return { label: 'Watch', tone: 'watch' }
  return { label: 'Healthy', tone: 'good' }
}

export function planMaintenance(whatIf: WhatIf): MaintenancePlan {
  const unit = unitById(whatIf.unitId)
  const series = scoreUnit(unit, { zThreshold: whatIf.zThreshold, loadAdjust: whatIf.loadAdjust, gainScale: whatIf.gainScale, dFail: whatIf.dFail })
  const anomaly = anomalyStats(series)
  const degradation = series.map(r => r.degradation)
  const rul = estimateRul(degradation, { window: whatIf.window, dFail: whatIf.dFail, noiseScale: whatIf.noiseScale })
  const decision = decideMaintenance(rul, { preventiveCost: whatIf.preventiveCost, failureCost: whatIf.failureCost, preventiveDowntime: whatIf.preventiveDowntime, failureDowntime: whatIf.failureDowntime }, whatIf.horizon)
  // Ground truth: the hidden noiseless degradation index gain·wear(t) reaches dFail at t*.
  const dFailNow = whatIf.dFail
  const tStar = Math.log(1 + (dFailNow / unit.gain) * (Math.exp(unit.rate) - 1)) / (unit.rate / unit.failureDay)
  const trueRul = Math.max(0, tStar - (unit.days - 1))
  const last = series[series.length - 1]
  const sensorSummary = SENSORS.map(spec => {
    const first = series.slice(0, 14).reduce((s, r) => s + r[spec.key], 0) / 14
    const latest = series.slice(-7).reduce((s, r) => s + r[spec.key], 0) / 7
    return { key: spec.key, label: spec.label, unit: spec.unit, baseline: spec.baseline, latest, changePct: (latest - first) / first, deviation: sensorDeviation(last, spec, { loadAdjust: whatIf.loadAdjust, gainScale: whatIf.gainScale }) }
  })
  const band = !rul.reliable ? { label: 'Stable', tone: 'good' as const } : riskBandFor(rul.rul, rul.sigma)
  const money = (v: number) => 'Rs ' + Math.round(v).toLocaleString('en-US')
  const recommendation = !rul.reliable || decision.deferOnly
    ? 'No significant wear trend is detected in the selected window — keep the unit on routine condition monitoring and re-check at the next review.'
    : decision.optimalDay <= 0
      ? `Intervene now: expected cost is minimised today (${money(decision.expectedCostAtOptimal)} expected, ${money(decision.optimalCostPerDay)} per operating day versus ${money(decision.runToFailureCostPerDay)} if run to failure).`
      : `Schedule maintenance in ${decision.optimalDay} day${decision.optimalDay === 1 ? '' : 's'} — estimated RUL ${Number.isFinite(rul.rul) ? rul.rul.toFixed(1) + ' days' : 'not detected'} (80% interval ${Number.isFinite(rul.rul) ? `${rul.lo.toFixed(0)}–${rul.hi.toFixed(0)}` : '—'}); expected cost per operating day ${money(decision.optimalCostPerDay)} versus ${money(decision.runToFailureCostPerDay)} run-to-failure (${(decision.savingsPct * 100).toFixed(0)}% lower).`
  return {
    unit, whatIf, series, anomaly, rul, trueRul, rulError: Number.isFinite(rul.rul) ? rul.rul - trueRul : Infinity,
    decision, riskBand: band, recommendation, sensorSummary,
    healthNow: last.health, degradationNow: last.degradation,
  }
}

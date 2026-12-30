import { describe, expect, it } from 'vitest'
import {
  D_FAIL, DEFAULT_COSTS, SENSORS, UNITS, anomalyStats, decideMaintenance, defaultWhatIf, estimateRul, fitLogTrend,
  healthIndex, median, normalCdf, planMaintenance, robustZ, scoreUnit, sensorDeviation, telemetryFor, unitById, wearAt,
} from './predictive'

const pump = unitById('P-102')

describe('predictive maintenance engine', () => {
  it('simulates deterministic, finite, wear-driven telemetry for every unit', () => {
    for (const u of UNITS) {
      const a = telemetryFor(u), b = telemetryFor(u)
      expect(a).toHaveLength(u.days)
      expect(a).toBe(b)
      expect(a.every(r => SENSORS.every(s => Number.isFinite(r[s.key])))).toBe(true)
      expect(wearAt(u, 0)).toBeCloseTo(0, 6)
      expect(wearAt(u, u.failureDay)).toBeCloseTo(1, 6)
      // Wear is monotone even when the daily load cycle moves individual readings.
      expect(a.every((r, i) => i === 0 || r.wear >= a[i - 1].wear)).toBe(true)
      expect(a[a.length - 1].wear).toBeGreaterThan(0)
    }
    // A unit closer to failure vibrates harder at the same age.
    expect(telemetryFor(unitById('P-103')).slice(-7).reduce((s, r) => s + r.vibration, 0) / 7)
      .toBeGreaterThan(telemetryFor(unitById('P-101')).slice(-7).reduce((s, r) => s + r.vibration, 0) / 7)
  })

  it('turns sensor deviations into a bounded health index that falls as wear grows', () => {
    const rows = telemetryFor(pump)
    const hi = healthIndex(rows)
    expect(hi[0].health).toBeGreaterThan(hi[hi.length - 1].health)
    expect(hi.every(h => h.health >= 0 && h.health <= 100)).toBe(true)
    expect(hi.every(h => h.degradation >= 0)).toBe(true)
    const spec = SENSORS[0]
    expect(sensorDeviation(rows[5], spec)).toBeLessThan(sensorDeviation(rows[rows.length - 1], spec))
    // A pressure drop is bad, so its deviation is sign-flipped.
    const pr = SENSORS[3]
    const fake = { ...rows[0], pressure: pr.baseline - 2 * pr.scale }
    expect(sensorDeviation(fake, pr, { loadAdjust: 0 })).toBeGreaterThan(1.5)
  })

  it('scores anomalies against the healthy reference window and separates degraded days', () => {
    const series = scoreUnit(pump, { zThreshold: 3.5 })
    const stats = anomalyStats(series)
    expect(stats.flagged).toBeGreaterThan(10)
    expect(stats.recall).toBeGreaterThan(0.85)
    expect(stats.precision).toBeGreaterThan(0.7)
    expect(stats.truePositives + stats.falseNegatives).toBe(series.filter(r => r.degraded).length)
    expect(series.filter(r => r.degraded).length).toBeGreaterThan(20)
    expect(stats.f1).toBeGreaterThan(0.75)
    // A stricter threshold flags no more days than a looser one.
    expect(anomalyStats(scoreUnit(pump, { zThreshold: 6 })).flagged).toBeLessThanOrEqual(stats.flagged)
    expect(anomalyStats(scoreUnit(pump, { zThreshold: 2 })).flagged).toBeGreaterThanOrEqual(stats.flagged)
    expect(median([3, 1, 2])).toBe(2)
    expect(median([4, 1, 3, 2])).toBe(2.5)
    expect(robustZ([0, 0, 0, 0, 0, 0, 0, 0], 0)).toBe(0)
  })

  it('fits the log-linear trend and estimates RUL with an uncertainty interval', () => {
    const curve = [0.1, 0.12, 0.15, 0.19, 0.24, 0.3, 0.38, 0.48]
    const trend = fitLogTrend(curve, 8)
    expect(trend.slope).toBeGreaterThan(0)
    expect(trend.r2).toBeGreaterThan(0.98)
    const est = estimateRul(curve, { window: 8, dFail: 1 })
    expect(est.reliable).toBe(true)
    expect(est.rul).toBeGreaterThan(0)
    expect(est.lo).toBeLessThanOrEqual(est.rul)
    expect(est.hi).toBeGreaterThanOrEqual(est.rul)
    expect(est.sigma).toBeGreaterThan(0)
    // Flat noise is not a reliable trend.
    const flat = estimateRul([0.1, 0.101, 0.099, 0.1, 0.1, 0.099, 0.1, 0.101, 0.1, 0.1], { window: 10 })
    expect(flat.reliable).toBe(false)
    expect(flat.rul).toBe(Infinity)
  })

  it('estimates RUL in the right range for the hidden ground truth', () => {
    const plan = planMaintenance(defaultWhatIf('P-102'))
    expect(plan.trueRul).toBeGreaterThan(20)
    expect(Math.abs(plan.rulError)).toBeLessThan(plan.trueRul * 0.35)
    expect(plan.rul.lo).toBeLessThanOrEqual(plan.rul.rul)
    expect(plan.rul.hi).toBeGreaterThanOrEqual(plan.rul.rul)
    const critical = planMaintenance(defaultWhatIf('P-103'))
    expect(critical.rul.rul).toBeLessThan(plan.rul.rul)
    expect(critical.decision.optimalDay).toBeLessThan(plan.decision.optimalDay)
    expect(critical.riskBand.tone === 'risk' || critical.riskBand.tone === 'critical').toBe(true)
    const healthy = planMaintenance(defaultWhatIf('P-101'))
    expect(healthy.rul.reliable).toBe(false)
    expect(healthy.riskBand.label).toBe('Stable')
    expect(healthy.decision.deferOnly).toBe(true)
  })

  it('minimises expected cost per operating day with an interior maintenance day', () => {
    expect(normalCdf(0)).toBeCloseTo(0.5, 6)
    const plan = planMaintenance(defaultWhatIf('P-102'))
    const d = plan.decision
    expect(d.optimalDay).toBeGreaterThan(0)
    expect(d.optimalDay).toBeLessThan(d.horizon)
    expect(d.curve).toHaveLength(d.horizon + 1)
    expect(d.optimalCostPerDay).toBeLessThanOrEqual(Math.min(...d.curve.map(c => c.costPerDay)) + 1e-9)
    expect(d.optimalCostPerDay).toBeLessThan(d.runToFailureCostPerDay)
    expect(d.savingsPct).toBeGreaterThan(0.2)
    // Waiting until the very end is expensive; maintaining today wastes life.
    expect(d.curve[d.horizon].costPerDay).toBeGreaterThan(d.optimalCostPerDay)
    expect(d.curve[0].costPerDay).toBeGreaterThan(d.optimalCostPerDay)
    const est = plan.rul
    const manual = decideMaintenance(est, DEFAULT_COSTS, 60)
    expect(manual.optimalDay).toBe(d.optimalDay)
  })

  it('responds to every what-if control', () => {
    const base = defaultWhatIf('P-102')
    const plan = planMaintenance(base)
    // Failure cost up → schedule earlier.
    const pricier = planMaintenance({ ...base, failureCost: 900000 })
    expect(pricier.decision.optimalDay).toBeLessThanOrEqual(plan.decision.optimalDay)
    expect(pricier.decision.savingsPct).toBeGreaterThan(plan.decision.savingsPct)
    // Higher preventive cost → wait longer.
    const costlyPm = planMaintenance({ ...base, preventiveCost: 160000 })
    expect(costlyPm.decision.optimalDay).toBeGreaterThanOrEqual(plan.decision.optimalDay)
    // Higher failure threshold → more life left.
    const lenient = planMaintenance({ ...base, dFail: 1.25 })
    expect(lenient.rul.rul).toBeGreaterThan(plan.rul.rul)
    // Noisier data → wider interval.
    const noisy = planMaintenance({ ...base, noiseScale: 2.5 })
    expect(noisy.rul.sigma).toBeGreaterThan(plan.rul.sigma)
    expect(noisy.rul.hi - noisy.rul.lo).toBeGreaterThan(plan.rul.hi - plan.rul.lo)
    // Calibration gain below one makes the unit look healthier.
    const calm = planMaintenance({ ...base, gainScale: 0.7 })
    expect(calm.degradationNow).toBeLessThan(plan.degradationNow)
    expect(calm.rul.rul).toBeGreaterThan(plan.rul.rul)
    // Longer trend window and anomaly threshold are respected.
    expect(planMaintenance({ ...base, window: 14 }).rul.trend.window).toBe(14)
    expect(planMaintenance({ ...base, zThreshold: 5 }).anomaly.flagged).toBeLessThanOrEqual(plan.anomaly.flagged)
    // Every unit yields a finite health value and a recommendation.
    for (const u of UNITS) {
      const p = planMaintenance(defaultWhatIf(u.id))
      expect(p.healthNow).toBeGreaterThanOrEqual(0)
      expect(p.healthNow).toBeLessThanOrEqual(100)
      expect(p.recommendation.length).toBeGreaterThan(30)
      expect(p.sensorSummary).toHaveLength(4)
      expect(p.decision.curve.every(c => Number.isFinite(c.costPerDay))).toBe(true)
    }
  })
})

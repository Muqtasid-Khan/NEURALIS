import { describe, expect, it } from 'vitest'
import {
  CALENDAR, FMCG_SKUS, HISTORY_DAYS, HORIZON_DAYS, MODEL_IDS, SCORE_WEIGHTS, aggregate, backtestAll, bestModel,
  defaultWhatIf, forecast, historyFor, normalCdf, planReplenishment, skuById, zForService,
} from './fmcg'

const sku = skuById('yogurt')

describe('FMCG demand engine', () => {
  it('builds a 52-week history and an 84-day forecast calendar', () => {
    expect(CALENDAR).toHaveLength(HISTORY_DAYS + HORIZON_DAYS)
    expect(CALENDAR[0].iso).toBe('2025-12-29')
    expect(CALENDAR[0].dow).toBe(0)
    expect(CALENDAR[HISTORY_DAYS - 1].iso).toBe('2026-12-27')
    expect(CALENDAR[HISTORY_DAYS - 1].dow).toBe(6)
    expect(CALENDAR.some(d => d.promo && !d.inHistory)).toBe(true)
    expect(CALENDAR.some(d => d.holiday)).toBe(true)
  })

  it('generates deterministic, positive, SKU-specific daily sales', () => {
    for (const s of FMCG_SKUS) {
      const a = historyFor(s), b = historyFor(s)
      expect(a).toHaveLength(HISTORY_DAYS)
      expect(a).toBe(b)
      expect(a.every(v => Number.isFinite(v) && v >= 0)).toBe(true)
      expect(Math.min(...a)).toBeGreaterThan(0)
    }
    const means = FMCG_SKUS.map(s => historyFor(s).reduce((x, y) => x + y, 0) / HISTORY_DAYS)
    expect(new Set(means.map(m => Math.round(m))).size).toBe(FMCG_SKUS.length)
    // Promo days should sell more than the surrounding baseline on average.
    const promo = CALENDAR.slice(0, HISTORY_DAYS).filter(d => d.promo && !d.holiday)
    const quiet = CALENDAR.slice(0, HISTORY_DAYS).filter(d => !d.promo && !d.holiday)
    const h = historyFor(skuById('biscuits'))
    const avg = (days: typeof promo) => days.reduce((s, d) => s + h[d.index], 0) / days.length
    expect(avg(promo)).toBeGreaterThan(avg(quiet) * 1.12)
  })

  it('computes the normal CDF and service factor accurately', () => {
    expect(normalCdf(0)).toBeCloseTo(0.5, 6)
    expect(normalCdf(1.6449)).toBeCloseTo(0.95, 3)
    expect(normalCdf(-1.96)).toBeCloseTo(0.025, 3)
    expect(zForService(0.95)).toBeCloseTo(1.645, 2)
    expect(zForService(0.99)).toBeCloseTo(2.326, 2)
    expect(zForService(0.5)).toBe(0)
  })

  it('backtests all three models and picks the lowest WAPE', () => {
    for (const s of FMCG_SKUS) {
      const res = backtestAll(s, historyFor(s))
      expect(res.map(r => r.model)).toEqual(MODEL_IDS)
      for (const r of res) {
        expect(Number.isFinite(r.wape)).toBe(true)
        expect(r.wape).toBeGreaterThan(0)
        expect(r.wape).toBeLessThan(0.6)
        expect(Math.abs(r.bias)).toBeLessThan(0.6)
      }
      const best = bestModel(res)
      expect(res.find(r => r.model === best)!.wape).toBe(Math.min(...res.map(r => r.wape)))
      expect(Math.abs(res.find(r => r.model === best)!.bias)).toBeLessThan(0.12)
    }
    // The harmonic model knows about promotions and holidays, so it should beat seasonal naive on a promo-heavy SKU.
    const bisc = backtestAll(skuById('biscuits'), historyFor(skuById('biscuits')))
    expect(bisc.find(r => r.model === 'harmonic')!.wape).toBeLessThan(bisc.find(r => r.model === 'seasonal-naive')!.wape)
  })

  it('forecasts with widening uncertainty bands that respect the daily horizon', () => {
    const h = historyFor(sku)
    const fc = forecast(sku, h, 'harmonic')
    expect(fc.points).toHaveLength(HORIZON_DAYS)
    for (const p of fc.points) {
      expect(p.mean).toBeGreaterThanOrEqual(0)
      expect(p.sigma).toBeGreaterThan(0)
      expect(p.lo95).toBeLessThanOrEqual(p.mean)
      expect(p.hi95).toBeGreaterThanOrEqual(p.mean)
      expect(p.lo80).toBeGreaterThanOrEqual(p.lo95)
    }
    // Promo days are forecast above the adjacent non-promo days for the same weekday pattern.
    const promo = fc.points.filter(p => p.promo && !p.holiday)
    const quiet = fc.points.filter(p => !p.promo && !p.holiday)
    expect(promo.reduce((s, p) => s + p.mean, 0) / promo.length).toBeGreaterThan(quiet.reduce((s, p) => s + p.mean, 0) / quiet.length)
  })

  it('responds to every forecast what-if input', () => {
    const h = historyFor(sku)
    const base = forecast(sku, h, 'harmonic')
    const promo = forecast(sku, h, 'harmonic', { promoUplift: sku.promoUplift + 0.3 })
    const promoDay = base.points.findIndex(p => p.promo)
    expect(promo.points[promoDay].mean).toBeGreaterThan(base.points[promoDay].mean * 1.15)
    const quietDay = base.points.findIndex(p => !p.promo)
    expect(promo.points[quietDay].mean).toBeCloseTo(base.points[quietDay].mean, 6)
    const shifted = forecast(sku, h, 'harmonic', { demandShift: 0.2 })
    expect(shifted.points[0].mean).toBeCloseTo(base.points[0].mean * 1.2, 4)
    const vol = forecast(sku, h, 'harmonic', { volatility: 2 })
    expect(vol.points[0].sigma).toBeCloseTo(base.points[0].sigma * 2, 4)
    expect(vol.points[0].mean).toBeCloseTo(base.points[0].mean, 6)
  })

  it('aggregates daily forecasts into weeks and months without losing demand', () => {
    const fc = forecast(sku, historyFor(sku), 'harmonic')
    const daily = fc.points.reduce((s, p) => s + p.mean, 0)
    const weeks = aggregate(fc.points, 'week')
    const months = aggregate(fc.points, 'month')
    expect(weeks.reduce((s, b) => s + b.mean, 0)).toBeCloseTo(daily, 6)
    expect(months.reduce((s, b) => s + b.mean, 0)).toBeCloseTo(daily, 6)
    expect(weeks[0].days).toBeGreaterThanOrEqual(1)
    expect(weeks.every(b => b.sigma > 0 && b.hi95 > b.mean)).toBe(true)
    expect(months.length).toBeGreaterThanOrEqual(3)
  })

  it('computes a coherent replenishment plan for the default scenario', () => {
    const plan = planReplenishment(defaultWhatIf('yogurt'))
    expect(plan.z).toBeCloseTo(1.645, 2)
    expect(plan.reorderPoint).toBeCloseTo(plan.muL + plan.z * plan.sigmaL, 6)
    expect(plan.orderUpTo).toBeCloseTo(plan.muLR + plan.z * plan.sigmaLR, 6)
    expect(plan.safetyStock).toBeCloseTo(plan.z * plan.sigmaL, 6)
    expect(plan.orderQty % plan.sku.casePack).toBe(0)
    expect(plan.orderQty).toBeGreaterThanOrEqual(plan.rawOrder)
    expect(plan.orderQty - plan.rawOrder).toBeLessThan(plan.sku.casePack)
    expect(plan.stockoutRisk).toBeGreaterThanOrEqual(0)
    expect(plan.stockoutRisk).toBeLessThanOrEqual(1)
    expect(plan.expiryRisk).toBeGreaterThanOrEqual(0)
    expect(plan.expiryRisk).toBeLessThanOrEqual(1)
    expect(plan.score).toBeGreaterThan(0)
    expect(plan.score).toBeLessThanOrEqual(100)
    expect(plan.projection.length).toBeGreaterThan(plan.whatIf.leadTimeDays)
    expect(plan.weekly.length).toBeGreaterThanOrEqual(12)
    expect(plan.recommendation.length).toBeGreaterThan(30)
  })

  it('defines the Replenishment Score as a bounded weighted combination of its four parts', () => {
    const weights = Object.values(SCORE_WEIGHTS)
    expect(weights.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 10)
    const plan = planReplenishment(defaultWhatIf('juice'))
    const recomputed = 100 * (SCORE_WEIGHTS.service * plan.parts.service + SCORE_WEIGHTS.efficiency * plan.parts.efficiency + SCORE_WEIGHTS.freshness * plan.parts.freshness + SCORE_WEIGHTS.accuracy * plan.parts.accuracy)
    expect(plan.score).toBeCloseTo(recomputed, 8)
    expect(plan.parts.service).toBeCloseTo(1 - plan.stockoutRisk, 8)
    expect(plan.parts.accuracy).toBeCloseTo(Math.max(0, 1 - plan.wape), 8)
    for (const v of Object.values(plan.parts)) { expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThanOrEqual(1) }
  })

  it('moves the plan in the right direction when what-if inputs change', () => {
    const base = defaultWhatIf('juice')
    const plan = planReplenishment(base)
    const longLead = planReplenishment({ ...base, leadTimeDays: 10 })
    expect(longLead.muL).toBeGreaterThan(plan.muL)
    expect(longLead.sigmaL).toBeGreaterThan(plan.sigmaL)
    expect(longLead.safetyStock).toBeGreaterThan(plan.safetyStock)
    expect(longLead.orderUpTo).toBeGreaterThan(plan.orderUpTo)

    const highService = planReplenishment({ ...base, serviceLevel: 0.99 })
    expect(highService.z).toBeGreaterThan(plan.z)
    expect(highService.safetyStock).toBeGreaterThan(plan.safetyStock)
    expect(highService.orderQty).toBeGreaterThanOrEqual(plan.orderQty)

    const volatile = planReplenishment({ ...base, volatility: 2 })
    expect(volatile.sigmaL).toBeCloseTo(plan.sigmaL * 2, 5)
    expect(volatile.score).toBeLessThan(plan.score)

    const promo = planReplenishment({ ...base, promoUplift: base.promoUplift + 0.25 })
    expect(promo.forecast.points.reduce((s, p) => s + p.mean, 0)).toBeGreaterThan(plan.forecast.points.reduce((s, p) => s + p.mean, 0))

    const busy = planReplenishment({ ...base, demandShift: 0.2 })
    expect(busy.orderUpTo).toBeGreaterThan(plan.orderUpTo)
    expect(busy.stockoutRisk).toBeGreaterThanOrEqual(plan.stockoutRisk)

    const overstocked = planReplenishment({ ...base, onHand: Math.ceil(plan.orderUpTo * 1.8) })
    expect(overstocked.orderQty).toBe(0)
    expect(overstocked.excess).toBeGreaterThan(0)
    expect(overstocked.parts.efficiency).toBeLessThan(1)
    expect(overstocked.score).toBeLessThan(plan.score)

    const stockedOut = planReplenishment({ ...base, onHand: 0 })
    expect(stockedOut.stockoutRisk).toBeGreaterThan(0.5)
    expect(stockedOut.orderQty).toBeGreaterThan(0)
    expect(stockedOut.parts.service).toBeLessThan(plan.parts.service)

    const alt = planReplenishment({ ...base, model: 'holt-winters' })
    expect(alt.model).toBe('holt-winters')
    expect(alt.modelChosenByBacktest).toBe(false)
    expect(alt.score).not.toBe(plan.score)
  })

  it('offers each SKU a distinct default scenario and a finite score', () => {
    const ids = FMCG_SKUS.map(s => planReplenishment(defaultWhatIf(s.id)).score)
    expect(ids.every(s => Number.isFinite(s) && s >= 0 && s <= 100)).toBe(true)
    expect(new Set(FMCG_SKUS.map(s => s.id)).size).toBe(6)
  })
})

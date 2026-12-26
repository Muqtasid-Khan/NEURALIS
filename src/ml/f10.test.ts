import { describe, expect, it } from 'vitest'
import { gdFit, mse, olsFit, r2 } from './more'
import { evaluateRegression, regressionData, regressionMetrics } from './regression'

describe('F10 linear regression split protocol', () => {
  it('splits 60 points deterministically into disjoint 36/12/12 sets', () => {
    const a = regressionData(1.5, 3), b = regressionData(1.5, 3)
    expect(a).toEqual(b)
    expect(a.train.x).toHaveLength(36)
    expect(a.val.x).toHaveLength(12)
    expect(a.test.x).toHaveLength(12)
    expect(a.train.y).toHaveLength(36)
    expect(a.val.y).toHaveLength(12)
    expect(a.test.y).toHaveLength(12)
    const xs = [...a.train.x, ...a.val.x, ...a.test.x]
    expect(xs).toHaveLength(60)
    expect(new Set(xs).size).toBe(60)
    expect([...xs].sort((p, q) => p - q)).toEqual([...a.all.x].sort((p, q) => p - q))
  })

  it('fits on training data only and test labels cannot affect coefficients or metrics', () => {
    const data = regressionData(1.5, 3)
    const base = evaluateRegression(data, 0.02, 100)
    expect(base.ols).toEqual(olsFit(data.train.x, data.train.y))
    expect(base.gd.a).toBeCloseTo(gdFit(data.train.x, data.train.y, 0.02, 100).a, 12)
    expect(base.gd.b).toBeCloseTo(gdFit(data.train.x, data.train.y, 0.02, 100).b, 12)
    const changedTest = { ...data, test: { x: data.test.x, y: data.test.y.map(v => v + 100) } }
    const alt = evaluateRegression(changedTest, 0.02, 100)
    expect(alt.ols).toEqual(base.ols)
    expect(alt.gd).toEqual(base.gd)
    expect(alt.metrics.ols.train).toEqual(base.metrics.ols.train)
    expect(alt.metrics.ols.val).toEqual(base.metrics.ols.val)
    expect(alt.metrics.gd.train).toEqual(base.metrics.gd.train)
    expect(alt.metrics.gd.val).toEqual(base.metrics.gd.val)
    expect(alt.metrics.ols.test).not.toEqual(base.metrics.ols.test)
    expect(alt.metrics.gd.test).not.toEqual(base.metrics.gd.test)
  })

  it('does not refit coefficients when validation labels change', () => {
    const data = regressionData(1.5, 3)
    const base = evaluateRegression(data, 0.02, 100)
    const changedVal = { ...data, val: { x: data.val.x, y: data.val.y.map(v => v + 100) } }
    const alt = evaluateRegression(changedVal, 0.02, 100)
    expect(alt.ols).toEqual(base.ols)
    expect(alt.gd).toEqual(base.gd)
    expect(alt.metrics.ols.train).toEqual(base.metrics.ols.train)
    expect(alt.metrics.ols.test).toEqual(base.metrics.ols.test)
    expect(alt.metrics.gd.train).toEqual(base.metrics.gd.train)
    expect(alt.metrics.gd.test).toEqual(base.metrics.gd.test)
    expect(alt.metrics.ols.val).not.toEqual(base.metrics.ols.val)
    expect(alt.metrics.gd.val).not.toEqual(base.metrics.gd.val)
  })

  it('reports training, validation and final test metrics on their respective sets', () => {
    const data = regressionData(1.5, 3), res = evaluateRegression(data, 0.02, 100)
    for (const model of ['ols', 'gd'] as const) {
      const fit = res[model]
      for (const part of ['train', 'val', 'test'] as const) {
        const set = data[part]
        expect(res.metrics[model][part]).toEqual(regressionMetrics(fit, set))
        expect(res.metrics[model][part].mse).toBeCloseTo(mse(set.x, set.y, fit.a, fit.b), 12)
        expect(res.metrics[model][part].r2).toBeCloseTo(r2(set.x, set.y, fit.a, fit.b), 12)
      }
    }
  })
})

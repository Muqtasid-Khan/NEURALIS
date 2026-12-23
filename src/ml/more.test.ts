import { describe, expect, it } from 'vitest'
import { gdFit, mse, nbFit, nbPosterior, olsFit, r2 } from './more'

describe('linear regression numerical examples', () => {
  it('reproduces the hand-calculated OLS line', () => {
    const x = [1, 2, 3, 4]
    const y = [2, 3, 5, 4]
    const fit = olsFit(x, y)
    expect(fit.a).toBeCloseTo(0.8, 12)
    expect(fit.b).toBeCloseTo(1.5, 12)
    expect(mse(x, y, fit.a, fit.b)).toBeCloseTo(0.45, 12)
    expect(r2(x, y, fit.a, fit.b)).toBeCloseTo(0.64, 12)
  })

  it('takes the documented first gradient-descent step', () => {
    const fit = gdFit([1, 2], [2, 3], 0.1, 1)
    expect(fit.b).toBeCloseTo(0.5, 12)
    expect(fit.a).toBeCloseTo(0.8, 12)
    expect(fit.loss[0]).toBeCloseTo(6.5, 12)
  })
})

describe('Gaussian Naive Bayes numerical stability', () => {
  it('returns finite, normalised posteriors for a query', () => {
    const model = nbFit({
      X: [[0, 0], [0, 2], [2, 0], [2, 2]],
      y: [0, 0, 1, 1],
    })
    const posterior = nbPosterior(model, [0.1, 0.2])
    expect(posterior).toHaveLength(2)
    expect(posterior.every(Number.isFinite)).toBe(true)
    expect(posterior.reduce((sum, value) => sum + value, 0)).toBeCloseTo(1, 12)
    expect(posterior[0]).toBeGreaterThan(posterior[1])
  })
})

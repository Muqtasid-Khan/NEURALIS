import { describe, it, expect } from 'vitest'
import { svmFit, svmData, scores } from './svm'

describe('SVM', () => {
  it('matches the worked two-point example', () => {
    const m = svmFit({ X: [[1, 1], [-1, -1]], y: [1, 0] }, 10, 'linear', 1)
    expect(m.alpha[0]).toBeCloseTo(0.25); expect(m.b).toBeCloseTo(0)
    expect(m.width).toBeCloseTo(2 * Math.SQRT2); expect(m.f([1, 1])).toBeCloseTo(1)
  })
  it('satisfies the dual constraints and converges', () => {
    const { train } = svmData('blobs', 0.9, 3), m = svmFit(train, 1, 'rbf', 1)
    expect(m.converged).toBe(true)
    expect(m.alpha.every(a => a >= -1e-9 && a <= 1 + 1e-9)).toBe(true)
    expect(m.alpha.reduce((s, a, i) => s + a * (train.y[i] ? 1 : -1), 0)).toBeCloseTo(0)
  })
  it('needs a kernel for circles', () => {
    const { train, test } = svmData('circles', 0.2, 5)
    expect(scores(svmFit(train, 1, 'rbf', 1).f, test).acc).toBeGreaterThan(scores(svmFit(train, 1, 'linear', 1).f, test).acc)
  })
})

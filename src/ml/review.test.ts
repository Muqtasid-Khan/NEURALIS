import { describe, expect, it } from 'vitest'
import { knnPredict, rng } from './core'
import { logFit, nbFit, nbPosterior } from './more'
import { dot, eigenSym3, pca3, reconstruct } from './pca3'
import { svmFit } from './svm'

describe('reviewed kernels on edge and degenerate inputs', () => {
  it('kNN sends a two-class tie to the class of the nearest neighbour', () => {
    const d = { X: [[1], [-1]], y: [1, 0] }
    expect(knnPredict(d, [0], 2)).toBe(1)
    expect(knnPredict(d, [0.2], 2)).toBe(1)
    expect(knnPredict(d, [-0.2], 2)).toBe(0)
  })

  it('Gaussian Naive Bayes returns a point mass when only one class is observed', () => {
    const m = nbFit({ X: [[1], [2]], y: [1, 1] })
    expect(m).toHaveLength(1)
    expect(m[0].prior).toBe(1)
    expect(nbPosterior(m, [1000])).toEqual([1])
  })

  it('logistic regression with zero epochs returns the initial zero coefficients and ln 2 loss', () => {
    const m = logFit({ X: [[1], [2]], y: [0, 1] }, 0.5, 0)
    expect(m.w).toEqual([0])
    expect(m.b).toBe(0)
    expect(m.loss).toBeCloseTo(Math.LN2, 12)
    expect(m.prob([0])).toBeCloseTo(0.5, 12)
  })

  it('SVM handles overlapping classes reproducibly and finitely', () => {
    const d = { X: [[0, 0], [0.1, 0.1], [1, 1], [1.1, 1.1], [0.5, 0.5], [0.6, 0.4]], y: [0, 1, 1, 0, 0, 1] }
    const a = svmFit(d, 1, 'rbf', 1)
    const b = svmFit(d, 1, 'rbf', 1)
    expect(a.alpha).toEqual(b.alpha)
    expect(a.b).toBeCloseTo(b.b, 12)
    expect(a.converged).toBe(true)
    expect(Number.isFinite(a.b)).toBe(true)
    expect(d.X.every(x => Number.isFinite(a.f(x)))).toBe(true)
    expect(a.sv.length).toBeGreaterThan(0)
  })

  it('SVM with maxIter = 0 returns the initial state without NaN', () => {
    const d = { X: [[-1], [1]], y: [0, 1] }
    const m = svmFit(d, 1, 'linear', 1, 0)
    expect(m.iter).toBe(0)
    expect(m.alpha).toEqual([0, 0])
    expect(m.b).toBe(0)
    expect(Number.isFinite(m.f([0]))).toBe(true)
    expect(m.width).toBe(Infinity)
  })

  it('3D PCA solves an axis-aligned cloud exactly and matches the reconstruction identity', () => {
    const p = pca3([[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0]])
    expect(p.values[0]).toBeCloseTo(1 / 3, 12)
    expect(p.values[1]).toBeCloseTo(1 / 3, 12)
    expect(p.values[2]).toBeCloseTo(0, 12)
    expect(reconstruct(p, 1).mse).toBeCloseTo(0.25, 12)
    expect(reconstruct(p, 2).mse).toBeCloseTo(0, 12)
  })

  it('3D PCA stays finite on identical points and the zero matrix', () => {
    const identical = pca3([[1, 2, 3], [1, 2, 3], [1, 2, 3]])
    expect(identical.values).toEqual([0, 0, 0])
    expect(identical.ratio).toEqual([0, 0, 0])
    expect(reconstruct(identical, 1).mse).toBe(0)
    const zero = eigenSym3([[0, 0, 0], [0, 0, 0], [0, 0, 0]])
    expect(zero.map(e => e.value)).toEqual([0, 0, 0])
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) expect(dot(zero[i].vector, zero[j].vector)).toBeCloseTo(i === j ? 1 : 0, 12)
  })

  it('3D Jacobi eigensolver satisfies Av = λv and orthonormality on seeded covariance matrices', () => {
    const r = rng(20261226)
    for (let trial = 0; trial < 25; trial++) {
      const B = Array.from({ length: 3 }, () => Array.from({ length: 3 }, () => (r() - 0.5) * 10))
      const A = Array.from({ length: 3 }, (_, i) => Array.from({ length: 3 }, (_, j) => [0, 1, 2].reduce((s, k) => s + B[i][k] * B[j][k], 0)))
      const e = eigenSym3(A)
      e.forEach(({ value, vector }, i) => {
        A.forEach((row, d) => expect(dot(row, vector)).toBeCloseTo(value * vector[d], 8))
        e.forEach(({ vector: other }, j) => expect(dot(vector, other)).toBeCloseTo(i === j ? 1 : 0, 10))
      })
    }
  })
})

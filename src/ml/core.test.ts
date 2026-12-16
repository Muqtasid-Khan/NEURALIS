import { describe, it, expect } from 'vitest'
import { knnPredict, kmInit, kmStep, blobs, dist2 } from './core'
describe('kNN', () => {
  const tr = { X: [[0, 0], [0, 1], [5, 5], [5, 6]], y: [0, 0, 1, 1] }
  it('classifies by nearest points', () => { expect(knnPredict(tr, [0.2, 0.3], 3)).toBe(0); expect(knnPredict(tr, [4.8, 5.1], 3)).toBe(1) })
  it('k=1 reproduces training labels', () => tr.X.forEach((p, i) => expect(knnPredict(tr, p, 1)).toBe(tr.y[i])))
})
describe('k-Means', () => {
  it('inertia never increases and the algorithm converges', () => {
    const { X } = blobs(150, [[0, 0], [4, 4], [0, 5]], 0.6, 3); let s = kmInit(X, 3, 1), prev = s.inertia
    for (let i = 0; i < 50 && !s.converged; i++) { s = kmStep(X, s); expect(s.inertia).toBeLessThanOrEqual(prev + 1e-9); prev = s.inertia }
    expect(s.converged).toBe(true)
  })
  it('centroids equal cluster means at convergence (hand-checkable)', () => {
    const X = [[0, 0], [2, 0], [10, 10], [12, 10]]; let s = { cents: [[0, 0], [12, 10]], labels: [0, 0, 1, 1], inertia: 0, iter: 0, converged: false }
    s = kmStep(X, s); expect(s.cents[0]).toEqual([1, 0]); expect(s.cents[1]).toEqual([11, 10]); expect(dist2(s.cents[0], [1, 0])).toBe(0)
  })
})
import { olsFit, gdFit, pca2, nbFit, nbPosterior, treeFit, treePredict } from './more'
describe('regression / PCA / NB / tree', () => {
  it('OLS recovers exact line', () => { const f = olsFit([0, 1, 2, 3], [1, 3, 5, 7]); expect(f.a).toBeCloseTo(2); expect(f.b).toBeCloseTo(1) })
  it('GD approaches OLS', () => { const x = [0, 1, 2, 3], y = [1, 3, 5, 7], g = gdFit(x, y, 0.05, 5000); expect(g.a).toBeCloseTo(2, 2); expect(g.b).toBeCloseTo(1, 2) })
  it('PCA eigenvalues of known covariance', () => { const p = pca2([[1, 1], [2, 2], [3, 3]]); expect(p.l1).toBeCloseTo(2); expect(p.l2).toBeCloseTo(0) })
  it('NB posteriors sum to 1 and pick the closer class', () => { const m = nbFit({ X: [[0], [1], [10], [11]], y: [0, 0, 1, 1] }); const q = nbPosterior(m, [0.5]); expect(q[0] + q[1]).toBeCloseTo(1); expect(q[0]).toBeGreaterThan(0.99) })
  it('tree separates a threshold split exactly', () => { const t = treeFit([[0], [1], [2], [3]], [0, 0, 1, 1], 1); expect(treePredict(t, [0.4])).toBe(0); expect(treePredict(t, [2.6])).toBe(1) })
})

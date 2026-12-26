import { describe, it, expect } from 'vitest'
import { cloud, dot, eigenSym3, pca3, reconstruct } from './pca3'

const X = cloud(120, 0.7, 0.4), p = pca3(X), sum = (a: number[]) => a.reduce((s, x) => s + x, 0)
describe('3D PCA', () => {
  it('centres every column', () => { for (let j = 0; j < 3; j++) expect(sum(p.centred.map(r => r[j]))).toBeCloseTo(0, 8) })
  it('solves a known matrix', () => {
    const e = eigenSym3([[2, 1, 0], [1, 2, 0], [0, 0, 5]])
    expect(e.map(x => x.value)).toEqual([expect.closeTo(5, 10), expect.closeTo(3, 10), expect.closeTo(1, 10)])
  })
  it('returns orthonormal eigenvectors with Σv = λv', () => p.vectors.forEach((v, i) => {
    p.vectors.forEach((u, j) => expect(dot(u, v)).toBeCloseTo(+(i === j), 9))
    p.cov.forEach((row, d) => expect(dot(row, v)).toBeCloseTo(p.values[i] * v[d], 8))
  }))
  it('score variance equals the eigenvalue', () => p.values.forEach((l, j) => expect(sum(p.scores.map(s => s[j] ** 2)) / 119).toBeCloseTo(l, 8)))
  it('ratios accumulate to one', () => expect(p.cumulative[2]).toBeCloseTo(1, 10))
  it('reconstruction error is (n−1)/n times the discarded eigenvalues', () => {
    for (const k of [1, 2, 3]) expect(reconstruct(p, k).mse).toBeCloseTo(sum(p.values.slice(k)) * 119 / 120, 8)
  })
  it('is deterministic', () => expect(cloud(20, 0.5, 1)).toEqual(cloud(20, 0.5, 1)))
})

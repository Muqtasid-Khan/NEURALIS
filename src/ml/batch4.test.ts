import { describe, expect, it } from 'vitest'
import { kmInit, kmStep, KState } from './core'
import { pca2 } from './more'
import { audit } from '../content/audit'
import { GUIDES } from '../content/registry'
import { GALAXIES } from '../data/universe'
const X = [[1], [2.001], [4], [10], [12]], P = [[-2, -1], [-1, -2], [1, 2], [2, 1]]
const start: KState = { cents: [[1], [2]], labels: [0, 1, 1, 1, 1], inertia: 168.000001, iter: 0, converged: false }
describe('k-means', () => {
  it('matches the worked example and converges', () => { const a = kmStep(X, start), b = kmStep(X, a); expect(a.cents[0][0]).toBeCloseTo(1, 12); expect(a.cents[1][0]).toBeCloseTo(7.00025, 12); expect(a.inertia).toBeCloseTo(43.998001125, 10); expect(b.cents[0][0]).toBeCloseTo(7.001 / 3, 12); expect(b.cents[1][0]).toBeCloseTo(11, 12); expect(b.inertia).toBeCloseTo(6.666000666666667, 10); expect(kmStep(X, b).converged).toBe(true) })
  it('is seeded with distinct centroids and non-increasing inertia', () => { let s = kmInit(X, 3, 4); expect(s).toEqual(kmInit(X, 3, 4)); expect(new Set(s.cents.map(c => c[0])).size).toBe(3); for (let i = 0; i < 6; i++) { const n = kmStep(X, s); expect(n.inertia).toBeLessThanOrEqual(s.inertia + 1e-12); s = n } })
  it('keeps an empty cluster centroid', () => expect(kmStep(X, { ...start, cents: [[1], [99]], labels: [0, 0, 0, 0, 0] }).cents[1]).toEqual([99]))
  it('rejects invalid input', () => { for (const k of [0, 6, 1.5]) expect(() => kmInit(X, k, 1)).toThrow(RangeError); for (const bad of [[], [[1], [1, 2]], [[NaN]]]) expect(() => kmInit(bad, 1, 1)).toThrow(RangeError); expect(() => kmStep([[1, 2]], start)).toThrow(RangeError); expect(() => kmStep(X, { ...start, labels: [0, 1, 8, 1, 1] })).toThrow(RangeError); expect(() => kmStep(X, { ...start, cents: [[1], [2], [3], [4], [5], [6]] })).toThrow(RangeError) })
})
describe('pca2', () => {
  it('matches the worked example', () => { const p = pca2(P); expect(p.l1).toBeCloseTo(6, 12); expect(p.l2).toBeCloseTo(2 / 3, 12); expect(Math.hypot(...p.v1)).toBeCloseTo(1, 12); expect(p.v1[0] * p.v2[0] + p.v1[1] * p.v2[1]).toBeCloseTo(0, 12); const err = P.reduce((s, q) => { const t = q[0] * p.v1[0] + q[1] * p.v1[1]; return s + (q[0] - t * p.v1[0]) ** 2 + (q[1] - t * p.v1[1]) ** 2 }, 0) / 3; expect(err).toBeCloseTo(p.l2, 12) })
  it('is translation invariant and scale safe', () => { const a = pca2(P); expect(pca2(P.map(q => [q[0] + 100, q[1] - 7])).l1).toBeCloseTo(a.l1, 9); expect(pca2(P.map(q => [q[0] * 1e-8, q[1] * 1e-8])).v1[0]).toBeCloseTo(a.v1[0], 9) })
  it('handles isotropic and constant data', () => { const p = pca2([[1, 0], [-1, 0], [0, 1], [0, -1]]); expect(p.l1).toBeCloseTo(p.l2, 12); expect(Math.hypot(...pca2([[1, 1], [1, 1]]).v1)).toBe(1) })
  it('rejects invalid input', () => { for (const bad of [[[1, 2]], [[1], [2]], [[1, 2], [NaN, 0]]]) expect(() => pca2(bad)).toThrow(RangeError) })
})
it('passes the structural audit for batch 4', async () => { const planets = GALAXIES.flatMap(g => g.planets); for (const id of ['k-means', 'pca', 'manifold-learning']) { const g = (await GUIDES[id].en()).default; expect(audit(g, Boolean(planets.find(p => p.id === id)!.lab)).problems).toEqual([]); expect(g.chapters.some(c => c.blocks.some(b => b.t === 'lab'))).toBe(id !== 'manifold-learning') } })

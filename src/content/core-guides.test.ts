import { describe, expect, it } from 'vitest'
import katex from 'katex'
import { GUIDES } from './registry'
import { dist2, knnPredict } from '../ml/core'
import { nbFit, nbLogJoint, nbPosterior, olsFit, gdFit, mse, r2 } from '../ml/more'
const pts = { X: [[1, 1], [2, 1], [4, 3], [5, 4], [3, 3]], y: [0, 0, 1, 1, 1] }, x = [1, 2, 3, 4], y = [2, 4, 5, 8]
describe('kNN production code', () => {
  it('matches the worked example', () => { expect(pts.X.map(p => dist2(p, [2, 2]))).toEqual([2, 1, 5, 13, 2]); expect([knnPredict(pts, [2, 2], 1), knnPredict(pts, [2, 2], 3), knnPredict(pts, [2, 2], 5)]).toEqual([0, 0, 1]) })
  it('breaks a tie by the nearest class', () => expect(knnPredict({ X: [[1], [-1]], y: [1, 0] }, [0], 2)).toBe(1))
  it('rejects bad input', () => { for (const k of [0, 1.5, 6]) expect(() => knnPredict(pts, [2, 2], k)).toThrow(RangeError); expect(() => knnPredict(pts, [2], 1)).toThrow(RangeError) })
})
describe('Gaussian Naive Bayes production code', () => {
  const m = nbFit({ X: [[1, 2], [3, 4], [5, 5], [7, 9]], y: [0, 0, 1, 1] })
  it('estimates parameters', () => { expect(m.map(c => c.prior)).toEqual([0.5, 0.5]); expect(m.map(c => c.mu)).toEqual([[2, 3], [6, 7]]); expect(m[1].va[1]).toBeCloseTo(4, 5) })
  it('matches scores and posterior', () => { const s = nbLogJoint(m, [3, 4]), p = nbPosterior(m, [3, 4]); expect(s[0]).toBeCloseTo(-3.531025, 4); expect(s[1]).toBeCloseTo(-8.849171, 4); expect(p[0]).toBeCloseTo(0.995122, 5); expect(p[0] + p[1]).toBeCloseTo(1, 12) })
  it('stays finite far away and with constant features', () => { expect(nbPosterior(m, [1000, 1000]).every(Number.isFinite)).toBe(true); expect(nbPosterior(nbFit({ X: [[1], [1], [2]], y: [0, 0, 1] }), [1])[0]).toBeCloseTo(1, 10); expect(() => nbFit({ X: [], y: [] })).toThrow(RangeError) })
})
describe('linear regression production code', () => {
  it('matches OLS', () => { const f = olsFit(x, y); expect(f.a).toBeCloseTo(1.9, 12); expect(f.b).toBeCloseTo(0, 12); expect(mse(x, y, f.a, f.b)).toBeCloseTo(0.175, 12); expect(r2(x, y, f.a, f.b)).toBeCloseTo(0.962667, 6) })
  it('matches one gradient step and its loss', () => { const g = gdFit(x, y, 0.05, 1); expect(g.a).toBeCloseTo(1.425, 12); expect(g.b).toBeCloseTo(0.475, 12); expect(g.loss).toEqual([27.25, mse(x, y, g.a, g.b)]); expect(g.loss[1]).toBeCloseTo(0.9646875, 10) })
  it('handles degenerate input', () => { expect(() => olsFit([1, 1], [1, 2])).toThrow(RangeError); expect(() => olsFit([1], [1, 2])).toThrow(RangeError); expect(() => gdFit([], [], 0.1, 1)).toThrow(RangeError); expect(r2([1, 2], [3, 3], 0, 3)).toBeNaN() })
})
it('renders all display and inline maths in every registered guide', async () => {
  const ids = Object.keys(GUIDES); expect(ids.length).toBeGreaterThanOrEqual(16)
  const check = (tex: string) => expect(() => katex.renderToString(tex, { throwOnError: true, strict: false })).not.toThrow()
  const walk = (v: unknown, key = ''): void => { if (typeof v === 'string') { if (key === 'tex' || key === 'formula') check(v); else if (key !== 'code') for (const m of v.matchAll(/\$([^$]+)\$/g)) check(m[1]) } else if (v && typeof v === 'object') Object.entries(v).forEach(([k, x]) => walk(x, k)) }
  for (const id of ids) { const g = (await GUIDES[id].en()).default; expect(g.id).toBe(id); walk(g) }
}, 30000)

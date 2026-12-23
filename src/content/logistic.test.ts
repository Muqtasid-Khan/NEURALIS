import { describe, expect, it } from 'vitest'
import katex from 'katex'
import { logFit, logLoss, sigmoid } from '../ml/more'
import guide from './algorithms/logistic-regression.en'
const d = { X: [[1], [2]], y: [0, 1] }
describe('logistic regression production code', () => {
  it('matches the worked prediction', () => { expect(sigmoid(-4 + 1.5 * 3)).toBeCloseTo(0.622459, 6); expect(logLoss(0.5, 1)).toBeCloseTo(0.474077, 6) })
  it('matches the worked gradient step', () => { const m = logFit(d, 1, 1); expect(m.b).toBe(0); expect(m.w).toEqual([0.25]); expect(m.loss).toBeCloseTo(0.650008, 6); expect(m.prob([2])).toBeCloseTo(0.622459, 6) })
  it('reports initial loss and then reduces it', () => { expect(logFit(d, 0.5, 0).loss).toBeCloseTo(Math.LN2, 12); expect(logFit(d, 0.5, 200).loss).toBeLessThan(logFit(d, 0.5, 10).loss) })
  it('classifies separable data', () => { const m = logFit({ X: [[-2], [-1], [1], [2]], y: [0, 0, 1, 1] }, 0.5, 100); expect(m.prob([-2])).toBeLessThan(0.5); expect(m.prob([2])).toBeGreaterThan(0.5) })
  it('is stable for extreme logits', () => { expect([sigmoid(1000), sigmoid(-1000), logLoss(1000, 0), logLoss(-1000, 1), logLoss(1000, 1)]).toEqual([1, 0, 1000, 1000, 0]) })
  it('rejects invalid input', () => { for (const bad of [() => logFit({ X: [], y: [] }, 1, 1), () => logFit({ X: [[1]], y: [2] }, 1, 1), () => logFit({ X: [[NaN]], y: [1] }, 1, 1), () => logFit(d, 0, 1), () => logFit(d, 1, 1.5)]) expect(bad).toThrow(RangeError) })
  it('has valid LaTeX', () => { for (const c of guide.chapters) for (const b of c.blocks) if (b.t === 'eq') expect(() => katex.renderToString(b.tex, { throwOnError: true })).not.toThrow() })
})

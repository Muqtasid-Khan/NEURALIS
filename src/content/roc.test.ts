import { describe, it, expect } from 'vitest'
import { rocPoints } from './algorithms/helpers'
const area = (p: [number, number][]) => p.slice(1).reduce((s, [x, y], i) => s + (x - p[i][0]) * (y + p[i][1]) / 2, 0)
describe('empirical ROC', () => {
  it('matches the worked example AUC of 10/12', () => expect(area(rocPoints([0.9, 0.6, 0.4], [0.7, 0.3, 0.2, 0.1]))).toBeCloseTo(10 / 12))
  it('counts a tie as one half', () => expect(area(rocPoints([0.5], [0.5]))).toBeCloseTo(0.5))
})

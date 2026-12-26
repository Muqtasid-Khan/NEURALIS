import { describe, it, expect } from 'vitest'
import { predict } from './apps'
import { effects, studentModel } from './studentExplain'
const sum = (a: number[]) => a.reduce((s, v) => s + v, 0)
describe('student prediction explanation', () => {
  const m = studentModel(5), x = [8, 90, 70]
  it('recovers the generating rule when there is no noise', () => {
    studentModel(0).w.forEach((v, i) => expect(v).toBeCloseTo([5, 3, 0.2, 0.45][i], 8))
  })
  it('baseline plus effects equals the prediction', () => {
    expect(m.baseline + sum(effects(m.w, m.mean, x))).toBeCloseTo(predict(m.w, x), 9)
  })
  it('what-if effects add up to the difference', () => {
    const a = [3, 60, 50]
    expect(sum(effects(m.w, a, x))).toBeCloseTo(predict(m.w, x) - predict(m.w, a), 9)
  })
  it('training residuals average zero and metrics agree with them', () => {
    expect(sum(m.train.residuals)).toBeCloseTo(0, 7)
    expect(m.test.mse).toBeCloseTo(sum(m.test.residuals.map(e => e * e)) / 30, 9)
  })
})

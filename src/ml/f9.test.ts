import { describe, expect, it } from 'vitest'
import { KERNEL_ORDER, scores, selectKernel, svmData, svmEvaluation, svmFit } from './svm'

describe('SVM validation-based kernel selection', () => {
  it('splits 100 points deterministically into disjoint 60/20/20 sets', () => {
    const a = svmData('circles', 0.2, 5), b = svmData('circles', 0.2, 5)
    expect(a).toEqual(b)
    expect(a.train.X).toHaveLength(60)
    expect(a.val.X).toHaveLength(20)
    expect(a.test.X).toHaveLength(20)
    const rows = [...a.train.X, ...a.val.X, ...a.test.X]
    expect(rows).toHaveLength(100)
    expect(new Set(rows.map(r => r.join(','))).size).toBe(100)
    for (const part of [a.train, a.val, a.test]) expect(part.y).toHaveLength(part.X.length)
  })

  it('fits each candidate kernel on training data only', () => {
    const data = svmData('circles', 0.2, 5)
    const base = selectKernel(data.train, data.val, 1, 1)
    expect(base.candidates.map(c => c.k)).toEqual(['linear', 'poly', 'rbf'])
    for (const c of base.candidates) {
      const ref = svmFit(data.train, 1, c.k, 1)
      expect(c.model.alpha).toEqual(ref.alpha)
      expect(c.model.b).toBeCloseTo(ref.b, 12)
    }
    const changedVal = { X: data.val.X, y: data.val.y.map(v => 1 - v) }
    const changedTest = { X: data.test.X, y: data.test.y.map(v => 1 - v) }
    const altVal = selectKernel(data.train, changedVal, 1, 1)
    expect(altVal.candidates.map(c => c.model.alpha)).toEqual(base.candidates.map(c => c.model.alpha))
    const altTest = svmEvaluation({ ...data, test: changedTest }, 1, 1)
    expect(altTest.candidates.map(c => c.model.alpha)).toEqual(base.candidates.map(c => c.model.alpha))
  })

  it('selects the highest validation accuracy with a deterministic tie-break', () => {
    const data = svmData('circles', 0.2, 5)
    const ev = svmEvaluation(data, 1, 1)
    const best = Math.max(...ev.candidates.map(c => c.val.acc))
    expect(ev.selected.val.acc).toBe(best)
    expect(KERNEL_ORDER).toEqual(['linear', 'poly', 'rbf'])

    const train = { X: [[-2, -2], [-1, -1], [1, 1], [2, 2]], y: [0, 0, 1, 1] }
    const val = { X: [[-1.5, -1.5], [1.5, 1.5]], y: [0, 1] }
    const tie = selectKernel(train, val, 1, 1)
    expect(tie.candidates.map(c => c.val.acc)).toEqual([1, 1, 1])
    expect(tie.selected.k).toBe('linear')
    const reverse = selectKernel(train, val, 1, 1, ['rbf', 'poly', 'linear'])
    expect(reverse.selected.k).toBe('rbf')
  })

  it('cannot let test labels influence kernel selection or validation ranking', () => {
    const data = svmData('circles', 0.2, 5)
    const base = svmEvaluation(data, 1, 1)
    const flipped = { ...data, test: { X: data.test.X, y: data.test.y.map(v => 1 - v) } }
    const alt = svmEvaluation(flipped, 1, 1)
    expect(alt.selected.k).toBe(base.selected.k)
    expect(alt.candidates.map(c => ({ k: c.k, val: c.val }))).toEqual(base.candidates.map(c => ({ k: c.k, val: c.val })))
    expect(alt.selected.val).toEqual(base.selected.val)
    expect(alt.test).not.toEqual(base.test)
    expect(alt.test.acc).toBeCloseTo(1 - base.test.acc, 12)
  })

  it('reports final test metrics for the validation-selected kernel', () => {
    const data = svmData('circles', 0.2, 5)
    const ev = svmEvaluation(data, 1, 1)
    expect(ev.test).toEqual(scores(ev.selected.model.f, data.test))
    const best = ev.candidates.reduce((a, b) => (b.val.acc > a.val.acc ? b : a))
    expect(ev.selected.k).toBe(best.k)
  })
})

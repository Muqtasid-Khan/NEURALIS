import { describe, expect, it } from 'vitest'
import { confusion } from './apps2'
import { THRESHOLD_GRID, evaluateValidationThreshold, selectThreshold, split3, thresholdMetrics } from './evaluation'
import { LABS_SPEC } from './explore'

describe('three-way split', () => {
  const d = { X: Array.from({ length: 10 }, (_, i) => [i, i * 2]), y: Array.from({ length: 10 }, (_, i) => i % 2) }

  it('returns deterministic, disjoint, non-empty train/validation/test sets that preserve rows', () => {
    const a = split3(d, 0.2, 0.2, 42), b = split3(d, 0.2, 0.2, 42)
    expect(a).toEqual(b)
    expect(a.train.X).toHaveLength(6)
    expect(a.val.X).toHaveLength(2)
    expect(a.test.X).toHaveLength(2)
    const rows = [...a.train.X, ...a.val.X, ...a.test.X]
    expect(rows.map(r => r[0]).sort((x, y) => x - y)).toEqual(d.X.map(r => r[0]))
    for (const part of [a.train, a.val, a.test]) {
      part.X.forEach((row, i) => expect(part.y[i]).toBe(row[0] % 2))
    }
  })

  it('rejects malformed data and fractions that leave a part empty', () => {
    expect(() => split3({ X: [], y: [] }, 0.2, 0.2, 1)).toThrow(RangeError)
    expect(() => split3({ X: [[1], [2]], y: [0] }, 0.2, 0.2, 1)).toThrow(RangeError)
    expect(() => split3(d, -0.1, 0.2, 1)).toThrow(RangeError)
    expect(() => split3(d, 0.2, -0.1, 1)).toThrow(RangeError)
    expect(() => split3(d, 0.5, 0.5, 1)).toThrow(RangeError)
    expect(() => split3({ X: [[1], [2]], y: [0, 1] }, 0.2, 0.2, 1)).toThrow(RangeError)
  })
})

describe('threshold metrics and validation-only selection', () => {
  it('uses the shared confusion helper for every metric', () => {
    const scores = [0.9, 0.8, 0.2, 0.1], y = [1, 0, 1, 0]
    expect(thresholdMetrics(scores, y, 0.5)).toEqual(confusion(scores, y, 0.5))
    expect(thresholdMetrics(scores, y, 0.85)).toEqual({ tp: 1, fp: 0, fn: 1, tn: 2, accuracy: 0.75, precision: 1, recall: 0.5, f1: 2 / 3 })
    expect(() => thresholdMetrics([], [], 0.5)).toThrow(RangeError)
    expect(() => thresholdMetrics([0.5], [0, 1], 0.5)).toThrow(RangeError)
    expect(() => thresholdMetrics([NaN], [1], 0.5)).toThrow(RangeError)
    expect(() => thresholdMetrics([0.5], [2], 0.5)).toThrow(RangeError)
  })

  it('selects the validation-accuracy maximiser and breaks ties towards 0.5', () => {
    expect(THRESHOLD_GRID).toHaveLength(19)
    expect(THRESHOLD_GRID[0]).toBe(0.05)
    expect(THRESHOLD_GRID[18]).toBe(0.95)
    expect(selectThreshold([0.9, 0.8, 0.4, 0.3], [1, 0, 0, 0])).toBe(0.85)
    expect(selectThreshold([0.9, 0.8, 0.7, 0.3, 0.2, 0.1], [1, 1, 1, 0, 0, 0])).toBe(0.5)
    expect(() => selectThreshold([], [], [0.5])).toThrow(RangeError)
    expect(() => selectThreshold([0.5], [1], [])).toThrow(RangeError)
  })

  it('evaluates test only at the validation-selected threshold, regardless of the slider', () => {
    const valScores = [0.9, 0.8, 0.7, 0.3, 0.2, 0.1], valY = [1, 1, 1, 0, 0, 0]
    const testScores = [0.9, 0.3, 0.6, 0.1], testY = [1, 0, 1, 0]
    const low = evaluateValidationThreshold(valScores, valY, testScores, testY, 0.05)
    const mid = evaluateValidationThreshold(valScores, valY, testScores, testY, 0.5)
    const high = evaluateValidationThreshold(valScores, valY, testScores, testY, 0.95)
    expect(low.selected).toBe(0.5)
    expect(mid.selected).toBe(0.5)
    expect(high.selected).toBe(0.5)
    expect(low.test).toEqual(mid.test)
    expect(high.test).toEqual(mid.test)
    expect(mid.test).toEqual(thresholdMetrics(testScores, testY, 0.5))
    expect(low.test.accuracy).toBe(1)
    expect(low.validation).not.toEqual(mid.validation)
    expect(high.validation).not.toEqual(mid.validation)
  })

  it('cannot let test labels or test scores influence threshold selection', () => {
    const valScores = [0.9, 0.8, 0.7, 0.3, 0.2, 0.1], valY = [1, 1, 1, 0, 0, 0]
    const base = evaluateValidationThreshold(valScores, valY, [0.9, 0.3, 0.6, 0.1], [1, 0, 1, 0], 0.5)
    const flipped = evaluateValidationThreshold(valScores, valY, [0.9, 0.3, 0.6, 0.1], [0, 1, 0, 1], 0.5)
    const extreme = evaluateValidationThreshold(valScores, valY, [0.99, 0.01, 0.99, 0.01], [0, 1, 0, 1], 0.5)
    expect(base.selected).toBe(0.5)
    expect(flipped.selected).toBe(base.selected)
    expect(extreme.selected).toBe(base.selected)
    expect(flipped.test).not.toEqual(base.test)
    expect(extreme.test).not.toEqual(base.test)
  })
})

describe('classification-sim uses the validation protocol', () => {
  const run = (t: number) => LABS_SPEC['classification-sim'].run([2, t, 1])
  const map = (t: number) => Object.fromEntries(run(t).stats)

  it('keeps test metrics and selected threshold fixed while the slider moves', () => {
    const a = map(0.05), b = map(0.95)
    for (const key of ['selected threshold', 'test TP / FP', 'test FN / TN', 'test accuracy (selected t)', 'test precision (selected t)', 'test recall (selected t)']) {
      expect(a[key]).toBe(b[key])
    }
    expect(a['validation accuracy (slider t)']).not.toBe(b['validation accuracy (slider t)'])
    expect(run(0.05).cells).not.toEqual(run(0.95).cells)
    expect(run(0.05).dots).toEqual(run(0.95).dots)
  })
})

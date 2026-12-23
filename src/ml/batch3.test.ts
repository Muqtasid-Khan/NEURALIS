import { describe, expect, it } from 'vitest'
import { rng } from './core'
import { kernel, svmFit, scores, svmData } from './svm'
import { treeFit, treePredict, leaves, forestFit, forestVote, Tree } from './more'
const s = { X: [[1, 1], [2, 2], [-1, -1]], y: [1, 1, 0] }
describe('SVM', () => {
  it('solves the worked example', () => { const m = svmFit(s, 10, 'linear', 1); expect(m.converged).toBe(true); expect(m.sv).toEqual([0, 2]); expect(m.alpha[0]).toBeCloseTo(0.25, 6); expect(m.b).toBeCloseTo(0, 6); expect(m.f([0.5, 1])).toBeCloseTo(0.75, 6); expect(m.width).toBeCloseTo(2.828427, 5); expect(scores(m.f, s)).toEqual({ tp: 2, fp: 0, fn: 0, tn: 1, acc: 1, precision: 1, recall: 1 }) })
  it('computes each kernel', () => { expect([kernel('linear', 1)([1, 2], [3, 4]), kernel('poly', 0.5)([1, 2], [3, 4])]).toEqual([11, 42.25]); expect(kernel('rbf', 0.5)([0, 0], [1, 1])).toBeCloseTo(Math.exp(-1), 12) })
  it('is reproducible and finite with every kernel', () => { expect(svmData('circles', 0.2, 3)).toEqual(svmData('circles', 0.2, 3)); const d = svmData('circles', 0.2, 3).train; for (const k of ['linear', 'poly', 'rbf'] as const) { const m = svmFit(d, 1, k, 1); expect(Number.isFinite(m.b)).toBe(true); expect(m.alpha).toEqual(svmFit(d, 1, k, 1).alpha) } })
  it('rejects invalid input', () => { for (const bad of [{ X: [], y: [] }, { X: [[1], [2]], y: [1, 1] }, { X: [[1], [2]], y: [0, 2] }, { X: [[NaN], [2]], y: [0, 1] }]) expect(() => svmFit(bad, 1, 'linear', 1)).toThrow(RangeError); expect(() => svmFit(s, 0, 'linear', 1)).toThrow(RangeError); expect(() => svmFit(s, 1, 'rbf', 0)).toThrow(RangeError) })
})
const X = [1, 2, 3, 4, 5, 6, 7, 8].map(v => [v]), y = [0, 0, 0, 1, 0, 1, 1, 1]
describe('decision tree', () => {
  it('picks the Gini split and respects depth', () => { const t = treeFit(X, y, 1) as Extract<Tree, { f: number }>; expect(t.t).toBe(3.5); expect(leaves(t)).toBe(2); expect(leaves(treeFit(X, y, 0))).toBe(1) })
  it('fits the training data deterministically', () => { const t = treeFit(X, y, 8); expect(X.map(x => treePredict(t, x))).toEqual(y); expect(treeFit(X, y, 8)).toEqual(t) })
  it('handles pure and constant data', () => { expect(leaves(treeFit(X, X.map(() => 1), 5))).toBe(1); expect(leaves(treeFit([[1], [1]], [0, 1], 5))).toBe(1) })
  it('rejects invalid input', () => { expect(() => treeFit([], [], 1)).toThrow(RangeError); expect(() => treeFit(X, y, -1)).toThrow(RangeError); expect(() => treeFit(X, y, 1.5)).toThrow(RangeError) })
})
describe('random forest', () => {
  const d = { X, y }
  it('is seeded and returns binary votes', () => { const f = forestFit(d, 7, 3, 5); expect(f).toEqual(forestFit(d, 7, 3, 5)); expect(f).toHaveLength(7); for (const t of f) expect([0, 1]).toContain(treePredict(t, [4])) })
  it('draws bootstrap rows with replacement', () => { const r = rng(9), want = [0, 1, 2].map(() => { const ids = X.map(() => Math.floor(r() * 8)); return treeFit(ids.map(i => X[i]), ids.map(i => y[i]), 0) }); expect(forestFit(d, 3, 0, 9)).toEqual(want) })
  it('reports a tie as one half', () => expect(forestVote([{ leaf: 1, n: 1 }, { leaf: 0, n: 1 }], [0])).toBe(0.5))
  it('rejects invalid input', () => { expect(() => forestFit(d, 0, 1, 1)).toThrow(RangeError); expect(() => forestFit(d, 2, -1, 1)).toThrow(RangeError); expect(() => forestFit({ X: [], y: [] }, 1, 1, 1)).toThrow(RangeError); expect(() => forestFit({ X: [[1]], y: [2] }, 1, 1, 1)).toThrow(RangeError) })
})

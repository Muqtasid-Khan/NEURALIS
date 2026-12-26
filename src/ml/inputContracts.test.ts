import { describe, expect, it } from 'vitest'
import { knnPredict, type Data } from './core'
import { cloud, dot, eigenSym3, pca3, reconstruct } from './pca3'

const asMatrix = (v: unknown) => v as number[][]
const asData = (v: unknown) => v as Data
const asQuery = (v: unknown) => v as number[]

describe('pca3 input contract', () => {
  it('rejects a single observation', () => {
    expect(() => pca3([[1, 2, 3]])).toThrow(RangeError)
  })

  it('rejects empty observations', () => {
    expect(() => pca3([])).toThrow(RangeError)
  })

  it('rejects malformed and non-array rows', () => {
    expect(() => pca3(asMatrix('not an array'))).toThrow(RangeError)
    expect(() => pca3(asMatrix([null, null]))).toThrow(RangeError)
    expect(() => pca3(asMatrix([[0, 0, 0], 'abc']))).toThrow(RangeError)
    expect(() => pca3(asMatrix([[0, 0, 0], { 0: 1, 1: 2, 2: 3 }]))).toThrow(RangeError)
  })

  it('rejects rows with the wrong number of coordinates', () => {
    expect(() => pca3([[0, 0], [1, 1]])).toThrow(RangeError)
    expect(() => pca3([[0, 0, 0, 9], [1, 1, 1, 9]])).toThrow(RangeError)
    expect(() => pca3([[0, 0, 0], [1, 1]])).toThrow(RangeError)
    expect(() => pca3([[0, 0, 0], []])).toThrow(RangeError)
  })

  it('rejects sparse arrays and sparse rows', () => {
    expect(() => pca3(Array(2) as unknown as number[][])).toThrow(RangeError)
    expect(() => pca3([Array(3) as number[], [1, 2, 3]])).toThrow(RangeError)
    expect(() => pca3([[0, 0, 0], Array(3) as number[]])).toThrow(RangeError)
  })

  it('rejects NaN and infinite coordinates', () => {
    expect(() => pca3([[0, 0, 0], [NaN, 1, 2]])).toThrow(RangeError)
    expect(() => pca3([[0, 0, 0], [Infinity, 1, 2]])).toThrow(RangeError)
    expect(() => pca3([[0, 0, 0], [1, -Infinity, 2]])).toThrow(RangeError)
  })

  it('accepts the two-observation boundary with the existing n - 1 covariance convention', () => {
    const p = pca3([[0, 0, 0], [2, 0, 0]])
    expect(p.mean).toEqual([1, 0, 0])
    expect(p.cov).toEqual([[2, 0, 0], [0, 0, 0], [0, 0, 0]])
    expect(p.values).toEqual([2, 0, 0])
    expect(p.ratio).toEqual([1, 0, 0])
    expect(p.cumulative).toEqual([1, 1, 1])
  })

  it('keeps valid 3D PCA calculations unchanged', () => {
    const X = cloud(120, 0.7, 0.4), p = pca3(X)
    for (let j = 0; j < 3; j++) expect(p.centred.reduce((s, r) => s + r[j], 0)).toBeCloseTo(0, 8)
    p.vectors.forEach((v, i) => {
      p.vectors.forEach((u, j) => expect(dot(u, v)).toBeCloseTo(+(i === j), 9))
      p.cov.forEach((row, d) => expect(dot(row, v)).toBeCloseTo(p.values[i] * v[d], 8))
    })
    expect(p.cumulative[2]).toBeCloseTo(1, 10)
    expect(reconstruct(p, 2).mse).toBeCloseTo((p.values[2]) * 119 / 120, 8)
  })

  it('keeps existing eigenpair and orthogonality behaviour', () => {
    const e = eigenSym3([[2, 1, 0], [1, 2, 0], [0, 0, 5]])
    expect(e.map(x => x.value)).toEqual([expect.closeTo(5, 10), expect.closeTo(3, 10), expect.closeTo(1, 10)])
    e.forEach(({ vector }, i) => e.forEach(({ vector: other }, j) => expect(dot(vector, other)).toBeCloseTo(+(i === j), 10)))
  })
})

describe('reconstruct component-count contract', () => {
  const X = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0]]
  const p = pca3(X)

  it('accepts k = 0 as mean-only reconstruction and k = 3 as exact reconstruction', () => {
    expect(reconstruct(p, 0).mse).toBeCloseTo(0.5, 12)
    expect(reconstruct(p, 0).mse).toBeCloseTo(p.values.reduce((s, v) => s + v, 0) * 3 / 4, 12)
    expect(reconstruct(p, 3).mse).toBeCloseTo(0, 12)
    expect(reconstruct(p, 3).hat).toEqual(X)
  })

  it('rejects negative, fractional, out-of-range and non-finite component counts', () => {
    for (const k of [-1, 4, 1.5, 0.5, NaN, Infinity, -Infinity]) {
      expect(() => reconstruct(p, k)).toThrow(RangeError)
    }
  })
})

describe('knnPredict input contract', () => {
  const valid = { X: [[0, 0], [0, 1], [5, 5], [5, 6]], y: [0, 0, 1, 1] }

  it('rejects NaN training features', () => {
    const d = { X: [[NaN, 1], [2, 2], [3, 3]], y: [0, 1, 1] }
    expect(() => knnPredict(d, [1, 1], 1)).toThrow(RangeError)
    expect(() => knnPredict(d, [1, 1], 2)).toThrow(RangeError)
  })

  it('rejects infinite training features', () => {
    const d = { X: [[Infinity, 1], [2, 2]], y: [0, 1] }
    expect(() => knnPredict(d, [1, 1], 1)).toThrow(RangeError)
    expect(() => knnPredict(d, [1, 1], 2)).toThrow(RangeError)
    expect(() => knnPredict({ X: [[-Infinity, 1], [2, 2]], y: [0, 1] }, [1, 1], 1)).toThrow(RangeError)
  })

  it('rejects NaN and infinite query features', () => {
    expect(() => knnPredict(valid, [NaN, 1], 1)).toThrow(RangeError)
    expect(() => knnPredict(valid, [Infinity, 1], 1)).toThrow(RangeError)
    expect(() => knnPredict(valid, [1, -Infinity], 1)).toThrow(RangeError)
  })

  it('rejects invalid training and query dimensions', () => {
    expect(() => knnPredict({ X: [[0, 0], [1]], y: [0, 1] }, [0, 0], 1)).toThrow(RangeError)
    expect(() => knnPredict(valid, [0, 0, 0], 1)).toThrow(RangeError)
    expect(() => knnPredict({ X: [[]], y: [0] }, [], 1)).toThrow(RangeError)
    expect(() => knnPredict({ X: [[0], [1]], y: [0] }, [0], 1)).toThrow(RangeError)
  })

  it('rejects malformed train containers with RangeError', () => {
    expect(() => knnPredict(asData(null), [1], 1)).toThrow(RangeError)
    expect(() => knnPredict(asData(undefined), [1], 1)).toThrow(RangeError)
    expect(() => knnPredict(asData({}), [1], 1)).toThrow(RangeError)
    expect(() => knnPredict(asData('not a train set'), [1], 1)).toThrow(RangeError)
    expect(() => knnPredict(asData({ X: null, y: [] }), [1], 1)).toThrow(RangeError)
    expect(() => knnPredict(asData({ X: 'bad', y: [0] }), [0], 1)).toThrow(RangeError)
    expect(() => knnPredict(asData({ y: [0] }), [0], 1)).toThrow(RangeError)
    expect(() => knnPredict(asData({ X: [[0]], y: null }), [0], 1)).toThrow(RangeError)
    expect(() => knnPredict(asData({ X: [[0]], y: 1 }), [0], 1)).toThrow(RangeError)
    expect(() => knnPredict(asData({ X: [[0]] }), [0], 1)).toThrow(RangeError)
  })

  it('rejects malformed query containers with RangeError', () => {
    expect(() => knnPredict(valid, asQuery(null), 1)).toThrow(RangeError)
    expect(() => knnPredict(valid, asQuery(undefined), 1)).toThrow(RangeError)
    expect(() => knnPredict(valid, asQuery('ab'), 1)).toThrow(RangeError)
    expect(() => knnPredict(valid, asQuery({ length: 2 }), 1)).toThrow(RangeError)
  })

  it('rejects non-array training rows', () => {
    expect(() => knnPredict(asData({ X: [null, [1, 1]], y: [0, 1] }), [1, 1], 1)).toThrow(RangeError)
    expect(() => knnPredict(asData({ X: ['ab'], y: [0] }), [0, 0], 1)).toThrow(RangeError)
    expect(() => knnPredict(asData({ X: [1], y: [0] }), [0], 1)).toThrow(RangeError)
    expect(() => knnPredict(asData({ X: [{}], y: [0] }), [0], 1)).toThrow(RangeError)
  })

  it('rejects sparse arrays in training data and queries', () => {
    expect(() => knnPredict(asData({ X: [Array(2), [1, 1]], y: [0, 1] }), [0, 0], 1)).toThrow(RangeError)
    expect(() => knnPredict(asData({ X: Array(2), y: [0, 1] }), [0, 0], 1)).toThrow(RangeError)
    expect(() => knnPredict(asData({ X: [[0, 0], [1, 1]], y: Array(2) }), [0, 0], 1)).toThrow(RangeError)
    expect(() => knnPredict(valid, Array(2) as number[], 1)).toThrow(RangeError)
  })

  it('rejects empty training data', () => {
    expect(() => knnPredict({ X: [], y: [] }, [1], 1)).toThrow(RangeError)
  })

  it('rejects invalid k values', () => {
    for (const k of [0, -1, 1.5, 5, NaN, Infinity, -Infinity]) {
      expect(() => knnPredict(valid, [0.2, 0.3], k)).toThrow(RangeError)
    }
  })

  it('rejects non-finite numeric labels', () => {
    expect(() => knnPredict({ X: [[0], [1]], y: [NaN, 1] }, [0], 2)).toThrow(RangeError)
    expect(() => knnPredict({ X: [[0], [1]], y: [0, Infinity] }, [0], 1)).toThrow(RangeError)
  })

  it('preserves stable tie-breaking', () => {
    const d = { X: [[1], [-1]], y: [1, 0] }
    expect(knnPredict(d, [0], 2)).toBe(1)
    expect(knnPredict(d, [0.2], 2)).toBe(1)
    expect(knnPredict(d, [-0.2], 2)).toBe(0)
    expect(knnPredict({ X: [[0], [0]], y: [5, 9] }, [0], 2)).toBe(5)
    expect(knnPredict({ X: [[0], [0], [0]], y: [2, 1, 0] }, [0], 3)).toBe(2)
  })

  it('preserves valid ordinary predictions and legitimate numeric labels', () => {
    expect(knnPredict(valid, [0.2, 0.3], 3)).toBe(0)
    expect(knnPredict(valid, [4.8, 5.1], 3)).toBe(1)
    valid.X.forEach((p, i) => expect(knnPredict(valid, p, 1)).toBe(valid.y[i]))
    const arbitrary = { X: [[-2, -3], [-1, -1], [4, 4], [5, 5]], y: [-1, -1, 7, 7] }
    expect(knnPredict(arbitrary, [-2.1, -2.9], 3)).toBe(-1)
    expect(knnPredict(arbitrary, [4.1, 4.2], 3)).toBe(7)
  })
})

import { describe, expect, it } from 'vitest'
import { splitImpurity, treeGini } from './decisionTreeStory'

describe('decision-tree impurity mathematics', () => {
  it('returns zero for a pure node and one half for a balanced binary node', () => {
    expect(treeGini([1,1,1])).toBe(0)
    expect(treeGini([0,0,1,1])).toBeCloseTo(.5,12)
  })
  it('computes weighted child impurity and information gain', () => {
    const result = splitImpurity([0,0,1,1], [0,1])
    expect(result.parent).toBeCloseTo(.5,12)
    expect(result.weightedChild).toBe(0)
    expect(result.gain).toBeCloseTo(.5,12)
  })
  it('rejects empty-child, duplicate and out-of-range splits', () => {
    expect(() => splitImpurity([0,1], [])).toThrow(RangeError)
    expect(() => splitImpurity([0,1], [0,0])).toThrow(RangeError)
    expect(() => splitImpurity([0,1], [2])).toThrow(RangeError)
  })
})

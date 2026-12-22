import { describe, it, expect } from 'vitest'
import { moons, blobs } from './core'
import { forestFit, forestVote } from './more'

describe('random forest', () => {
  const d = moons(120, 0.25, 3)
  it('is reproducible and builds the requested number of trees', () => {
    expect(forestFit(d, 9, 4, 1)).toEqual(forestFit(d, 9, 4, 1))
    expect(forestFit(d, 9, 4, 1)).toHaveLength(9)
  })
  it('separates well-separated blobs', () => {
    const b = blobs(80, [[0, 0], [8, 8]], 0.5, 2), f = forestFit(b, 15, 3, 1)
    expect(forestVote(f, [0, 0])).toBeLessThan(0.5)
    expect(forestVote(f, [8, 8])).toBeGreaterThan(0.5)
  })
})

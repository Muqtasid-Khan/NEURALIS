import { describe, it, expect } from 'vitest'
import { segment } from './apps'
import { segmentFrames } from './segmentFrames'
describe('segmentFrames', () => {
  for (const [k, spread, seed] of [[2, 1, 1], [3, 1, 2], [5, 2, 9]]) it(`k=${k}: inertia never rises and ends on segment()`, () => {
    const { frames } = segmentFrames(k, spread, seed), j = frames.slice(1).map(f => f.inertia!)
    j.slice(1).forEach((v, i) => expect(v).toBeLessThanOrEqual(j[i] + 1e-9))
    const end = frames[frames.length - 1], ref = segment(k, spread, seed)
    expect(end.labels).toEqual(ref.labels)
    expect(end.inertia!).toBeCloseTo(ref.inertia, 6)
    expect(end.changed).toBe(0)
  })
})

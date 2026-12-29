import { describe, expect, it } from 'vitest'
import { ORDER, lowerTier, pickTier } from './tierPolicy'
const base = { query: null, saved: null, renderer: 'NVIDIA GeForce RTX 3060', cores: 12, memoryGb: 16, coarsePointer: false }
describe('graphics tier policy', () => {
  it('starts strong GPUs on high', () => expect(pickTier(base)).toBe('high'))
  it('starts integrated GPUs on balanced and touch-first or constrained devices on light', () => {
    expect(pickTier({ ...base, renderer: 'ANGLE (Intel, Intel(R) UHD Graphics 620)' })).toBe('balanced')
    expect(pickTier({ ...base, renderer: 'Mali-G78' })).toBe('balanced')
    expect(pickTier({ ...base, coarsePointer: true })).toBe('light')
    expect(pickTier({ ...base, cores: 4 })).toBe('light')
    expect(pickTier({ ...base, memoryGb: 4 })).toBe('light')
  })
  it('starts software renderers on light', () => expect(pickTier({ ...base, renderer: 'ANGLE (Google, SwiftShader)' })).toBe('light'))
  it('treats discrete Intel Arc as capable', () => expect(pickTier({ ...base, renderer: 'ANGLE (Intel, Intel(R) Arc(TM) A770)' })).toBe('high'))
  it('lets an explicit URL or saved choice win, in that order', () => {
    expect(pickTier({ ...base, query: 'light', saved: 'high' })).toBe('light')
    expect(pickTier({ ...base, renderer: 'SwiftShader', saved: 'high' })).toBe('high')
    expect(pickTier({ ...base, query: 'bogus', saved: 'nope' })).toBe('high')
  })
  it('steps down one tier at a time and stops at light', () => {
    expect(lowerTier('high')).toBe('balanced'); expect(lowerTier('balanced')).toBe('light'); expect(lowerTier('light')).toBe('light')
    expect(ORDER).toEqual(['high', 'balanced', 'light'])
  })
})

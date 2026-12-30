import { describe, expect, it } from 'vitest'
import { dprRange } from './resolution'
import { pickTier } from './tierPolicy'
const phone = { deviceDpr: 3, touch: true, width: 390, height: 844 }
describe('render resolution', () => {
  it('leaves desktop unchanged', () => expect(dprRange('high', 1.25, { deviceDpr: 2, touch: false, width: 1440, height: 900 }).ceiling).toBe(1.25))
  it('gives capable phones 2x with a sharp floor', () => expect(dprRange('balanced', 1, phone)).toEqual({ ceiling: 2, floor: 1.25 }))
  it('caps weak phones lower', () => expect(dprRange('light', 0.85, phone).ceiling).toBe(1.5))
  it('respects the pixel budget on tablets', () => expect(dprRange('balanced', 1, { deviceDpr: 2, touch: true, width: 1024, height: 1366 }).ceiling).toBeGreaterThan(1.6))
  it('never exceeds the device', () => expect(dprRange('balanced', 1, { ...phone, deviceDpr: 1.5 }).ceiling).toBe(1.5))
})
describe('phone tiers', () => {
  const base = { query: null, saved: null, renderer: 'Mali-G78', cores: 8, memoryGb: 8, coarsePointer: true }
  it('does not treat every phone as weak', () => expect(pickTier(base)).toBe('balanced'))
  it('starts constrained phones on light', () => { expect(pickTier({ ...base, memoryGb: 2 })).toBe('light'); expect(pickTier({ ...base, cores: 4 })).toBe('light') })
  it('ignores the low core count Apple devices report', () => expect(pickTier({ ...base, renderer: 'Apple GPU', cores: 4 })).toBe('balanced'))
})

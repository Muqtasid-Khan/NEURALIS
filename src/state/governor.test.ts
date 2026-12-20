import { describe, expect, it } from 'vitest'
import { DPR_FLOOR, clampDpr } from './governor'
describe('pixel-ratio governor', () => {
  it('stays inside [floor, ceiling]', () => { expect(clampDpr(5, 1.25)).toBe(1.25); expect(clampDpr(0.1, 1.25)).toBe(DPR_FLOOR); expect(clampDpr(1, 1.25)).toBe(1) })
  it('a ceiling below the floor wins (light tier on very small ceilings)', () => expect(clampDpr(1, 0.5)).toBe(0.5))
  it('produces stable, rounded values so equal inputs never look like a change', () => expect(clampDpr(0.8500000001, 1.25)).toBe(0.85))
})

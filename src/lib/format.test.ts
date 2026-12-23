import { describe, expect, it } from 'vitest'
import { formatNumber as f, formatPercent } from './format'
describe('formatNumber', () => {
  it('keeps decimals and signs together', () => { expect(f(3.27)).toBe('3.27'); expect(f(-0.045)).toBe('-0.045'); expect(f(0.00082)).toBe('0.00082') })
  it('groups large numbers', () => { expect(f(12450.75)).toBe('12,450.75'); expect(f(1234567)).toBe('1,234,567') })
  it('never shows a tiny value as zero', () => expect(f(0.0000001234)).toBe('1.234\u00a0×\u00a010⁻⁷'))
  it('handles zero and non-finite input', () => { expect(f(-0)).toBe('0'); expect(f(NaN)).toBe('—') })
  it('formats percentages and removes float noise', () => { expect(formatPercent(0.99875)).toBe('99.875%'); expect(f(0.1 + 0.2)).toBe('0.3') })
})

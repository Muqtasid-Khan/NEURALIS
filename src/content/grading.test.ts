import { describe, it, expect } from 'vitest'
import { parseNumeric, isRight, saveResult, loadResults, clearResults } from './progress'
import { questionsOf } from './questions'
import { GUIDES } from './registry'

describe('parseNumeric', () => {
  it('accepts decimals, signs, scientific notation and Unicode minus', () => {
    expect(parseNumeric('42')).toBe(42)
    expect(parseNumeric(' 3.14 ')).toBe(3.14)
    expect(parseNumeric('-2.5')).toBe(-2.5)
    expect(parseNumeric('+7')).toBe(7)
    expect(parseNumeric('.5')).toBe(0.5)
    expect(parseNumeric('5.')).toBe(5)
    expect(parseNumeric('1e3')).toBe(1000)
    expect(parseNumeric('1E-3')).toBe(0.001)
    expect(parseNumeric('2.5e+2')).toBe(250)
    expect(parseNumeric('\u22124.2')).toBe(-4.2)
    expect(parseNumeric('1\u00a0000')).toBe(1000)
  })
  it('rejects empty, malformed, non-finite and non-decimal inputs', () => {
    for (const s of ['', '   ', 'abc', 'NaN', 'Infinity', '-Infinity', '0x10', '1/2', '1,000', '1.2.3', '--3', '1e', '2 3', '1e999', '1_000', '.']) {
      expect(parseNumeric(s), JSON.stringify(s)).toBeNull()
    }
  })
})

describe('isRight', () => {
  it('grades exact, rounded and scientific answers', () => {
    expect(isRight('0.75', 0.75)).toBe(true)
    expect(isRight(' 0.750 ', 0.75)).toBe(true)
    expect(isRight('7.5e-1', 0.75)).toBe(true)
    expect(isRight('3/4', 0.75)).toBe(false)
    expect(isRight('', 0.75)).toBe(false)
  })
  it('applies absolute tolerance including at the boundary', () => {
    expect(isRight('0.7509', 0.75, 0.001)).toBe(true)
    expect(isRight('0.751', 0.75, 0.001)).toBe(true)
    expect(isRight('0.7510001', 0.75, 0.001)).toBe(false)
    expect(isRight('-3.001', -3, 0.001)).toBe(true)
    expect(isRight('-3.0011', -3, 0.001)).toBe(false)
  })
  it('uses relative tolerance for large magnitudes', () => {
    expect(isRight('1000000.5', 1e6, 0, 1e-6)).toBe(true)
    expect(isRight('1000002', 1e6, 0, 1e-6)).toBe(false)
    expect(isRight('1e6', 1e6, 0, -1)).toBe(true)
    expect(isRight('1000000.1', 1e6, 0, -1)).toBe(false)
  })
  it('treats negative tolerances as zero rather than widening the band', () => {
    expect(isRight('0.751', 0.75, -1)).toBe(false)
    expect(isRight('0.75', 0.75, -1)).toBe(true)
  })
  it('rejects non-finite targets or tolerances and invalid input', () => {
    expect(isRight('1', Number.NaN)).toBe(false)
    expect(isRight('1', Number.POSITIVE_INFINITY)).toBe(false)
    expect(isRight('1', 1, Number.NaN)).toBe(false)
    expect(isRight('1', 1, 0.1, Number.POSITIVE_INFINITY)).toBe(false)
    expect(isRight('NaN', 1)).toBe(false)
    expect(isRight('0x10', 16, 0.001)).toBe(false)
    expect(isRight('Infinity', 1, 1e9)).toBe(false)
  })
})

describe('result storage', () => {
  const memory = () => {
    const m = new Map<string, string>()
    return { m, s: { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v) }, removeItem: (k: string) => { m.delete(k) } } }
  }
  it('merges new results without dropping earlier planets', () => {
    const { s } = memory()
    saveResult('probability', { score: 4, total: 5, percent: 80, level: 'all' }, s)
    saveResult('calculus', { score: 2, total: 3, percent: 66.67, level: 'all' }, s)
    expect(Object.keys(loadResults(s)).sort()).toEqual(['calculus', 'probability'])
    expect(loadResults(s).probability.percent).toBe(80)
  })
  it('returns an empty record for missing or corrupt storage', () => {
    expect(loadResults(memory().s)).toEqual({})
    const bad = { getItem: () => '{not json', setItem: () => {}, removeItem: () => {} }
    expect(loadResults(bad)).toEqual({})
  })
  it('does not throw when storage is unavailable', () => {
    const broken = { getItem: () => { throw new Error('denied') }, setItem: () => { throw new Error('denied') }, removeItem: () => { throw new Error('denied') } }
    expect(() => saveResult('x', { score: 1, total: 2 }, broken)).not.toThrow()
    expect(() => clearResults(broken)).not.toThrow()
    expect(loadResults(broken)).toEqual({})
  })
})

describe('question bank stability and numeric metadata', () => {
  it('produces identical option order and correct index on repeated extraction', async () => {
    const guide = (await GUIDES.probability.en()).default
    const a = questionsOf(guide), b = questionsOf(guide)
    expect(a).toEqual(b)
    for (const q of a) if (q.type === 'choice') expect(q.options[q.correct]).toBe(q.answer)
  })
  it('gives every numeric exercise finite value and tolerance metadata', async () => {
    for (const [id, g] of Object.entries(GUIDES)) {
      const qs = questionsOf((await g.en()).default)
      for (const q of qs) if (q.value !== undefined) {
        expect(Number.isFinite(q.value), `${id}/${q.id} value`).toBe(true)
        expect(Number.isFinite(q.tol ?? 0.001), `${id}/${q.id} tol`).toBe(true)
        expect(q.tol ?? 0.001).toBeGreaterThanOrEqual(0)
        expect(Number.isFinite(q.relTol ?? 1e-9), `${id}/${q.id} relTol`).toBe(true)
      }
    }
  }, 30000)
})

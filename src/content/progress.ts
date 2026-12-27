export interface Result { score: number; total: number; percent?: number; level?: string; updatedAt?: string }
type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>
const KEY = 'noesitara-assessment'
const local = (): Store | undefined => { try { return window.localStorage } catch { return undefined } }

/** Decimal or scientific-notation input only. Rejects hex, fractions, NaN, Infinity and empty strings. */
const DECIMAL = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/
export function parseNumeric(input: string): number | null {
  const s = input.trim().replace(/\u2212/g, '-').replace(/\u00a0/g, '')
  if (!s || !DECIMAL.test(s)) return null
  const n = Number(s)
  return Number.isFinite(n) ? n : null
}

/**
 * Grade a numeric answer. `tol` is an absolute tolerance; `relTol` adds a
 * relative tolerance for large-magnitude answers. A tiny epsilon protects
 * boundary cases from binary floating-point representation error.
 */
export function isRight(input: string, value: number, tol = 0.001, relTol = 1e-9): boolean {
  if (!Number.isFinite(value) || !Number.isFinite(tol) || !Number.isFinite(relTol)) return false
  const n = parseNumeric(input)
  if (n === null) return false
  const allowed = Math.max(0, tol) + Math.max(0, relTol) * Math.abs(value) + 1e-12
  return Math.abs(n - value) <= allowed
}

export function loadResults(s = local()): Record<string, Result> { try { return JSON.parse(s?.getItem(KEY) ?? '{}') ?? {} } catch { return {} } }
export function saveResult(id: string, r: Result, s = local()) { try { s?.setItem(KEY, JSON.stringify({ ...loadResults(s), [id]: r })) } catch { /* storage unavailable */ } }
export function clearResults(s = local()) { try { s?.removeItem(KEY) } catch { /* storage unavailable */ } }

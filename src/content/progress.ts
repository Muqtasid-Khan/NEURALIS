export interface Result { score: number; total: number }
type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>
const KEY = 'noesitara-assessment'
const local = (): Store | undefined => { try { return window.localStorage } catch { return undefined } }
export const isRight = (input: string, value: number, tol = 0.001) => input.trim() !== '' && Math.abs(Number(input) - value) <= tol + 1e-9
export function loadResults(s = local()): Record<string, Result> { try { return JSON.parse(s?.getItem(KEY) ?? '{}') ?? {} } catch { return {} } }
export function saveResult(id: string, r: Result, s = local()) { try { s?.setItem(KEY, JSON.stringify({ ...loadResults(s), [id]: r })) } catch { /* storage unavailable */ } }
export function clearResults(s = local()) { try { s?.removeItem(KEY) } catch { /* storage unavailable */ } }

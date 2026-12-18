import { useSyncExternalStore } from 'react'
// Motion preference: follows the OS setting until the visitor toggles it; the choice is remembered.
const KEY = 'neuralis-reduced-motion'
const os = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches
let stored: string | null = null
try { stored = localStorage.getItem(KEY) } catch { /* storage unavailable */ }
let reduced = stored === null ? os() : stored === '1'
const subs = new Set<() => void>()
export const setReducedMotion = (v: boolean) => { reduced = v; try { localStorage.setItem(KEY, v ? '1' : '0') } catch { /* ignore */ } subs.forEach(f => f()) }
export const useReducedMotion = () => useSyncExternalStore(f => { subs.add(f); return () => { subs.delete(f) } }, () => reduced)
export function hasWebGL() { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')) } catch { return false } }
/** Heuristic for modest hardware: fewer particles and a capped pixel ratio keep the scene smooth on student laptops. */
export function isLowPower() {
  const n = navigator as Navigator & { deviceMemory?: number }
  return (n.hardwareConcurrency ?? 8) <= 4 || (n.deviceMemory ?? 8) <= 4 || matchMedia('(pointer: coarse)').matches
}

import { useLayoutEffect, useSyncExternalStore } from 'react'
import { diag } from './diagnostics'
/**
 * The single source of truth for the canvas pixel ratio.
 * R3F re-applies the <Canvas dpr> prop on EVERY re-render and reallocates the drawing buffer whenever it differs from the live value.
 * So the governor (frame-time controller in three/stability.tsx) never calls setDpr itself: it writes here, the scene passes this number
 * to <Canvas dpr={...}>, and prop and renderer can never disagree (no per-hover reallocation, no ping-pong).
 */
export const DPR_FLOOR = 0.6
export const clampDpr = (v: number, ceiling: number) => Math.round(Math.max(Math.min(DPR_FLOOR, ceiling), Math.min(ceiling, v)) * 100) / 100
interface S { dpr: number; ceiling: number }
let st: S = { dpr: typeof window === 'undefined' ? 1 : window.devicePixelRatio || 1, ceiling: 2 }
const subs = new Set<() => void>()
const emit = () => subs.forEach(f => f())
export const getGoverned = () => st
export function setGovernedDpr(v: number, why: string) {
  const dpr = clampDpr(v, st.ceiling); if (dpr === st.dpr) return
  diag('dpr', { from: st.dpr, to: dpr, why }); st = { ...st, dpr }; emit()
}
export function setCeiling(c: number) { if (c === st.ceiling) return; diag('dpr-ceiling', { from: st.ceiling, to: c }); st = { ceiling: c, dpr: clampDpr(st.dpr, c) }; emit() }
const subscribe = (f: () => void) => { subs.add(f); return () => { subs.delete(f) } }
/** The value to hand to <Canvas dpr>. Already clamped to the tier's ceiling during render, so a tier change never yields one stale frame. */
export function useGovernedDpr(ceiling: number) {
  const s = useSyncExternalStore(subscribe, getGoverned)
  useLayoutEffect(() => { setCeiling(ceiling) }, [ceiling])
  return clampDpr(Math.min(s.dpr, ceiling), ceiling)
}

import { useLayoutEffect, useSyncExternalStore } from 'react'
import { diag } from './diagnostics'
/**
 * The single source of truth for the canvas pixel ratio.
 * R3F re-applies the <Canvas dpr> prop on EVERY re-render and reallocates the drawing buffer whenever it differs from the live value.
 * So the governor (frame-time controller in three/stability.tsx) never calls setDpr itself: it writes here, the scene passes this number
 * to <Canvas dpr={...}>, and prop and renderer can never disagree (no per-hover reallocation, no ping-pong).
 */
export const DPR_FLOOR = 0.6
export const clampDpr = (v: number, ceiling: number, floor = DPR_FLOOR) => Math.round(Math.max(Math.min(floor, ceiling), Math.min(ceiling, v)) * 100) / 100
interface S { dpr: number; ceiling: number; floor: number }
let st: S = { dpr: typeof window === 'undefined' ? 1 : window.devicePixelRatio || 1, ceiling: 2, floor: DPR_FLOOR }
const subs = new Set<() => void>()
const emit = () => subs.forEach(f => f())
export const getGoverned = () => st
export function setGovernedDpr(v: number, why: string) {
  const dpr = clampDpr(v, st.ceiling, st.floor); if (dpr === st.dpr) return
  diag('dpr', { from: st.dpr, to: dpr, why }); st = { ...st, dpr }; emit()
}
export function setRange(ceiling: number, floor: number) {
  if (ceiling === st.ceiling && floor === st.floor) return
  diag('dpr-range', { from: st.ceiling, to: ceiling, floor })
  // A raised ceiling (tier chosen by the visitor, rotation) starts from the new ceiling, then adapts.
  st = { ceiling, floor, dpr: ceiling > st.ceiling ? ceiling : clampDpr(st.dpr, ceiling, floor) }; emit()
}
const subscribe = (f: () => void) => { subs.add(f); return () => { subs.delete(f) } }
/** The value to hand to <Canvas dpr>, already clamped during render. */
export function useGovernedDpr({ ceiling, floor }: { ceiling: number; floor: number }) {
  const s = useSyncExternalStore(subscribe, getGoverned)
  useLayoutEffect(() => { setRange(ceiling, floor) }, [ceiling, floor])
  return clampDpr(Math.min(s.dpr, ceiling), ceiling, floor)
}

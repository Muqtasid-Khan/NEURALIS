import { useSyncExternalStore } from 'react'
import { ORDER, Tier, isTier, pickTier } from './tierPolicy'
import { diag, registerDiagProvider } from './diagnostics'
import { probeGpu } from './gpu'
export type { Tier } from './tierPolicy'
/**
 * Graphics tiers. The site must never blank the screen, so quality is adaptive:
 * - picked automatically from the GPU (software renderer -> light, Intel integrated -> balanced, otherwise high)
 * - lowered (and remembered) every time the browser loses the WebGL context
 * - overridable by the visitor (HUD "Graphics" button) or with ?q=high|balanced|light in the URL
 */
export interface TierSpec { dpr: number; points: number; sprite: number; near: number; oct: number; dof: number; stars: number; planetFx: boolean }
export const TIERS: Record<Tier, TierSpec> = {
  high: { dpr: 1.25, points: 1, sprite: 64, near: 11, oct: 4, dof: 1, stars: 1, planetFx: true },
  balanced: { dpr: 1, points: 0.65, sprite: 36, near: 14, oct: 3, dof: 0.4, stars: 0.6, planetFx: true },
  light: { dpr: 0.85, points: 0.4, sprite: 20, near: 18, oct: 2, dof: 0, stars: 0.35, planetFx: false },
}
export const TIER_LABEL: Record<Tier, string> = { high: 'High', balanced: 'Balanced', light: 'Light' }
const KEY = 'nl-tier', SRC = 'nl-tier-src'     // SRC: 'user' (chosen in the HUD / URL) or 'auto' (lowered after a crash)
const store = (() => { try { return window.localStorage } catch { return null } })()

function initial(renderer: string): Tier {
  const n = navigator as Navigator & { deviceMemory?: number }
  // Only preserve an explicitly chosen tier. An automatic fallback saved on another device
  // must not prevent this phone from receiving its own lighter default profile.
  const saved = store?.getItem(SRC) === 'user' ? store?.getItem(KEY) ?? null : null
  return pickTier({ query: new URLSearchParams(location.search).get('q'), saved, renderer, cores: n.hardwareConcurrency ?? 8, memoryGb: n.deviceMemory ?? 8, coarsePointer: matchMedia('(pointer: coarse)').matches })
}
const renderer = probeGpu().renderer
export interface Quality { tier: Tier; losses: number; renderer: string; failed: boolean; manual: boolean }
const q0 = new URLSearchParams(location.search).get('q'), manualAtStart = isTier(q0) || store?.getItem(SRC) === 'user'
let state: Quality = { tier: initial(renderer), losses: 0, renderer, failed: false, manual: manualAtStart }
const listeners = new Set<() => void>()
const set = (p: Partial<Quality>, why = '') => { const from = state.tier; state = { ...state, ...p }; if (state.tier !== from) diag('tier', { from, to: state.tier, why }); listeners.forEach(l => l()) }
registerDiagProvider('quality', () => ({ tier: state.tier, manual: state.manual, losses: state.losses, failed: state.failed, renderer: state.renderer }))
export const getQuality = () => state
/** The visitor's own choice: remembered, and never overridden by the slow-frame governor. */
export const setTier = (tier: Tier) => { store?.setItem(KEY, tier); store?.setItem(SRC, 'user'); set({ tier, manual: true }, 'user') }
export const cycleTier = () => setTier(ORDER[(ORDER.indexOf(state.tier) + 1) % ORDER.length])
/** Called on every WebGL context loss: step down one tier (and remember it); after repeated losses at the lowest tier, give up on 3D. */
export function reportContextLoss() {
  const losses = state.losses + 1, i = ORDER.indexOf(state.tier)
  if (i < ORDER.length - 1) { store?.setItem(KEY, ORDER[i + 1]); store?.setItem(SRC, 'auto'); set({ losses, tier: ORDER[i + 1], manual: false }, 'context-loss') }   // a crash overrides even a manual choice
  else { set({ losses, failed: losses >= 4 }, 'context-loss-at-floor'); if (losses >= 4) diag('gave-up-3d', { losses }) }
}
/** Sustained slow frames even at minimum resolution (reported by the governor in stability.tsx). Session-only, and never overrides a manual choice. */
let lastSlowAt = -1e9
export function reportSlow() {
  const i = ORDER.indexOf(state.tier), now = performance.now()
  if (state.manual || i >= ORDER.length - 1 || now - lastSlowAt < 20000) return false      // at most one automatic step every 20 s
  lastSlowAt = now; set({ tier: ORDER[i + 1] }, 'slow-frames'); return true
}
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l) } }
export const useQuality = () => useSyncExternalStore(subscribe, getQuality)

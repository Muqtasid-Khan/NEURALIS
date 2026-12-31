// Pure render-resolution policy (no browser APIs). Resolution (sharpness) is decided separately from effect density (the tier).
import type { Tier } from './tierPolicy'
/** Upper bound for the drawing buffer of a full-screen real-time canvas (1920 x 1080). */
export const MAX_PIXELS = 1920 * 1080
export interface Display { deviceDpr: number; touch: boolean; width: number; height: number }
/** Ceiling and floor for a full-screen canvas. No canvas draws more than MAX_PIXELS. */
export function dprRange(tier: Tier, tierDpr: number, d: Display) {
  const budget = tier === 'light' ? 1.8e6 : MAX_PIXELS
  if (!d.touch) {
    const ceiling = Math.floor(Math.min(tierDpr, Math.sqrt(MAX_PIXELS / Math.max(1, d.width * d.height))) * 100) / 100
    return { ceiling, floor: Math.min(0.6, ceiling) }
  }
  const cap = tier === 'light' ? 1.5 : 2
  const fit = Math.sqrt(budget / Math.max(1, d.width * d.height))
  const ceiling = Math.floor(Math.min(d.deviceDpr, cap, fit) * 100) / 100
  return { ceiling, floor: Math.min(ceiling, tier === 'light' ? 1 : 1.25) }
}
export const readDisplay = (): Display => typeof window === 'undefined' ? { deviceDpr: 1, touch: false, width: 1, height: 1 }
  : { deviceDpr: window.devicePixelRatio || 1, touch: window.matchMedia?.('(pointer: coarse)').matches ?? false, width: window.innerWidth, height: window.innerHeight }

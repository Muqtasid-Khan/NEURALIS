// Pure render-resolution policy (no browser APIs). Resolution (sharpness) is decided separately from effect density (the tier).
import type { Tier } from './tierPolicy'
export interface Display { deviceDpr: number; touch: boolean; width: number; height: number }
/** Ceiling and floor for a full-screen canvas. Mouse-driven devices keep the tier's original values. */
export function dprRange(tier: Tier, tierDpr: number, d: Display) {
  if (!d.touch) return { ceiling: tierDpr, floor: 0.6 }
  const cap = tier === 'light' ? 1.5 : 2, budget = tier === 'light' ? 1.8e6 : 4.2e6     // drawing-buffer pixels: HD phones/tablets, never a blurry shortcut
  const fit = Math.sqrt(budget / Math.max(1, d.width * d.height))
  const ceiling = Math.round(Math.min(d.deviceDpr, cap, Math.max(tierDpr, fit)) * 100) / 100
  return { ceiling, floor: Math.min(ceiling, tier === 'light' ? 1 : 1.25) }
}
export const readDisplay = (): Display => typeof window === 'undefined' ? { deviceDpr: 1, touch: false, width: 1, height: 1 }
  : { deviceDpr: window.devicePixelRatio || 1, touch: window.matchMedia?.('(pointer: coarse)').matches ?? false, width: window.innerWidth, height: window.innerHeight }

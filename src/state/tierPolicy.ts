// Pure graphics-tier policy (no browser APIs) so it can be unit-tested.
export type Tier = 'high' | 'balanced' | 'light'
export const ORDER: Tier[] = ['high', 'balanced', 'light']
export const isTier = (v: unknown): v is Tier => typeof v === 'string' && (ORDER as string[]).includes(v)
export const lowerTier = (t: Tier): Tier => ORDER[Math.min(ORDER.length - 1, ORDER.indexOf(t) + 1)]
export interface TierInput { query: string | null; saved: string | null; renderer: string; cores: number; memoryGb: number; coarsePointer: boolean }
/** Explicit URL choice > remembered choice > GPU class > device class. */
export function pickTier(i: TierInput): Tier {
  if (isTier(i.query)) return i.query
  if (isTier(i.saved)) return i.saved
  // Touch-first and genuinely constrained devices start in the light profile.
  // This avoids asking mobile GPUs to sustain the desktop particle budget by default.
  if (i.coarsePointer || i.cores <= 4 || i.memoryGb <= 4) return 'light'
  if (/swiftshader|llvmpipe|software|basic render/i.test(i.renderer)) return 'light'
  if (/intel|mali|adreno|powervr|apple gpu/i.test(i.renderer) && !/\barc\b|iris xe max/i.test(i.renderer)) return 'balanced'
  return 'high'
}

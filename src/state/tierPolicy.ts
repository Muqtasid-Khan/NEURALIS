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
  if (/swiftshader|llvmpipe|software|basic render/i.test(i.renderer)) return 'light'
  // Constrained phones only. Apple devices under-report cores, so cores are ignored for them.
  if (i.coarsePointer && (i.memoryGb <= 3 || (i.cores <= 4 && !/apple/i.test(i.renderer)))) return 'light'
  if (/intel|mali|adreno|powervr|apple gpu/i.test(i.renderer) && !/\barc\b|iris xe max/i.test(i.renderer)) return 'balanced'
  if (i.cores <= 4 || i.memoryGb <= 4 || i.coarsePointer) return 'balanced'
  return 'high'
}

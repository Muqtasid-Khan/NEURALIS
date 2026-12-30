import type { AtmosphereFamily } from '../../data/planetAtmospheres'
export type Material = 'snow' | 'leaves' | 'water' | 'sand' | 'stardust' | 'ash'
export const materialFor = (f: AtmosphereFamily): Material => (f === 's' ? 'snow' : f === 'l' ? 'leaves' : f === 'r' ? 'water' : f === 'd' ? 'sand' : 'stardust')
export const COL = 8
export const bank = (width: number) => new Float32Array(Math.max(1, Math.ceil(width / COL)))
/** Add material around column i, never above `cap`, so a pile cannot grow over the content. */
export function deposit(h: Float32Array, i: number, amount: number, cap: number) {
  for (let k = -2; k <= 2; k++) { const j = i + k; if (j >= 0 && j < h.length) h[j] = Math.min(cap, h[j] + amount * (1 - Math.abs(k) / 3)) }
}
/** Remove everything within `radius` pixels of x, most at the centre. Returns how much was removed. */
export function sweep(h: Float32Array, x: number, radius: number) {
  let removed = 0
  for (let j = Math.max(0, Math.floor((x - radius) / COL)); j < Math.min(h.length, Math.ceil((x + radius) / COL)); j++) {
    const d = Math.abs((j + 0.5) * COL - x) / radius
    if (d < 1) { const next = h[j] * d * d; removed += h[j] - next; h[j] = next }
  }
  return removed
}

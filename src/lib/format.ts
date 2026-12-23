const SUP: Record<string, string> = { '-': '⁻', '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹' }
/** Display only. The default keeps every meaningful digit (15 significant, which drops binary noise). */
export function formatNumber(x: number, sig = 15): string {
  if (!Number.isFinite(x)) return '—'
  if (x === 0) return '0'
  const a = Math.abs(x)
  if (a < 1e-6 || a >= 1e15) {
    const [m, e] = x.toExponential().split('e')
    const mant = Number(Number(m).toPrecision(sig))
    return `${mant}\u00a0×\u00a010${[...String(Number(e))].map(c => SUP[c]).join('')}`
  }
  return Number(x.toPrecision(sig)).toLocaleString('en-US', { maximumFractionDigits: 20 })
}
/** Probabilities: six significant digits. */
export const formatProbability = (p: number) => formatNumber(p, 6)
/** Takes a fraction: 0.99875 -> 99.875% */
export const formatPercent = (f: number, sig = 6) => Number.isFinite(f) ? formatNumber(f * 100, sig) + '%' : '—'

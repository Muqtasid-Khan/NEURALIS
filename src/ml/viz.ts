import { kmInit, kmStep, rng, gauss } from './core'
import { sigmoid } from './more'
const finite = (v: number[]) => { if (!v.length || !v.every(Number.isFinite)) throw new RangeError('need finite values') }
export const sample = (kind: 'normal' | 'skewed', n: number, seed: number) => { const g = rng(seed); return Array.from({ length: n }, () => { const z = gauss(g); return kind === 'normal' ? z : Math.exp(z) }) }
export function quantile(v: number[], q: number) { finite(v); const s = [...v].sort((a, b) => a - b), h = (s.length - 1) * q, i = Math.floor(h); return s[i] + (h - i) * ((s[i + 1] ?? s[i]) - s[i]) }
export function boxStats(v: number[]) {
  const q1 = quantile(v, 0.25), median = quantile(v, 0.5), q3 = quantile(v, 0.75), reach = 1.5 * (q3 - q1)
  return { q1, median, q3, mean: v.reduce((a, b) => a + b, 0) / v.length, outliers: v.filter(x => x < q1 - reach || x > q3 + reach) }
}
export function histogram(v: number[], bins: number) {
  finite(v); if (!Number.isInteger(bins) || bins < 1) throw new RangeError('bins must be a positive integer')
  const lo = Math.min(...v), width = (Math.max(...v) - lo) / bins, counts = Array<number>(bins).fill(0)
  v.forEach(x => counts[width ? Math.min(bins - 1, Math.floor((x - lo) / width)) : 0]++)
  return counts
}
/** Rotate about the vertical axis, then the horizontal axis, then apply perspective. */
export function project3d([x, y, z]: number[], yaw: number, pitch: number, camera = 6) {
  const a = yaw * Math.PI / 180, b = pitch * Math.PI / 180, x1 = x * Math.cos(a) + z * Math.sin(a), z1 = -x * Math.sin(a) + z * Math.cos(a)
  const y2 = y * Math.cos(b) - z1 * Math.sin(b), z2 = y * Math.sin(b) + z1 * Math.cos(b), s = camera / (camera - z2)
  return { x: x1 * s, y: y2 * s, depth: z2 }
}
export interface Frame { text: string; points: number[][]; marks: number[][] }
export function descentFrames(rate: number, steps = 12): Frame[] {
  const curve = Array.from({ length: 41 }, (_, i) => [i * 0.15, (i * 0.15 - 3) ** 2]); let x = 0
  return Array.from({ length: steps + 1 }, (_, k) => {
    const at = x, g = 2 * (at - 3); x = at - rate * g
    return { text: `Step ${k}: x = ${at.toFixed(4)}, gradient = ${g.toFixed(4)}. Next x = x − rate × gradient = ${x.toFixed(4)}.`, points: curve, marks: [[at, (at - 3) ** 2]] }
  })
}
export function kmeansFrames(seed: number): Frame[] {
  const g = rng(5), X = Array.from({ length: 45 }, (_, i) => [[1, 2], [4, 7], [5, 2]][i % 3].map(m => m + 0.7 * gauss(g)))
  let s = kmInit(X, 3, seed); const out: Frame[] = []
  for (let k = 0; k < 20; k++) {
    out.push({ text: `Iteration ${k}: inertia ${s.inertia.toFixed(3)}. ${k ? 'Centroids moved to cluster means, then points were reassigned.' : 'Three data points were chosen as centroids.'}`, points: X.map((p, i) => [...p, s.labels[i]]), marks: s.cents })
    if (s.converged) break
    s = kmStep(X, s)
  }
  return out
}
export interface Player { i: number; playing: boolean }
export function player(s: Player, action: 'play' | 'pause' | 'step' | 'tick' | 'reset', length: number): Player {
  const last = Math.max(0, length - 1)
  if (action === 'reset') return { i: 0, playing: false }
  if (action === 'pause') return { ...s, playing: false }
  if (action === 'play') return { i: s.i >= last ? 0 : s.i, playing: last > 0 }
  if (action === 'tick' && !s.playing) return s
  const i = Math.min(last, s.i + 1)
  return { i, playing: action === 'tick' && i < last }
}
export type Activation = 'relu' | 'sigmoid' | 'tanh'
const ACT = { relu: (z: number) => Math.max(0, z), sigmoid, tanh: Math.tanh }
export function forward(x: number[], w11: number, act: Activation) {
  const W = [[w11, -0.25], [0.3, 0.8], [-0.6, 0.4]], b = [0.1, 0, 0.2], v = [1, -1, 0.5]
  const z = W.map((row, i) => row[0] * x[0] + row[1] * x[1] + b[i]), h = z.map(ACT[act]), logit = h.reduce((s, a, i) => s + a * v[i], 0)
  return { W, v, z, h, logit, output: sigmoid(logit) }
}

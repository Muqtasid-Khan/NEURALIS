import { kmInit, kmStep } from './core'
import { segment } from './apps'
export type SegFrame = { phase: 'start' | 'assign' | 'move'; iter: number; labels: number[] | null; cents: number[][]; inertia: number | null; changed: number }
export function segmentFrames(k: number, spread: number, seed: number) {
  const { raw } = segment(k, spread, seed)
  const mean = [0, 1].map(j => raw.reduce((s, r) => s + r[j], 0) / raw.length)
  const sd = [0, 1].map(j => Math.sqrt(raw.reduce((s, r) => s + (r[j] - mean[j]) ** 2, 0) / raw.length))
  const X = raw.map(p => p.map((v, j) => (v - mean[j]) / sd[j]))
  const back = (c: number[][]) => c.map(p => p.map((v, j) => v * sd[j] + mean[j]))
  const cost = (labels: number[], c: number[][]) => X.reduce((t, p, i) => t + (p[0] - c[labels[i]][0]) ** 2 + (p[1] - c[labels[i]][1]) ** 2, 0)
  let s = kmInit(X, k, seed)
  const frames: SegFrame[] = [{ phase: 'start', iter: 0, labels: null, cents: back(s.cents), inertia: null, changed: 0 }]
  let prev: number[] | null = null
  for (let i = 0; i < 100; i++) {
    const changed: number = s.labels.filter((l, n) => !prev || prev[n] !== l).length
    frames.push({ phase: 'assign', iter: i + 1, labels: s.labels, cents: back(s.cents), inertia: cost(s.labels, s.cents), changed })
    if (s.converged) break
    const next = kmStep(X, s)
    frames.push({ phase: 'move', iter: i + 1, labels: s.labels, cents: back(next.cents), inertia: cost(s.labels, next.cents), changed: 0 })
    prev = s.labels
    s = next
  }
  return { raw, frames }
}

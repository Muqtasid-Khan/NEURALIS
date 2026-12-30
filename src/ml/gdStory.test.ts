import { describe, expect, it } from 'vitest'
import { START, descend, grad, loss } from './gdStory'
describe('gradient descent story', () => {
  it('gradient matches finite differences', () => {
    const h = 1e-5, [a, b] = START, g = grad(START)
    expect((loss([a + h, b]) - loss([a - h, b])) / (2 * h)).toBeCloseTo(g[0], 6)
    expect((loss([a, b + h]) - loss([a, b - h])) / (2 * h)).toBeCloseTo(g[1], 6)
  })
  it('matches the worked first step', () => {
    const w = descend(0.3)[1]
    expect(w[0]).toBeCloseTo(1.68); expect(w[1]).toBeCloseTo(-0.24); expect(loss(w)).toBeCloseTo(1.5264)
  })
  it('converges in 16 steps at 0.3 and grows above 2/L', () => {
    expect(descend(0.3).length - 1).toBe(16)
    const p = descend(0.52)
    expect(Math.abs(p[p.length - 1][1])).toBeGreaterThan(START[1])
  })
})

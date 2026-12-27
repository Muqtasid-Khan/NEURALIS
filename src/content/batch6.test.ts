import { expect, it } from 'vitest'
import { audit } from './audit'
import { GUIDES } from './registry'
import { GALAXIES } from '../data/universe'
it('batch 6 guides pass the content audit', async () => { const all = GALAXIES.flatMap(g => g.planets); for (const id of ['calculus', 'optimization', 'vectors-matrices']) { const lab = all.find(p => p.id === id)!.lab; expect(lab).toBe(id === 'optimization' ? 'simplex' : undefined); const m = audit((await GUIDES[id].en()).default, Boolean(lab)); expect(m.problems).toEqual([]); expect(m.charts).toBe(1) } })
it('worked numbers are consistent', () => {
  const f = (x: number, y: number) => x * x + 3 * x * y, h = 1e-6
  expect((f(1 + 0.6 * h, 2 + 0.8 * h) - f(1 - 0.6 * h, 2 - 0.8 * h)) / (2 * h)).toBeCloseTo(7.2, 6)
  const step = (x: number) => x - 0.1 * 2 * (x - 3); expect(step(step(0))).toBeCloseTo(1.08, 12)
  expect(Math.acos(24 / 25) * 180 / Math.PI).toBeCloseTo(16.2602, 4); expect([1 * -2 + 2 * 1.5, 1 * 1 + 2 * -0.5]).toEqual([1, 0])
})

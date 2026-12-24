import { expect, it } from 'vitest'
import { audit } from './audit'
import { GUIDES } from './registry'
it('batch 5 guides pass the content audit without labs', async () => { for (const id of ['linear-algebra', 'probability', 'statistics']) { const g = (await GUIDES[id].en()).default, m = audit(g, false); expect(m.problems).toEqual([]); expect(m.charts).toBe(1); expect(m.lab).toBe(false) } })
it('worked numbers are consistent', () => {
  expect([2 * 1 + 2, 1 + 2 * 2]).toEqual([4, 5])
  expect(0.0095 / (0.0095 + 0.099)).toBeCloseTo(0.087558, 6); expect(91 / 6 - 3.5 ** 2).toBeCloseTo(35 / 12, 12)
  const x = [2, 4, 4, 4, 5, 5, 7, 9], m = x.reduce((a, b) => a + b) / 8, s = Math.sqrt(x.reduce((a, v) => a + (v - m) ** 2, 0) / 7), h = 2.364624 * s / Math.sqrt(8)
  expect(m - h).toBeCloseTo(3.212512, 5); expect(m + h).toBeCloseTo(6.787488, 5)
})

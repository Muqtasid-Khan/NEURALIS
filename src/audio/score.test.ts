import { expect, it } from 'vitest'
import { planetScore, PLANET_IDS } from './score'
const all = PLANET_IDS.map(id => planetScore(id)!)
it('gives every registered planet a deterministic, distinct score', () => {
  expect(all.length).toBeGreaterThan(0)
  expect(new Set(all.map(s => s.id)).size).toBe(PLANET_IDS.length)
  expect(new Set(all.map(s => JSON.stringify(s.melody.map(b => b.map(n => [n.step, n.midi - s.root]))))).size).toBe(PLANET_IDS.length)
  expect(new Set(all.map(s => [s.root, s.bpm, s.lead, s.arp.join(), JSON.stringify(s.chords)].join('|'))).size).toBe(PLANET_IDS.length)
})
it('is deterministic and musically bounded', () => {
  for (const s of all) {
    expect(planetScore(s.id)).toEqual(s)
    expect(s.bpm).toBeGreaterThanOrEqual(52); expect(s.bpm).toBeLessThanOrEqual(84)
    for (const n of s.melody.flat()) { expect(n.midi).toBeGreaterThan(55); expect(n.midi).toBeLessThan(100) }
  }
  expect(planetScore('nowhere')).toBeNull()
})

import { describe, it, expect } from 'vitest'
import { CONTENT, CONTENT_STATUS } from './registry'
import { audit, isComplete, THRESHOLDS } from './audit'
import { GALAXIES } from '../data/universe'
const planets = GALAXIES.flatMap(g => g.planets)
describe('Urdu content registry', () => {
  it('only registers planets that exist, and every registered planet has a declared status', () => {
    for (const id of Object.keys(CONTENT)) { expect(planets.some(p => p.id === id), id).toBe(true); expect(CONTENT_STATUS[id], id).toBeTruthy() }
    expect(Object.keys(CONTENT_STATUS).sort()).toEqual(Object.keys(CONTENT).sort())
  })
  it('planet ids are globally unique (registry is keyed by id)', () => { expect(new Set(planets.map(p => p.id)).size).toBe(planets.length) })
  for (const id of Object.keys(CONTENT)) {
    it(`content for "${id}" is structurally valid and its declared status is honest`, async () => {
      const c = (await CONTENT[id]()).default, p = planets.find(x => x.id === id)!, m = audit(c, !!p.lab)
      expect(c.id).toBe(id)
      expect(m.problems, m.problems.join('; ')).toEqual([])
      if (CONTENT_STATUS[id] === 'complete') { expect(isComplete(m), JSON.stringify({ m, THRESHOLDS })).toBe(true) }
    })
  }
})

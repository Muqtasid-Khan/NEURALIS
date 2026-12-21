import { describe, it, expect } from 'vitest'
import { CONTENT, CONTENT_STATUS } from './registry'
import { audit, isComplete, THRESHOLDS } from './audit'
import { GALAXIES } from '../data/universe'
const planets = GALAXIES.flatMap(g => g.planets)
describe('language-neutral learning content registry', () => {
  it('only registers existing planets and declares every status', () => {
    for (const id of Object.keys(CONTENT)) { expect(planets.some(p => p.id === id), id).toBe(true); expect(CONTENT_STATUS[id], id).toBeTruthy() }
    expect(Object.keys(CONTENT_STATUS).sort()).toEqual(Object.keys(CONTENT).sort())
  })
  it('planet ids are globally unique', () => { expect(new Set(planets.map(p => p.id)).size).toBe(planets.length) })
  for (const id of Object.keys(CONTENT)) {
    it(`content for "${id}" is structurally valid and its declared status is honest`, async () => {
      const c = (await CONTENT[id]()).default, p = planets.find(x => x.id === id)!, m = audit(c, !!p.lab)
      expect(c.id).toBe(id)
      expect(m.problems, m.problems.join('; ')).toEqual([])
      if (CONTENT_STATUS[id] === 'complete') expect(isComplete(m), JSON.stringify({ m, THRESHOLDS })).toBe(true)
    })
  }
  it('supports an English lesson without Urdu-script text', () => {
    const m = audit({ id:'sample', language:'en', title:'Sample', subtitle:'English lesson', intro:'A short English introduction.', chapters:[
      { id:'basics', title:'Core ideas', kind:'fundamentals', blocks:[{t:'p',text:'A model maps inputs to predictions.'}] }
    ] }, false)
    expect(m.problems).toEqual([])
    expect(m.words).toBeGreaterThan(0)
  })
})

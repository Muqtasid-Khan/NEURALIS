import { expect, it } from 'vitest'
import { audit } from './audit'
import { GUIDES } from './registry'
import { GALAXIES } from '../data/universe'

const BATCH_8B = ['wrangling', 'missing-values', 'outliers', 'feature-engineering']

it('batch 8b guides are registered, pass the content audit and meet every metric threshold', async () => {
  const all = GALAXIES.flatMap(g => g.planets)
  for (const id of BATCH_8B) {
    const planet = all.find(p => p.id === id)!
    expect(planet, id).toBeTruthy()
    expect(planet.lab, id).toBe(id)
    expect(planet.status, id).toBe('partial')
    const c = (await GUIDES[id].en()).default
    const m = audit(c, true)
    expect(m.problems, id + ': ' + m.problems.join('; ')).toEqual([])
    expect(m.lab, id).toBe(true)
    expect(m.eq, id).toBeGreaterThanOrEqual(8)
    expect(m.tables, id).toBeGreaterThanOrEqual(4)
    expect(m.charts, id).toBeGreaterThanOrEqual(3)
    expect(m.examples, id).toBeGreaterThanOrEqual(4)
    expect(m.quiz, id).toBeGreaterThanOrEqual(8)
    expect(m.exercises, id).toBeGreaterThanOrEqual(6)
    expect(m.words, id).toBeGreaterThanOrEqual(2500)
  }
})

it('planets 36 to 39 of the Data Science galaxy carry their own laboratories', () => {
  const ds = GALAXIES.find(g => g.id === 'data-science')!
  expect(ds.planets.slice(4, 8).map(p => p.id)).toEqual(BATCH_8B)
  expect(ds.planets.slice(4, 8).map(p => p.lab)).toEqual(BATCH_8B)
  expect(ds.planets.slice(0, 4).every(p => p.lab && p.status === 'partial')).toBe(true)
})

import { expect, it } from 'vitest'
import { audit } from './audit'
import { GUIDES } from './registry'
import { GALAXIES } from '../data/universe'

const BATCH_8A = ['acquisition', 'scraping', 'representation', 'exploration']

it('batch 8a guides are registered, pass the content audit and meet every metric threshold', async () => {
  const all = GALAXIES.flatMap(g => g.planets)
  for (const id of BATCH_8A) {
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

it('the first four Data Science planets carry their own laboratories', () => {
  const ds = GALAXIES.find(g => g.id === 'data-science')!
  expect(ds.planets.slice(0, 4).map(p => p.id)).toEqual(BATCH_8A)
  expect(ds.planets.slice(0, 4).map(p => p.lab)).toEqual(BATCH_8A)
})

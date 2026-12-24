import { expect, it } from 'vitest'
import { audit } from './audit'
import { GUIDES } from './registry'
import { GALAXIES } from '../data/universe'

const BATCH_8C = ['scaling', 'encoding', 'dataset-repository', 'preprocessing']

it('batch 8c guides are registered, pass the content audit and meet every metric threshold', async () => {
  const all = GALAXIES.flatMap(g => g.planets)
  for (const id of BATCH_8C) {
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

it('planets 40 to 43 of the Data Science galaxy carry their own laboratories', () => {
  const ds = GALAXIES.find(g => g.id === 'data-science')!
  expect(ds.planets.slice(8, 12).map(p => p.id)).toEqual(BATCH_8C)
  expect(ds.planets.slice(8, 12).map(p => p.lab)).toEqual(BATCH_8C)
  expect(ds.planets.slice(0, 8).every(p => p.lab && p.status === 'partial')).toBe(true)
  expect(ds.planets.slice(12).every(p => p.lab === undefined && p.status === 'planned')).toBe(true)
})

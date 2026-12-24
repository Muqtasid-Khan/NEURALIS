import { expect, it } from 'vitest'
import { audit } from './audit'
import { GUIDES } from './registry'
import { GALAXIES } from '../data/universe'

it('batch 7 guides are registered and pass the content audit with their labs', async () => {
  const all = GALAXIES.flatMap(g => g.planets)
  for (const id of ['eigen', 'distance', 'loss-functions', 'gradient-descent', 'bayes', 'regularization']) {
    const planet = all.find(p => p.id === id)!
    expect(planet, id).toBeTruthy()
    expect(planet.lab, id).toBe(id)
    const c = (await GUIDES[id].en()).default
    const m = audit(c, true)
    expect(m.problems, id + ': ' + m.problems.join('; ')).toEqual([])
    expect(m.lab, id).toBe(true)
  }
})

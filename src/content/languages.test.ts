import { describe, expect, it } from 'vitest'
import { CONTENT, GUIDES, languagesFor } from './registry'
import { audit } from './audit'
import { GALAXIES } from '../data/universe'

const planets = GALAXIES.flatMap(g => g.planets)

describe('English-only guide registry', () => {
  it('exposes English as the only supported learning language', () => {
    for (const [id, versions] of Object.entries(GUIDES)) {
      expect(languagesFor(versions), id).toEqual(['en'])
      expect(CONTENT[id]).toBe(versions.en)
    }
  })

  it('loads and structurally audits every registered English guide', async () => {
    for (const [id, versions] of Object.entries(GUIDES)) {
      const planet = planets.find(p => p.id === id)
      expect(planet, 'unknown planet id: ' + id).toBeTruthy()
      const content = (await versions.en()).default
      expect(content.id).toBe(id)
      expect(content.language).toBe('en')
      expect(content.title).toBeTruthy()
      const metrics = audit(content, !!planet!.lab)
      expect(metrics.problems, id + ': ' + metrics.problems.join('; ')).toEqual([])
    }
  })
})

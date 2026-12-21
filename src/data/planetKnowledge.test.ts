import { describe, expect, it } from 'vitest'
import { GALAXIES } from './universe'
import { KNOWLEDGE_SOURCES, knowledgeForPlanet, knowledgeCoverage } from './planetKnowledge'

describe('planet knowledge library', () => {
  it('contains one unique dossier for every planet in the 10-galaxy universe', () => {
    const planets = GALAXIES.flatMap(galaxy => galaxy.planets.map(planet => ({ galaxy, planet })))
    const ids = planets.map(({ planet }) => planet.id)
    expect(planets).toHaveLength(97)
    expect(new Set(ids).size).toBe(97)
    expect(knowledgeCoverage().populated).toBe(97)
    expect(planets.filter(({ galaxy, planet }) => !knowledgeForPlanet(galaxy, planet))).toEqual([])
  })

  it('provides complete, topic-specific fields and valid source references', () => {
    for (const galaxy of GALAXIES) for (const planet of galaxy.planets) {
      const dossier = knowledgeForPlanet(galaxy, planet)
      expect(dossier, planet.id).toBeDefined()
      expect(dossier?.question.length).toBeGreaterThan(20)
      expect(dossier?.concept.length).toBeGreaterThanOrEqual(30)
      expect(dossier?.mathematics.length).toBeGreaterThan(10)
      expect(dossier?.workedExample.length).toBeGreaterThan(20)
      expect(dossier?.practicalArtifact.length).toBeGreaterThan(20)
      expect(dossier?.validation.length).toBeGreaterThan(20)
      expect(dossier?.limitation.length).toBeGreaterThan(20)
      expect(dossier?.sourceKeys.length).toBeGreaterThan(0)
      for (const key of dossier?.sourceKeys ?? []) {
        expect(KNOWLEDGE_SOURCES[key], planet.id + ' -> ' + key).toBeDefined()
        expect(KNOWLEDGE_SOURCES[key].url.startsWith('https://')).toBe(true)
      }
    }
  })
})

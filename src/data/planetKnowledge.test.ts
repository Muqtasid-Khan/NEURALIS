import { describe, expect, it } from 'vitest'
import { GALAXIES } from './universe'
import { KNOWLEDGE_SOURCES, knowledgeForPlanet, knowledgeCoverage } from './planetKnowledge'

describe('planet knowledge library', () => {
  const planets = GALAXIES.flatMap(galaxy => galaxy.planets.map(planet => ({ galaxy, planet })))
  const dossiers = planets.map(({ galaxy, planet }) => knowledgeForPlanet(galaxy, planet))

  it('contains one unique dossier for every planet in the 10-galaxy universe', () => {
    const ids = planets.map(({ planet }) => planet.id)
    expect(planets).toHaveLength(100)
    expect(new Set(ids).size).toBe(100)
    expect(knowledgeCoverage().populated).toBe(100)
    expect(dossiers.every(Boolean)).toBe(true)
  })

  it('keeps the core learning identity distinct across all 100 planets', () => {
    const fields = ['question', 'concept', 'mathematics', 'workedExample', 'practicalArtifact', 'validation', 'limitation'] as const
    for (const field of fields) {
      const values = dossiers.map(dossier => dossier?.[field]?.trim())
      expect(values.every(value => !!value), field + ' must be populated for every planet').toBe(true)
      expect(new Set(values).size, field + ' must not be copied verbatim between planets').toBe(100)
    }
  })

  it('provides complete, topic-specific fields and valid source references', () => {
    for (let i = 0; i < planets.length; i++) {
      const { galaxy, planet } = planets[i]
      const dossier = dossiers[i]
      expect(dossier, planet.id).toBeDefined()
      expect(dossier?.question.length).toBeGreaterThan(20)
      expect(dossier?.concept.trim().length).toBeGreaterThan(0)
      expect(dossier?.mathematics.length).toBeGreaterThan(10)
      expect(dossier?.workedExample.length).toBeGreaterThan(20)
      expect(dossier?.practicalArtifact.length).toBeGreaterThan(20)
      expect(dossier?.validation.length).toBeGreaterThan(20)
      expect(dossier?.limitation.length).toBeGreaterThan(20)
      expect(dossier?.sourceKeys.length).toBeGreaterThan(0)
      expect(new Set(dossier?.sourceKeys).size, planet.id + ' has duplicate source keys').toBe(dossier?.sourceKeys.length)
      for (const key of dossier?.sourceKeys ?? []) {
        expect(KNOWLEDGE_SOURCES[key], planet.id + ' -> ' + key).toBeDefined()
        expect(KNOWLEDGE_SOURCES[key].url.startsWith('https://')).toBe(true)
      }
    }
  })
})

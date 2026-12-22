import { describe, expect, it } from 'vitest'
import { CONTENT, GUIDES, languagesFor } from './registry'
import { audit, isComplete } from './audit'
import { GALAXIES } from '../data/universe'

const planets = GALAXIES.flatMap(g => g.planets)

describe('guide languages', () => {
  it('offers English first when both versions exist', () => {
    const ur = () => import('./algorithms/knn')
    const en = () => import('./algorithms/naive-bayes')
    expect(languagesFor({ ur, en })).toEqual(['en', 'ur'])
    expect(languagesFor({ ur })).toEqual(['ur'])
    expect(languagesFor({})).toEqual([])
  })

  it('loads and audits every registered language independently', async () => {
    for (const [id, versions] of Object.entries(GUIDES)) {
      const langs = languagesFor(versions)
      expect(langs.length, id + ' has no registered guide language').toBeGreaterThan(0)
      expect(CONTENT[id]).toBe(versions[langs[0]])
      const planet = planets.find(p => p.id === id)
      expect(planet, 'unknown planet id: ' + id).toBeTruthy()
      for (const language of langs) {
        const c = (await versions[language]!()).default
        expect(c.id, id + ' / ' + language).toBe(id)
        const declared = c.language ?? (c.titleUr ? 'ur' : 'en')
        expect(declared, id + ' registered as ' + language).toBe(language)
        const metrics = audit(c, !!planet!.lab)
        expect(metrics.problems, id + ' / ' + language + ': ' + metrics.problems.join('; ')).toEqual([])
        if (language === 'en') expect(c.title, id + ' English guide needs an English title').toBeTruthy()
        if (language === 'en' && CONTENT[id] === versions.en) {
          expect(isComplete(metrics), id + ' English guide must pass completeness thresholds').toBe(true)
        }
      }
    }
  })
})

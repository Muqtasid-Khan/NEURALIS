import { describe, expect, it } from 'vitest'
import { CONTENT, GUIDES, languagesFor } from './registry'

describe('guide languages', () => {
  const ur = () => import('./algorithms/knn'), en = () => import('./algorithms/naive-bayes')

  it('offers English first when both versions exist', () => {
    expect(languagesFor({ ur, en })).toEqual(['en', 'ur'])
    expect(languagesFor({ ur })).toEqual(['ur'])
  })

  it('loads every registered version in the language it is registered under', async () => {
    for (const [id, versions] of Object.entries(GUIDES)) {
      expect(CONTENT[id]).toBe(versions[languagesFor(versions)[0]])
      for (const language of languagesFor(versions)) {
        const c = (await versions[language]!()).default
        expect(c.id).toBe(id)
        expect(c.language ?? (c.titleUr ? 'ur' : 'en')).toBe(language)
      }
    }
  })
})

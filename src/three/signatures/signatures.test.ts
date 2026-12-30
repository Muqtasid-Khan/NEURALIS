import { describe, expect, it } from 'vitest'
import { GALAXIES } from '../../data/universe'
import { PLANET_SIGNATURES, SIGNATURE_MOTIFS, signatureFor } from './catalog'

const planets = GALAXIES.flatMap(g => g.planets.map(p => p.id))

describe('planet animation signatures', () => {
  it('gives every registered planet its own recipe and nothing stale', () => {
    expect(planets).toHaveLength(100)
    for (const id of planets) {
      const recipe = PLANET_SIGNATURES[id]
      expect(recipe, `no animation recipe for ${id}`).toBeDefined()
      expect(recipe.title.length).toBeGreaterThan(3)
      expect(recipe.meaning.length).toBeGreaterThan(30)
      expect(SIGNATURE_MOTIFS).toContain(recipe.motif)
      expect(recipe.colors).toHaveLength(3)
      for (const hex of recipe.colors) expect(hex).toMatch(/^#[0-9a-f]{6}$/i)
    }
    expect(Object.keys(PLANET_SIGNATURES).sort()).toEqual([...planets].sort())
  })

  it('never reuses the same animation signature for two planets', () => {
    const tuples = planets.map(id => {
      const s = signatureFor(id)
      return [s.motif, s.variant, s.count, s.speed, s.tilt, s.colors.join(',')].join('|')
    })
    expect(new Set(tuples).size).toBe(planets.length)
  })

  it('uses a broad vocabulary of motifs rather than one universal template', () => {
    const used = new Set(planets.map(id => signatureFor(id).motif))
    for (const motif of SIGNATURE_MOTIFS) expect(used.has(motif), `motif ${motif} is never used`).toBe(true)
    expect(used.size).toBeGreaterThanOrEqual(36)
    // No motif should dominate the universe: the largest family stays a small minority.
    const counts = new Map<string, number>()
    for (const id of planets) counts.set(signatureFor(id).motif, (counts.get(signatureFor(id).motif) ?? 0) + 1)
    expect(Math.max(...counts.values())).toBeLessThanOrEqual(6)
  })

  it('keeps every recipe within a safe, readable animation budget', () => {
    for (const id of planets) {
      const s = signatureFor(id)
      expect(s.count, id).toBeGreaterThanOrEqual(1)
      expect(s.count, id).toBeLessThanOrEqual(80)
      expect(s.speed, id).toBeGreaterThanOrEqual(0.02)
      expect(s.speed, id).toBeLessThanOrEqual(0.12)
      expect(Math.abs(s.tilt), id).toBeLessThanOrEqual(0.5)
      expect(s.variant, id).toBeGreaterThanOrEqual(0)
    }
  })

  it('preserves DactyloVox as the reference gesture-signal identity', () => {
    const sig = signatureFor('dactylovox')
    expect(sig.motif).toBe('gesture')
    expect(sig.title).toBe('Gesture Signal Network')
    expect(sig.colors).toEqual(['#55d9ef', '#9c8cff', '#ffb49c'])
  })

  it('falls back gracefully for an unknown planet id', () => {
    const sig = signatureFor('not-a-planet')
    expect(SIGNATURE_MOTIFS).toContain(sig.motif)
    expect(sig.meaning.length).toBeGreaterThan(10)
  })

  it('is deterministic across calls', () => {
    for (const id of planets) expect(signatureFor(id)).toEqual(signatureFor(id))
  })
})

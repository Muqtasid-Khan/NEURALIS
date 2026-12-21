import { describe, expect, it } from 'vitest'
import { GALAXIES } from '../data/universe'
import { visualFor } from './planets'

describe('planet visual identities', () => {
  it('assigns a deterministic but distinct visual and animation signature to all 97 planets', () => {
    const planets = GALAXIES.flatMap((galaxy, gIndex) => galaxy.planets.map((planet, index) => ({
      id: planet.id,
      visual: visualFor(planet.id, gIndex, index),
    })))
    expect(planets).toHaveLength(97)
    const signatures = planets.map(({ visual }) => [
      visual.kind, visual.variant, visual.seed, visual.shape, visual.spin,
      visual.axis, visual.wobble, visual.wobbleRate, visual.phase,
      visual.ringed, visual.ringTilt, visual.tilt,
    ].join(':'))
    expect(new Set(signatures).size).toBe(97)
    expect(new Set(planets.map(({ visual }) => visual.seed)).size).toBe(97)
    expect(new Set(planets.map(({ visual }) => visual.shape)).size).toBeGreaterThan(1)
    expect(new Set(planets.map(({ visual }) => visual.kind)).size).toBe(6)
  })

  it('returns the same identity for a planet on every render', () => {
    for (const [gIndex, galaxy] of GALAXIES.entries()) {
      for (const [index, planet] of galaxy.planets.entries()) {
        expect(visualFor(planet.id, gIndex, index)).toEqual(visualFor(planet.id, gIndex, index))
      }
    }
  })
})

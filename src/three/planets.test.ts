import { describe, expect, it } from 'vitest'
import { GALAXIES } from '../data/universe'
import { PLANET_RING_INNER, PLANET_RING_OUTER, ringBounds, visualFor } from './planets'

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

describe('planetary ring proportions', () => {
  it('uses a thin annular disk with consistent proportions for every ringed planet', () => {
    expect(PLANET_RING_INNER).toBeGreaterThan(1)
    expect(PLANET_RING_OUTER).toBeGreaterThan(PLANET_RING_INNER)
    expect(PLANET_RING_OUTER - PLANET_RING_INNER).toBeLessThan(1.1)
    for (const galaxy of GALAXIES) {
      for (const planet of galaxy.planets) {
        const radius = 0.2
        const [inner, outer] = ringBounds(radius)
        expect(inner).toBeCloseTo(radius * PLANET_RING_INNER)
        expect(outer).toBeCloseTo(radius * PLANET_RING_OUTER)
        expect(inner).toBeLessThan(outer)
      }
    }
  })
})

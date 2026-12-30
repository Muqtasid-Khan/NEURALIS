import { describe, expect, it } from 'vitest'
import { GALAXIES } from '../data/universe'
import { PLANET_RING_INNER, PLANET_RING_OUTER, ringBounds, visualFor } from './planets'
import { PLANET_KINDS, WEATHER_INDEX, environmentCoverage, environmentFor } from './environments'

describe('planet visual identities', () => {
  it('assigns a deterministic but distinct visual and animation signature to all 100 planets', () => {
    const planets = GALAXIES.flatMap((galaxy, gIndex) => galaxy.planets.map((planet, index) => ({
      id: planet.id,
      visual: visualFor(planet.id, gIndex, index),
    })))
    expect(planets).toHaveLength(100)
    const signatures = planets.map(({ visual }) => [
      visual.kind, visual.variant, visual.seed, visual.shape, visual.spin,
      visual.axis, visual.wobble, visual.wobbleRate, visual.phase,
      visual.ringed, visual.ringTilt, visual.tilt, visual.weather, visual.weatherLabel,
    ].join(':'))
    expect(new Set(signatures).size).toBe(100)
    expect(new Set(planets.map(({ visual }) => visual.seed)).size).toBe(100)
    expect(new Set(planets.map(({ visual }) => visual.shape)).size).toBeGreaterThan(1)
    expect(new Set(planets.map(({ visual }) => visual.kind))).toEqual(new Set(PLANET_KINDS))
  })

  it('returns the same identity for a planet on every render', () => {
    for (const [gIndex, galaxy] of GALAXIES.entries()) {
      for (const [index, planet] of galaxy.planets.entries()) {
        expect(visualFor(planet.id, gIndex, index)).toEqual(visualFor(planet.id, gIndex, index))
      }
    }
  })

  it('connects every topic to a meaningful surface kind and its curriculum weather', () => {
    const kinds = environmentCoverage()
    for (const kind of PLANET_KINDS) expect(kinds[kind], `no planet uses ${kind}`).toBeGreaterThan(0)
    const gi = GALAXIES.findIndex(g => g.id === 'mathematics')
    const math = GALAXIES[gi].planets
    const kindOf = (id: string) => environmentFor(id, gi, math.findIndex(p => p.id === id))
    expect(kindOf('optimization').kind).toBe('forge')
    expect(kindOf('gradient-descent').kind).toBe('forge')
    expect(kindOf('probability').kind).toBe('storm')
    expect(kindOf('linear-algebra').kind).toBe('crystal')
    expect(kindOf('eigen').kind).toBe('crystal')
    const vi = GALAXIES.findIndex(g => g.id === 'visualization')
    const neural = GALAXIES[vi].planets.findIndex(p => p.id === 'neural-net')
    expect(environmentFor('neural-net', vi, neural).kind).toBe('aurora')
    for (const galaxy of GALAXIES) for (const planet of galaxy.planets) {
      const env = environmentFor(planet.id, 0, 0)
      expect(env.weatherIndex).toBe(WEATHER_INDEX[env.weather])
      expect(env.weatherLabel.length).toBeGreaterThan(2)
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

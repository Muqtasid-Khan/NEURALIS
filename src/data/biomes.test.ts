import { describe, expect, it } from 'vitest'
import { BIOMES, PLANET_BIOMES, PLANET_KINDS, biomeCoverage, biomeFor, type BiomeId } from './biomes'
import { ATMOSPHERES } from './planetAtmospheres'
import { GALAXIES } from './universe'
import { environmentFor } from '../three/environments'
import { weatherSpec, settledMaterialFor } from '../components/planet/weather'

const planets = GALAXIES.flatMap(g => g.planets.map(p => ({ id: p.id, galaxy: g.id })))

describe('planetary biomes', () => {
  it('assigns a named biome to all 100 planets', () => {
    expect(planets).toHaveLength(100)
    for (const p of planets) expect(PLANET_BIOMES[p.id], p.id).toBeTruthy()
    expect(Object.keys(PLANET_BIOMES)).toHaveLength(100)
  })

  it('uses every biome at least once and keeps kinds consistent with the surface model', () => {
    const counts = biomeCoverage()
    for (const id of Object.keys(BIOMES) as BiomeId[]) expect(counts[id], id).toBeGreaterThan(0)
    for (const p of planets) {
      const b = BIOMES[PLANET_BIOMES[p.id]]
      expect(PLANET_KINDS).toContain(b.kind)
      const gi = GALAXIES.findIndex(g => g.id === p.galaxy)
      const idx = GALAXIES[gi].planets.findIndex(x => x.id === p.id)
      expect(environmentFor(p.id, gi, idx).kind).toBe(b.kind)
      expect(environmentFor(p.id, gi, idx).biome).toBe(b.id)
    }
  })

  it('gives every planet its own biome-derived weather, consistent with the atmosphere registry', () => {
    for (const p of planets) {
      const spec = weatherSpec(p.id)
      expect(spec, p.id).not.toBeNull()
      const b = BIOMES[spec!.biome]
      expect(spec!.family).toBe(b.weather)
      expect(ATMOSPHERES[p.id].family).toBe(b.weather)
      expect(spec!.label).toBe(ATMOSPHERES[p.id].label)
      expect(spec!.density).toBeGreaterThan(0)
      expect(settledMaterialFor(spec!.biome)).toBeTruthy()
    }
  })

  it('falls back deterministically for an unknown planet', () => {
    const b = biomeFor('not-a-planet', 'terran')
    expect(b.kind).toBe('terran')
    expect(BIOMES[b.id]).toBe(b)
    expect(weatherSpec('not-a-planet')).toBeNull()
  })
})

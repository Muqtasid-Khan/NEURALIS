import { describe, expect, it } from 'vitest'
import { GALAXIES, PLANET_COUNT, planetPath } from './universe'
import { GUIDES } from '../content/registry'
import { knowledgeForPlanet } from './planetKnowledge'
import { PLANET_BIOMES, BIOMES } from './biomes'
import { ATMOSPHERES } from './planetAtmospheres'
import { PLANET_SIGNATURES } from '../three/signatures/catalog'
import { weatherSpec } from '../components/planet/weather'
import { probeFor } from './conceptProbes'
import { buildPlanetUnits } from './planetCurriculum'
import { LABS } from '../pages/labs'

const planets = GALAXIES.flatMap(g => g.planets.map(p => ({ ...p, gid: g.id, galaxy: g })))

describe('desktop / mobile universe parity', () => {
  it('registers exactly 100 planets across 10 galaxies with unique ids and routes', () => {
    expect(GALAXIES).toHaveLength(10)
    expect(PLANET_COUNT).toBe(100)
    expect(planets).toHaveLength(100)
    expect(new Set(planets.map(p => p.id)).size).toBe(100)
    expect(new Set(planets.map(p => planetPath(p.gid, p.id))).size).toBe(100)
    expect(Object.keys(GUIDES)).toHaveLength(100)
  })

  it('gives every planet its full educational stack regardless of device', () => {
    for (const p of planets) {
      expect(GUIDES[p.id], `guide: ${p.id}`).toBeTruthy()
      expect(knowledgeForPlanet(p.galaxy, p), `knowledge: ${p.id}`).toBeTruthy()
      expect(PLANET_BIOMES[p.id], `biome: ${p.id}`).toBeTruthy()
      expect(BIOMES[PLANET_BIOMES[p.id]], `biome def: ${p.id}`).toBeTruthy()
      expect(ATMOSPHERES[p.id], `atmosphere: ${p.id}`).toBeTruthy()
      expect(PLANET_SIGNATURES[p.id], `signature: ${p.id}`).toBeTruthy()
      expect(weatherSpec(p.id), `weather: ${p.id}`).toBeTruthy()
      expect(buildPlanetUnits(p.galaxy, p).length, `units: ${p.id}`).toBeGreaterThan(0)
      if (p.lab) expect(LABS[p.lab], `lab ${p.lab} for ${p.id}`).toBeTruthy()
      else expect(probeFor(p.id), `probe: ${p.id}`).toBeTruthy()
    }
  })

  it('keeps the three planets added after the 97-planet snapshot fully wired', () => {
    for (const id of ['dactylovox', 'fmcg-demand', 'predictive-maintenance']) {
      const p = planets.find(x => x.id === id)
      expect(p, id).toBeTruthy()
      expect(p!.lab, id).toBeTruthy()
      expect(LABS[p!.lab!], `lab ${p!.lab}`).toBeTruthy()
      expect(GUIDES[id], `guide ${id}`).toBeTruthy()
    }
  })
})

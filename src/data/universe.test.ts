import { describe, it, expect } from 'vitest'
import { GALAXIES, PLANET_COUNT, orbitFor, planetPath, galaxyById } from './universe'
import { LABS } from '../pages/labs'
import { heartbeat, HOVER_SCALE } from '../three/heartbeat'

describe('universe data', () => {
  it('has the ten galaxies with the planet counts in the specification', () => {
    expect(GALAXIES.map(g => g.planets.length)).toEqual([11, 11, 12, 12, 10, 10, 10, 8, 8, 8])
    expect(PLANET_COUNT).toBe(100)
    expect(new Set(GALAXIES.map(g => g.id)).size).toBe(10)
  })
  it('has unique planet ids per galaxy, hence unique routes', () => {
    const paths = GALAXIES.flatMap(g => g.planets.map(p => planetPath(g.id, p.id)))
    expect(new Set(paths).size).toBe(paths.length)
  })
  it('only marks a planet as having a lab when that lab component exists', () => {
    for (const g of GALAXIES) for (const p of g.planets) {
      if (p.lab) { expect(LABS[p.lab], p.id).toBeTruthy(); expect(p.status).toBe('partial') } else expect(p.status).toBe('planned')
    }
    expect(Object.keys(LABS).length).toBe(54)
  })
  it('covers every existing lab exactly once across the universe', () => {
    const used = GALAXIES.flatMap(g => g.planets).map(p => p.lab).filter(Boolean).sort()
    expect(used).toEqual(Object.keys(LABS).sort())
  })
})

describe('orbits', () => {
  it('gives each planet a distinct, increasing radius and distinct speed/inclination', () => {
    for (const g of GALAXIES) {
      const o = g.planets.map((_, i) => orbitFor(i, g.planets.length))
      for (let i = 1; i < o.length; i++) expect(o[i].radius).toBeGreaterThan(o[i - 1].radius)
      expect(new Set(o.map(x => x.speed.toFixed(5))).size).toBe(o.length)
      expect(new Set(o.map(x => x.incl.toFixed(5))).size).toBe(o.length)
      expect(o.some(x => x.speed < 0) && o.some(x => x.speed > 0)).toBe(true)
    }
  })
})

describe('heartbeat envelope', () => {
  const samples = Array.from({ length: 1250 }, (_, i) => heartbeat(i / 1000))
  it('starts and ends near rest and repeats every period', () => {
    expect(Math.abs(heartbeat(0))).toBeLessThan(0.005); expect(Math.abs(heartbeat(1.24))).toBeLessThan(0.005)
    expect(heartbeat(0.3)).toBeCloseTo(heartbeat(0.3 + 1.25), 10)
  })
  it('is gentle: bounded expansion, mild contraction, total scale well under 1.35', () => {
    expect(Math.max(...samples)).toBeLessThan(0.12); expect(Math.min(...samples)).toBeGreaterThan(-0.04)
    expect(HOVER_SCALE + Math.max(...samples)).toBeLessThan(1.35)
  })
  it('has two distinct pulses separated by a contraction', () => {
    const peaks = samples.filter((v, i) => i > 0 && i < samples.length - 1 && v > samples[i - 1] && v >= samples[i + 1] && v > 0.02)
    expect(peaks.length).toBe(2); expect(Math.min(...samples)).toBeLessThan(-0.015)
  })
})

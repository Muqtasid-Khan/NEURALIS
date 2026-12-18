import { describe, expect, it } from 'vitest'
import { GALAXY_KINDS, GALAXY_RADIUS, galaxyKind, galaxyPlacement } from './layout'
describe('universe layout', () => {
  it('is deterministic', () => { expect(galaxyPlacement(4)).toEqual(galaxyPlacement(4)) })
  it('never lets two galaxy discs overlap', () => {
    for (let i = 0; i < 10; i++) for (let j = i + 1; j < 10; j++) {
      const a = galaxyPlacement(i), b = galaxyPlacement(j)
      const d = Math.hypot(a.pos[0] - b.pos[0], a.pos[1] - b.pos[1], a.pos[2] - b.pos[2])
      expect(d, `galaxies ${i} and ${j}`).toBeGreaterThan((a.scale + b.scale) * GALAXY_RADIUS)
    }
  })
  it('gives every galaxy its own structure (no repeated model)', () => {
    expect(new Set(GALAXY_KINDS).size).toBe(10)
    expect(Array.from({ length: 10 }, (_, i) => galaxyKind(i))).toEqual(GALAXY_KINDS)
  })
})

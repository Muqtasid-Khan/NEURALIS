// Pure, deterministic layout and structure parameters for the universe (no three.js import so it is unit-testable).
export const GALAXY_RADIUS = 2.0
export interface Placement { pos: [number, number, number]; scale: number; tilt: number; roll: number; spin: number }
export function galaxyPlacement(i: number): Placement {
  const a = i * 2.39996323, rad = 7 + ((i * 5) % 7) * 1.5   // golden-angle spread, varied distance
  return {
    pos: [Math.cos(a) * rad, Math.sin(i * 2.1) * 3.2 + ((i % 3) - 1) * 1.2, Math.sin(a) * rad],
    scale: 0.85 + ((i * 7) % 5) * 0.12, tilt: 0.4 + (i % 4) * 0.35, roll: 0.2 * i, spin: (i % 2 ? -1 : 1) * (0.08 + (i % 5) * 0.035),
  }
}
/** Ten structurally different astronomical objects, one per galaxy (index = order in data/universe.ts). */
export type GalaxyKind = 'grand-spiral' | 'barred' | 'elliptical' | 'ring' | 'nebula' | 'lorenz' | 'collision' | 'globular' | 'lattice' | 'polar-ring'
export const GALAXY_KINDS: GalaxyKind[] = ['barred', 'elliptical', 'grand-spiral', 'ring', 'nebula', 'lorenz', 'collision', 'globular', 'lattice', 'polar-ring']
export const galaxyKind = (i: number): GalaxyKind => GALAXY_KINDS[i % GALAXY_KINDS.length]
/** Size (in sprite units) of the luminous core glow per kind; 0 = none. */
export const CORE_SIZE: Record<GalaxyKind, number> = { 'grand-spiral': 9, barred: 8, elliptical: 15, ring: 5, nebula: 0, lorenz: 3, collision: 6, globular: 13, lattice: 9, 'polar-ring': 7 }
export const GALAXY_POINTS = { full: 5200, low: 3000 }

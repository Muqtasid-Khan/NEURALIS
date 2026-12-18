// Pure, deterministic layout and shape parameters for the universe (no three.js import so it is unit-testable).
export const GALAXY_RADIUS = 2.0
export interface Placement { pos: [number, number, number]; scale: number; tilt: number; roll: number; spin: number }
export function galaxyPlacement(i: number): Placement {
  const a = i * 2.39996323, rad = 7 + ((i * 5) % 7) * 1.5   // golden-angle spread, varied distance
  return {
    pos: [Math.cos(a) * rad, Math.sin(i * 2.1) * 3.2 + ((i % 3) - 1) * 1.2, Math.sin(a) * rad],
    scale: 0.85 + ((i * 7) % 5) * 0.12, tilt: 0.4 + (i % 4) * 0.35, roll: 0.2 * i, spin: (i % 2 ? -1 : 1) * (0.08 + (i % 5) * 0.035),
  }
}
export interface Shape { arms: number; twist: number; thickness: number; bulge: number; count: number }
const ARMS = [2, 3, 4, 2, 3, 2, 4, 3, 2, 3]
export function galaxyShape(i: number): Shape {
  return { arms: ARMS[i % ARMS.length], twist: 1.1 + ((i * 37) % 10) / 10 * 1.5, thickness: 0.05 + ((i * 13) % 5) * 0.02, bulge: 0.18 + ((i * 3) % 4) * 0.05, count: 6000 }
}

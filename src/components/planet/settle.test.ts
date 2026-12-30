import { expect, it } from 'vitest'
import { bank, deposit, sweep, materialFor } from './settle'
import { ATMOSPHERES } from '../../data/planetAtmospheres'
import { GALAXIES } from '../../data/universe'
it('gives all 100 planets a settling material', () => { const ids = GALAXIES.flatMap(g => g.planets.map(p => p.id)); expect(ids).toHaveLength(100); for (const id of ids) expect(materialFor(ATMOSPHERES[id].family)).toBeTruthy() })
it('piles up to a cap and can be swept away', () => { const b = bank(400); for (let i = 0; i < 100; i++) deposit(b, 10, 3, 12); expect(Math.max(...b)).toBe(12); deposit(b, 0, 3, 12); deposit(b, b.length - 1, 3, 12); expect(sweep(b, 84, 38)).toBeGreaterThan(0); expect(b[10]).toBeLessThan(1); expect(sweep(bank(400), 50, 38)).toBe(0) })

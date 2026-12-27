import { expect, it } from 'vitest'
import { CASES, optimum, simplex, vertices } from './lp'
import { rng } from './core'
it('solves the textbook product mix in three pivots', () => { const s = simplex(CASES[0].lp); expect(s.status).toBe('optimal'); expect(s.x).toEqual([2, 6]); expect(s.z).toBeCloseTo(36, 9); expect(s.steps).toHaveLength(4) })
it('recognises every case', () => expect(CASES.map(c => optimum(c.lp).status)).toEqual(['optimal', 'multiple optima', 'optimal', 'unbounded', 'infeasible']))
it('refuses a negative right-hand side', () => expect(() => simplex(CASES[4].lp)).toThrow(RangeError))
it('agrees with corner enumeration on 300 random problems', () => { const g = rng(3), n = () => Math.floor(g() * 9) + 1; for (let k = 0; k < 300; k++) { const lp = { c: [n(), n()], A: [[n(), n()], [n(), n()], [n(), n()]], b: [n(), n(), n()] }; expect(simplex(lp).z).toBeCloseTo(Math.max(...vertices(lp).map(p => lp.c[0] * p[0] + lp.c[1] * p[1])), 7) } })
it('matches the final tableau printed in the guide', () => { const rows = simplex(CASES[0].lp).steps[3].rows, want = [[1, 0, 0, -1 / 3, 1 / 3, 2], [0, 0, 1, 1 / 3, -1 / 3, 2], [0, 1, 0, 0.5, 0, 6], [0, 0, 0, 1.5, 1, 36]]; rows.forEach((r, i) => r.forEach((v, j) => expect(v).toBeCloseTo(want[i][j], 9))) })

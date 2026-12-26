import { expect, it } from 'vitest'
import { LABS_SPEC, eigen } from './explore'
import { audit } from '../content/audit'
import { GUIDES } from '../content/registry'
const ids = Object.keys(LABS_SPEC)
const run = (id: string, ...v: number[]) => Object.fromEntries(LABS_SPEC[id].run(v).stats)
it('every control extreme gives finite output', () => { for (const id of ids) { const c = LABS_SPEC[id].controls, base = c.map(x => (x.length === 5 ? x[4] : 0)); c.forEach((x, i) => { for (const n of x.length === 5 ? [x[1], x[2]] : x[1].map((_, k) => k)) { const d = LABS_SPEC[id].run(base.map((b, j) => (j === i ? n : b))); expect([...d.dots, ...d.cells, ...d.lines.flat()].flat().every(Number.isFinite), `${id} ${x[0]} ${n}`).toBe(true); expect(JSON.stringify(d.stats)).not.toMatch(/NaN|Infinity/) } }) } })
it('known values', () => {
  expect(run('geometry-lab', 3, 2, 90)['dot product']).toBe('0')
  expect(run('gd-sim', 4, 0.25, 1)['final loss']).toBe('4.5')
  expect(run('gd-sim', 4, 0.6, 5).behaviour).toBe('diverges')
  expect(Number(run('regression-surface', 1, 0.5, 0).RMSE)).toBe(0)
  expect(run('decision-boundary', 1, 1, 2, 3)['training accuracy']).toBe('1')
  const d = run('dimred-viz', 0, 0.3); expect(d['variance kept']).toBe(d['PCA maximum'])
  eigen([[2, 1], [1, 2]]).forEach((e, i) => expect(e.value).toBeCloseTo([3, 1][i], 8))
})
it('guides pass the audit', async () => { expect(ids).toHaveLength(9); for (const id of ids) expect(audit((await GUIDES[id].en()).default, true).problems).toEqual([]) })

import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import { churnModel, breakEven, customers, cloud, project, scoreMap, windowAt, COLS, ROWS } from './apps3'
import { sigmoid } from './more'
import { audit } from '../content/audit'
import { GUIDES } from '../content/registry'
import { ChurnLab, DimRedLab, FaceDemoLab } from '../pages/AppLabs3'
it('churn model ranks held-out risk and applies costs', () => { const m = churnModel(); expect(m.auc).toBeGreaterThan(0.75); expect(m.prob([2, 8, 110])).toBeGreaterThan(m.prob([70, 0, 30])); expect(customers(5, 1)).toEqual(customers(5, 1)); expect(sigmoid(-0.5)).toBeCloseTo(0.377541, 6); expect(breakEven(10, 100, 0.5)).toBe(0.2); expect(breakEven(0, 1, 1)).toBe(0); for (const a of [[-1, 1, 1], [1, 0, 1], [1, 1, 0], [1, 1, 2]] as const) expect(() => breakEven(a[0], a[1], a[2])).toThrow(RangeError) })
it('projection matches the worked example and edges', () => { const X = [[-2, -1], [-1, -2], [1, 2], [2, 1]]; expect(project(X, 0).share).toBeCloseTo(0.5, 12); expect(project(X, 45).share).toBeCloseTo(0.9, 12); expect(project(X, 0).error).toBeCloseTo(10 / 3, 12); const ring = cloud('ring', 0, 1); for (const a of [0, 60, 135]) expect(project(ring, a).share).toBeLessThanOrEqual(project(ring, a).best + 1e-12); expect(project([[1, 1], [1, 1]], 0).share).toBeNaN() })
it('scanner indexes every window', () => { expect([COLS, ROWS]).toEqual([33, 17]); expect(windowAt(135)).toEqual({ x: 3, y: 4 }); expect(windowAt(560)).toEqual({ x: 32, y: 16 }); expect(scoreMap(0).scores[135]).toBeCloseTo(0.825, 12); for (const i of [-1, 561, 1.5]) expect(() => windowAt(i)).toThrow(RangeError) })
it('audits the guides and renders the labs', async () => { for (const id of ['churn', 'dimred-studio', 'face-demo']) expect(audit((await GUIDES[id].en()).default, true).problems).toEqual([]); for (const L of [ChurnLab, DimRedLab, FaceDemoLab]) expect(renderToStaticMarkup(<L />)).not.toContain('NaN') })

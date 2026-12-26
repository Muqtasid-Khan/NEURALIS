import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import { houses, houseModel, CORPUS, textNB, rows, impute, confusion, auc } from './apps2'
import { audit } from '../content/audit'
import { GUIDES } from '../content/registry'
import { HouseLab, TextLab, EvalLab } from '../pages/AppLabs2'
it('house model recovers the rule without noise', () => { const m = houseModel(0); [40, 1.2, 15, -0.8].forEach((v, i) => expect(m.w[i]).toBeCloseTo(v, 6)); expect(m.e.rmse).toBeCloseTo(0, 6); expect(houses(5, 10, 1)).toEqual(houses(5, 10, 1)) })
it('text classifier matches the worked example and handles edges', () => { const d: [0 | 1, string][] = [[1, 'free win free'], [0, 'meet noon']]; expect(textNB(d, 'FREE!').spam).toBeCloseTo(0.72, 12); expect(textNB(d, '').spam).toBe(0.5); expect(textNB(CORPUS, 'zzz').spam).toBe(0.5); expect(textNB(CORPUS, 'free '.repeat(5000)).spam).toBeCloseTo(1, 12); expect(() => textNB(d, 'a', 0)).toThrow(RangeError); expect(() => textNB([d[0]], 'a')).toThrow(RangeError) })
it('imputes from training rows only', () => { const r = impute([{ x: 1, y: 0 }, { x: 3, y: 1 }], [{ x: null, y: 1 }, { x: 100, y: 0 }]); expect([r.fill, r.scores]).toEqual([2, [2, 100]]); expect(() => impute([{ x: null, y: 0 }], [])).toThrow(RangeError); expect(rows(0.1, 0, 1).some(q => q.x === null)).toBe(false) })
it('computes metrics and AUC', () => { const y = [1, 1, 0, 0], s = [0.9, 0.4, 0.4, 0.1]; expect(confusion(s, y, 0.5)).toMatchObject({ tp: 1, fp: 0, fn: 1, tn: 2, precision: 1, recall: 0.5 }); expect(confusion(s, y, 2).precision).toBeNaN(); expect(auc(s, y)).toBe(0.875); expect(() => auc([1], [1])).toThrow(RangeError) })
it('audits the guides and renders the labs', async () => { for (const id of ['house-price', 'text-classifier', 'eval-workbench']) expect(audit((await GUIDES[id].en()).default, true).problems).toEqual([]); for (const L of [HouseLab, TextLab, EvalLab]) expect(renderToStaticMarkup(<L />)).not.toContain('NaN') })

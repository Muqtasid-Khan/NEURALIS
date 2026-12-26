import { expect, it } from 'vitest'
import { scene, faceScore, iou, detect, students, fitLinear, predict, errors, segment } from './apps'
import { audit } from '../content/audit'
import { GUIDES } from '../content/registry'
import { LABS } from '../pages/labs'
import { GALAXIES } from '../data/universe'
it('face detector matches the worked values', () => { const img = scene(0, 1); expect(faceScore(img, 3, 4)).toBeCloseTo(0.825, 12); expect(faceScore(img, 30, 4)).toBeCloseTo(0.4, 12); expect(iou({ x: 0, y: 0, score: 0 }, { x: 2, y: 0, score: 0 })).toBeCloseTo(0.6, 12); expect(detect(img, 0.7).kept.map(b => [b.x, b.y]).sort((a, b) => a[0] - b[0])).toEqual([[3, 4], [18, 12]]); expect(detect(img, 0.3).candidates).toBeGreaterThan(detect(img, 0.7).candidates) })
it('regression recovers the generating rule without noise', () => { const d = students(40, 0, 2), w = fitLinear(d.map(s => s.x), d.map(s => s.y)); [5, 3, 0.2, 0.45].forEach((v, i) => expect(w[i]).toBeCloseTo(v, 8)); expect(predict(w, [5, 80, 60])).toBeCloseTo(63, 8); const e = errors([60, 70, 80], [62, 69, 75]); expect([e.mae, e.rmse, e.r2]).toEqual([8 / 3, Math.sqrt(10), 0.85]); expect(() => fitLinear([[1], [1]], [1, 2])).toThrow(RangeError) })
it('segmentation is seeded and assigns centroids to themselves', () => { for (let k = 2; k <= 5; k++) { const m = segment(k, 1, 2); expect(m.cents).toHaveLength(k); expect(m.raw).toEqual(segment(k, 1, 2).raw); m.cents.forEach((c, i) => expect(m.assign(c)).toBe(i)) } })
it('batch 7 guides pass the audit and have labs', async () => { const all = GALAXIES.flatMap(g => g.planets); for (const id of ['face-detection', 'student-performance', 'customer-segmentation']) { expect(LABS[all.find(p => p.id === id)!.lab!]).toBeTypeOf('function'); const m = audit((await GUIDES[id].en()).default, true); expect(m.problems).toEqual([]); expect(m.charts).toBe(1) } })

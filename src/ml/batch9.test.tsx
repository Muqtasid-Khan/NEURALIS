import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import { boxStats, histogram, project3d, descentFrames, kmeansFrames, player, forward } from './viz'
import { audit } from '../content/audit'
import { GUIDES } from '../content/registry'
import { Viz2dLab, Viz3dLab, AnimationLab, NeuralLab } from '../components/labs/VizLabs'
it('plot statistics', () => { expect(boxStats([1, 2, 3, 4, 100])).toEqual({ q1: 2, median: 3, q3: 4, mean: 22, outliers: [100] }); expect(histogram([0, 1, 2, 3], 2)).toEqual([2, 2]); expect(histogram([5, 5], 3)).toEqual([2, 0, 0]); expect(() => histogram([], 2)).toThrow(RangeError); expect(() => histogram([1], 0)).toThrow(RangeError) })
it('3D projection', () => { const q = project3d([1, 0, 0], 90, 0); expect(q.x).toBeCloseTo(0, 12); expect(q.depth).toBeCloseTo(-1, 12); expect(project3d([1, 1, 0], 0, 0).x).toBe(1) })
it('animation frames and state', () => { expect(descentFrames(0.1)[2].marks[0][0]).toBeCloseTo(1.08, 12); expect(kmeansFrames(2).length).toBeGreaterThan(1); let s = player({ i: 0, playing: false }, 'tick', 3); expect(s.i).toBe(0); s = player(player(s, 'play', 3), 'tick', 3); expect(s).toEqual({ i: 1, playing: true }); s = player(s, 'tick', 3); expect(s).toEqual({ i: 2, playing: false }); expect(player(s, 'step', 3).i).toBe(2); expect(player(s, 'play', 3).i).toBe(0); expect(player(s, 'reset', 3)).toEqual({ i: 0, playing: false }); expect(player(s, 'play', 1).playing).toBe(false) })
it('forward pass', () => { const n = forward([1, 2], 0.5, 'relu'); expect(n.logit).toBeCloseTo(-1.6, 12); expect(n.output).toBeCloseTo(0.167982, 6); expect(forward([0, 0], 0.5, 'tanh').h[1]).toBe(0) })
it('guides and labs', async () => { for (const id of ['viz-2d', 'viz-3d', 'animation-lab', 'neural-net']) expect(audit((await GUIDES[id].en()).default, true).problems).toEqual([]); for (const L of [Viz2dLab, Viz3dLab, AnimationLab, NeuralLab]) expect(renderToStaticMarkup(<L />)).not.toContain('NaN') })

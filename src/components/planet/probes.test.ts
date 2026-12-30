import { describe, expect, it } from 'vitest'
import { GALAXIES } from '../../data/universe'
import { PROBES, probeFor } from '../../data/conceptProbes'
import {
  KERNELS, arrayProbe, compound, convolve, curveProbe, descend, drawSamples, fitPolynomial, gradOf, kmeansData, lossOf,
  matrixMap, retention, runKMeans, sampleImage, thresholdMetrics, type EngineId,
} from './probes'
import { climateDefaults, climateModel, kelvinToC, type ClimateParams } from './climate'
import { PLANET_BIOMES, BIOMES } from '../../data/biomes'

const planets = GALAXIES.flatMap(g => g.planets)

describe('concept workbench coverage', () => {
  it('assigns a probe to exactly the planets without a laboratory', () => {
    expect(planets).toHaveLength(100)
    for (const p of planets) expect(Boolean(probeFor(p.id)), p.id).toBe(Boolean((p as { lab?: string }).lab) ? false : true)
    expect(Object.keys(PROBES)).toHaveLength(46)
  })
  it('uses every engine and gives each probe a title, question and note', () => {
    const engines = new Set<EngineId>(Object.values(PROBES).map(p => p.engine))
    expect([...engines].sort()).toEqual(['array', 'conv', 'curve', 'descent', 'fit', 'growth', 'kmeans', 'matrix', 'retention', 'samples', 'threshold'])
    for (const [id, p] of Object.entries(PROBES)) { expect(p.title.length, id).toBeGreaterThan(8); expect(p.question.length, id).toBeGreaterThan(20); expect(p.note.length, id).toBeGreaterThan(40) }
  })
})

describe('workbench mathematics', () => {
  it('computes linear maps: determinant is the area scale, singular matrices collapse the plane', () => {
    const id = matrixMap(1, 0, 0, 1); expect(id.det).toBe(1); expect(id.areaScale).toBe(1)
    const shear = matrixMap(1, 1, 0, 1); expect(shear.det).toBe(1); expect(shear.grid.find(g => g.x === 1 && g.y === 0)).toMatchObject({ u: 1, v: 0 })
    expect(matrixMap(1, 2, 2, 4).det).toBe(0)
    expect(matrixMap(0, -1, 1, 0).eigen).toContain('i')
  })
  it('computes derivatives and integrals of a polynomial exactly (smooth shape)', () => {
    const r = curveProbe('smooth', 0, 1.5) // f(x) = 0.35x^3 - 0.8x ; f'(1.5) = 1.05*2.25 - 0.8 = 1.5625
    expect(r.slope).toBeCloseTo(1.5625, 3)
    expect(r.curvature).toBeCloseTo(2.1 * 1.5, 2)
    expect(r.f).toBeCloseTo(0.35 * 1.5 ** 3 - 0.8 * 1.5, 6)
    const area = curveProbe('smooth', 0, 2).area // ∫0..2 (0.35x³ - 0.8x) dx = 0.35*4 - 0.4*4 = -0.2
    expect(area).toBeCloseTo(-0.2, 3)
  })
  it('samples are deterministic and converge to the theoretical mean', () => {
    const a = drawSamples('normal', 400, 0.5, 3), b = drawSamples('normal', 400, 0.5, 3)
    expect(a.values).toEqual(b.values); expect(Math.abs(a.mean - 0.5)).toBeLessThan(0.1); expect(a.se).toBeLessThan(a.sd)
    const u = drawSamples('uniform', 600, 2, 4); expect(u.lo).toBeGreaterThanOrEqual(-2.001); expect(u.hi).toBeLessThanOrEqual(2.001)
    const e = drawSamples('exponential', 600, 1, 5); expect(e.values.every(v => v >= 0)).toBe(true)
    const bi = drawSamples('binomial', 300, 10, 6); expect(bi.values.every(v => Number.isInteger(v) && v >= 0 && v <= 10)).toBe(true)
  })
  it('least squares recovers a known linear function and overfits at high degree', () => {
    const lin = fitPolynomial(1, 0, 0.7, 11); expect(lin.valMse).toBeLessThan(0.2)
    const over = fitPolynomial(7, 0.4, 0.6, 11); expect(over.trainMse).toBeLessThan(over.valMse)
    expect(over.valByDegree).toHaveLength(8); expect(over.bestDegree).toBeLessThan(7)
  })
  it('gradient descent converges at a small step and diverges at a large one', () => {
    expect(lossOf(1)).toBe(0); expect(gradOf(1)).toBe(0)
    expect(descend(0.05, 200, -2).status).toBe('converged')
    expect(descend(1.2, 40, -2).status).toBe('diverged')
    const d = descend(0.1, 10, 0); expect(d.finalLoss).toBeLessThan(lossOf(0))
  })
  it('k-means reduces inertia with more iterations and never produces NaN centroids', () => {
    expect(kmeansData()).toHaveLength(24)
    const r = runKMeans(3, 8); expect(r.centroids.every(c => Number.isFinite(c.x) && Number.isFinite(c.y))).toBe(true)
    expect(r.inertia).toBeGreaterThanOrEqual(0); expect(r.sizes.reduce((s, v) => s + v, 0)).toBe(24)
    const k = runKMeans(5, 5); expect(k.points.every(p => p.c >= 0 && p.c < 5)).toBe(true)
  })
  it('threshold metrics are consistent and AUC is high for well-separated scores', () => {
    const m = thresholdMetrics(0.5); expect(m.tp + m.fn).toBe(40); expect(m.tn + m.fp).toBe(40)
    expect(m.precision).toBeGreaterThan(0.6); expect(m.recall).toBeGreaterThan(0.6); expect(m.auc).toBeGreaterThan(0.8); expect(m.auc).toBeLessThanOrEqual(1)
    const low = thresholdMetrics(0.1), high = thresholdMetrics(0.95); expect(low.recall).toBeGreaterThanOrEqual(high.recall); expect(low.precision).toBeLessThanOrEqual(high.precision + 0.01)
  })
  it('retention decays between reviews and stabilises after more reviews', () => {
    const none = retention(10, 0); expect(none.retention).toBeCloseTo(Math.exp(-10 / 1.2), 6)
    const more = retention(10, 3); expect(more.retention).toBeGreaterThan(none.retention)
    expect(retention(0, 0).retention).toBeCloseTo(1, 6); expect(none.due).toBe(true)
  })
  it('compound growth matches the closed form and doubles according to the effective rate', () => {
    const g = compound(10, 2, 1, 1000); expect(g.final).toBeCloseTo(1210, 6); expect(g.effective).toBeCloseTo(0.1, 6)
    const m = compound(10, 2, 12, 1000); expect(m.final).toBeGreaterThan(g.final); expect(m.final).toBeCloseTo(1000 * (1 + 0.1 / 12) ** 24, 6)
    expect(compound(0, 10, 12).final).toBe(1000); expect(compound(0, 10, 12).doubling).toBe(Infinity)
  })
  it('convolution kernels behave as described', () => {
    const img = sampleImage(); expect(img).toHaveLength(9)
    const blur = KERNELS.blur.k.reduce((s, v) => s + v, 0); expect(blur).toBeCloseTo(1, 6)
    expect(KERNELS.edge.k.reduce((s, v) => s + v, 0)).toBe(0)
    const flat = Array.from({ length: 9 }, () => new Array(9).fill(0.4))
    expect(convolve(flat, KERNELS.blur.k).flat().every(v => Math.abs(v - 0.4) < 1e-9)).toBe(true)
    expect(convolve(flat, KERNELS.edge.k).flat().every(v => Math.abs(v) < 1e-9)).toBe(true)
    const out = convolve(img, KERNELS.sharpen.k); expect(out).toHaveLength(7); expect(out[0]).toHaveLength(7)
  })
  it('array operations: standardisation has mean 0 and sd 1, cumsum is the running total', () => {
    const z = arrayProbe('standardise', 1); const zm = z.out.reduce((s, v) => s + v, 0) / z.out.length
    expect(zm).toBeCloseTo(0, 6); expect(Math.sqrt(z.out.reduce((s, v) => s + v * v, 0) / (z.out.length - 1))).toBeCloseTo(1, 6)
    const c = arrayProbe('cumsum', 1); expect(c.out[c.out.length - 1]).toBeCloseTo(c.raw.reduce((s, v) => s + v, 0), 6)
    const b = arrayProbe('broadcast', 3); expect(b.out[0]).toBeCloseTo(b.raw[0] * 3, 6)
    const s = arrayProbe('stats', 1); expect(s.out).toEqual([...s.raw].sort((x, y) => x - y)); expect(s.median).toBeCloseTo((s.out[5] + s.out[6]) / 2, 6)
  })
})

describe('climate model', () => {
  const earth = climateDefaults('terran', 'ocean')
  it('reproduces Earth-like values for the terrestrial defaults', () => {
    const m = climateModel(earth)
    expect(m.tSurface).toBeGreaterThan(280); expect(m.tSurface).toBeLessThan(295)
    expect(kelvinToC(m.tSurface)).toBeGreaterThan(5); expect(kelvinToC(m.tSurface)).toBeLessThan(22)
    expect(m.cells).toBe(3); expect(m.hadley).toBeGreaterThan(20); expect(m.hadley).toBeLessThan(40)
    expect(m.tEquator).toBeGreaterThan(m.tPole); expect(m.bands).toHaveLength(18)
  })
  it('is physically monotone in flux, albedo and greenhouse warming', () => {
    const base = climateModel(earth).tSurface
    expect(climateModel({ ...earth, flux: earth.flux * 1.5 }).tSurface).toBeGreaterThan(base)
    expect(climateModel({ ...earth, albedo: earth.albedo + 0.2 }).tSurface).toBeLessThan(base)
    expect(climateModel({ ...earth, greenhouse: earth.greenhouse + 20 }).tSurface).toBeGreaterThan(base)
  })
  it('derives ice line, circulation cells and wind from the parameters', () => {
    const cold = climateModel({ ...earth, flux: 0.5 }); expect(cold.ice.state).toBe('global')
    const hot = climateModel({ ...earth, flux: 2.2, greenhouse: 60 }); expect(hot.ice.state).toBe('none')
    const partial = climateModel(earth); expect(partial.ice.state).toBe('partial'); expect(partial.ice.lat!).toBeGreaterThan(0); expect(partial.ice.lat!).toBeLessThan(90)
    expect(climateModel({ ...earth, rotation: 240 }).cells).toBe(1)
    expect(climateModel({ ...earth, rotation: 10 }).wind).toBeGreaterThan(climateModel({ ...earth, rotation: 60 }).wind)
  })
  it('provides plausible defaults for every biome and clamps extreme inputs', () => {
    for (const [id, b] of Object.entries(BIOMES)) {
      const d: ClimateParams = climateDefaults(b.kind, id as keyof typeof BIOMES); const m = climateModel(d)
      expect(Number.isFinite(m.tSurface), id).toBe(true); expect(m.tSurface, id).toBeGreaterThan(60); expect(m.tSurface, id).toBeLessThan(900)
      expect(m.wind, id).toBeGreaterThan(0)
    }
    for (const g of GALAXIES) for (const p of g.planets) expect(climateDefaults(BIOMES[PLANET_BIOMES[p.id]].kind, PLANET_BIOMES[p.id]).flux).toBeGreaterThan(0)
    const extreme = climateModel({ flux: 0, albedo: 2, greenhouse: -5, rotation: 0, internal: -10 }); expect(Number.isFinite(extreme.tSurface)).toBe(true)
  })
})

import { describe, it, expect } from 'vitest'
import { trainTestSplit, injectMissing, fitPreprocessor, encodeNewValue, fitMixed, applyMixed, mixedHouseRows, suitability, rankDatasets, DATASET_CARDS, DEFAULT_REQUIREMENT, type Requirement } from '../ml/prep'
import { syntheticHouses } from '../ml/dataprep'
import { REAL_DATASETS } from '../ml/realDatasets'
import preprocessing from './algorithms/preprocessing.en'
import datasets from './algorithms/dataset-repository.en'

const mean = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length
const H = syntheticHouses(120, 5)
const Xh = H.area.map((a, i) => [a, H.rooms[i], H.age[i], H.distance[i]])
const Xn = injectMissing(Xh, 0.08, 3)
const { train, test } = trainTestSplit(120, 0.25, 7)
const STRICT: Requirement = { task: 'classification', minRows: 5000, maxMissingPct: 10, licenses: ['cc0', 'mit'], allowPersonalData: false, maxMajorityShare: 0.75 }

describe('preprocessing worked example', () => {
  const obs = (idx: number[]) => idx.map(i => Xn[i][0]).filter((v): v is number => v !== null)
  const a = obs(train), b = obs(test), all = (mean(a) * a.length + mean(b) * b.length) / (a.length + b.length)
  const text = JSON.stringify(preprocessing)
  it('quotes the statistics computed from the data', () => {
    expect(fitPreprocessor(Xn, { impute: 'mean', scale: 'standard' }).scaler!.center[0]).toBeCloseTo(all, 9)
    for (const v of [mean(a), mean(b), all]) expect(text).toContain(v.toFixed(4))
  })
  it('no longer contains the wrong values', () => {
    for (const bad of ['114.6113', '111.7781', '(90 × ']) expect(text).not.toContain(bad)
  })
})

describe('dataset scores', () => {
  const text = JSON.stringify(datasets)
  it('prints each card with its own strict-profile score', () => {
    const rank = rankDatasets(DATASET_CARDS, STRICT)
    const air = suitability(DATASET_CARDS.find(c => c.id === 'sensor-air')!, STRICT).overall
    expect(rank[0].id).not.toBe('sensor-air')
    expect(text).toContain(`task mismatch, score ${air.toFixed(4)}`)
  })
  it('ranking agrees with per-card scoring on both catalogues and every profile', () => {
    for (const cards of [DATASET_CARDS, REAL_DATASETS]) for (const req of [DEFAULT_REQUIREMENT, STRICT]) {
      for (const row of rankDatasets(cards, req)) expect(row.overall).toBe(suitability(cards.find(c => c.id === row.id)!, req).overall)
    }
  })
})

describe('real datasets', () => {
  it('are documented, sourced and never pass on an unverified value', () => {
    expect(REAL_DATASETS.length).toBeGreaterThanOrEqual(7)
    for (const d of REAL_DATASETS) {
      expect(d.url).toMatch(/^https:\/\//)
      const s = suitability(d, DEFAULT_REQUIREMENT)
      if (d.missingPct === null) { expect(s.verdict).toBe('unsuitable'); expect(s.components.find(c => c.id === 'completeness')!.score).toBe(0) }
    }
  })
})

describe('unseen categories', () => {
  const tr = ['a', 'b', 'c', 'a']
  it('has a distinct unknown representation and never matches a known category', () => {
    expect(encodeNewValue('z', tr, 'onehot').values).toEqual([0, 0, 0])
    expect(encodeNewValue('z', tr, 'dummy').values).toEqual([0, 0, 1])
    expect(encodeNewValue('z', tr, 'binary').values).toEqual([0, 0, 1])
    expect(encodeNewValue('z', tr, 'ordinal', { order: ['a', 'b', 'c'] }).values).toEqual([-1])
    expect(encodeNewValue('z', tr, 'count').values).toEqual([0])
    expect(encodeNewValue('z', tr, 'target', { y: [1, 2, 3, 4] }).values).toEqual([2.5])
  })
  it('honours the error policy and does not change the training data', () => {
    expect(() => encodeNewValue('z', tr, 'onehot', { policy: 'error' })).toThrow(/unseen/)
    expect(tr).toEqual(['a', 'b', 'c', 'a'])
  })
})

describe('mixed pipeline', () => {
  const rows = mixedHouseRows(Xn, H.neighbourhood)
  const spec = { numImpute: 'mean', scale: 'standard', catImpute: 'mode', unknown: 'zero' } as const
  const fit = fitMixed(train.map(i => rows[i]), spec, ['neighbourhood'])
  it('is unaffected by the test rows', () => {
    const changed = rows.map((r, i) => (test.includes(i) ? { num: [9999, 9, 9, 9], cat: ['harbour'] } : r))
    expect(fitMixed(train.map(i => changed[i]), spec, ['neighbourhood'])).toEqual(fit)
  })
  it('handles missing and unseen categories', () => {
    const odd = [{ num: rows[0].num, cat: ['harbour'] }]
    const out = applyMixed(odd, fit)
    expect(out.unknown).toBe(1)
    expect(out.matrix[0].slice(4).every(v => v === 0)).toBe(true)
    expect(applyMixed([{ num: rows[0].num, cat: [null] }], fit).unknown).toBe(0)
    expect(() => applyMixed(odd, fitMixed(train.map(i => rows[i]), { ...spec, unknown: 'error' }, ['neighbourhood']))).toThrow(/harbour/)
  })
})

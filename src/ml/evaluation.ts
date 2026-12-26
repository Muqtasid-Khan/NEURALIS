import { rng } from './core'
import type { Data } from './core'
import { confusion } from './apps2'

/** Candidate thresholds for validation-based selection; the same grid as the lab sliders. */
export const THRESHOLD_GRID = Array.from({ length: 19 }, (_, i) => Number(((i + 1) * 0.05).toFixed(2)))

/**
 * Deterministic three-way split. Indices are shuffled with the seeded generator, then assigned
 * test first, validation next and training last, so the three sets are disjoint and their sizes
 * are deterministic. Fractions must leave at least one row in each set.
 */
export function split3(d: Data, valFrac: number, testFrac: number, seed: number) {
  if (
    !d || typeof d !== 'object' || Array.isArray(d) ||
    !Array.isArray(d.X) || !Array.isArray(d.y) || !d.X.length || d.X.length !== d.y.length
  ) throw new RangeError('split3 needs non-empty matching features and labels')
  if (
    !Number.isFinite(valFrac) || !Number.isFinite(testFrac) || valFrac < 0 || testFrac < 0 ||
    valFrac + testFrac >= 1
  ) throw new RangeError('split3 needs non-negative fractions whose sum is below 1')
  const r = rng(seed), idx = d.X.map((_, i) => i)
  for (let i = idx.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]] }
  const nt = Math.round(d.X.length * testFrac), nv = Math.round(d.X.length * valFrac)
  if (nt < 1 || nv < 1 || d.X.length - nt - nv < 1) throw new RangeError('split3 needs non-empty training, validation and test sets')
  const pick = (ids: number[]) => ({ X: ids.map(i => d.X[i]), y: ids.map(i => d.y[i]) })
  return { train: pick(idx.slice(nt + nv)), val: pick(idx.slice(nt, nt + nv)), test: pick(idx.slice(0, nt)) }
}

/** Confusion-matrix metrics at threshold t, delegating to the shared `confusion` helper. */
export function thresholdMetrics(scores: number[], y: number[], t: number) {
  if (
    !Array.isArray(scores) || !Array.isArray(y) || !scores.length || scores.length !== y.length ||
    !Number.isFinite(t) || !Array.from(scores).every(Number.isFinite) || !Array.from(y).every(v => v === 0 || v === 1)
  ) throw new RangeError('thresholdMetrics needs matching non-empty finite scores and 0/1 labels and a finite threshold')
  return confusion(scores, y, t)
}

/**
 * Pick a threshold from validation scores and labels only, maximising validation accuracy.
 * Ties prefer the threshold closest to 0.5, then the lower threshold.
 */
export function selectThreshold(scores: number[], y: number[], grid: number[] = THRESHOLD_GRID): number {
  if (!Array.isArray(grid) || !grid.length || !Array.from(grid).every(Number.isFinite)) throw new RangeError('selectThreshold needs a non-empty finite threshold grid')
  let best = grid[0], bestAcc = -Infinity
  for (const t of grid) {
    const { accuracy } = thresholdMetrics(scores, y, t)
    if (accuracy > bestAcc || (accuracy === bestAcc && Math.abs(t - 0.5) < Math.abs(best - 0.5))) { best = t; bestAcc = accuracy }
  }
  return best
}

/**
 * Validation explores the slider threshold; test is evaluated once at the threshold selected on
 * validation. The test labels are only read by `thresholdMetrics` after selection, never by
 * `selectThreshold`, so moving the slider or changing test labels cannot change `selected`.
 */
export function evaluateValidationThreshold(
  valScores: number[],
  valY: number[],
  testScores: number[],
  testY: number[],
  sliderT: number,
  grid: number[] = THRESHOLD_GRID,
) {
  const validation = thresholdMetrics(valScores, valY, sliderT)
  const selected = selectThreshold(valScores, valY, grid)
  const test = thresholdMetrics(testScores, testY, selected)
  return { validation, selected, test }
}

import { rng, gauss } from './core'
import type { Data } from './core'
import { split3 } from './evaluation'
import { gdFit, mse, olsFit, r2 } from './more'

export interface RegressionSet { x: number[]; y: number[] }

/** Generate the lab's synthetic line and split it deterministically 60/20/20 into train/validation/test. */
export function regressionData(noise: number, seed: number) {
  const g = rng(seed), x = Array.from({ length: 60 }, () => g() * 10)
  const y = x.map(v => 2 * v + 1 + noise * gauss(g))
  const { train, val, test } = split3({ X: x.map(v => [v]), y }, 0.2, 0.2, seed)
  const set = (d: Data): RegressionSet => ({ x: d.X.map(p => p[0]), y: d.y })
  return { all: { x, y }, train: set(train), val: set(val), test: set(test) }
}

export function regressionMetrics(model: { a: number; b: number }, set: RegressionSet) {
  return { mse: mse(set.x, set.y, model.a, model.b), r2: r2(set.x, set.y, model.a, model.b) }
}

/** Fit both models on the training split only and evaluate each on train, validation and test. */
export function evaluateRegression(data: { train: RegressionSet; val: RegressionSet; test: RegressionSet }, lr: number, steps: number) {
  const ols = olsFit(data.train.x, data.train.y), gd = gdFit(data.train.x, data.train.y, lr, steps)
  const metrics = (model: { a: number; b: number }) => ({
    train: regressionMetrics(model, data.train),
    val: regressionMetrics(model, data.val),
    test: regressionMetrics(model, data.test),
  })
  return { ols, gd, metrics: { ols: metrics(ols), gd: metrics(gd) } }
}

import { students, fitLinear, predict, errors } from './apps'

export const NAMES = ['Study hours', 'Attendance (%)', 'Prior score']
export function studentModel(noise: number) {
  const d = students(120, noise, 11), train = d.slice(0, 90), test = d.slice(90)
  const w = fitLinear(train.map(s => s.x), train.map(s => s.y))
  const mean = [0, 1, 2].map(j => train.reduce((t, s) => t + s.x[j], 0) / train.length)
  const score = (set: typeof d) => {
    const y = set.map(s => s.y), yh = set.map(s => predict(w, s.x)), e = errors(y, yh)
    return { y, yh, residuals: y.map((v, i) => v - yh[i]), mae: e.mae, mse: e.rmse ** 2, rmse: e.rmse, r2: e.r2 }
  }
  return { w, mean, baseline: predict(w, mean), train: score(train), test: score(test) }
}
/** Effect of each feature in moving the prediction from profile from to profile to. */
export const effects = (w: number[], from: number[], to: number[]) => to.map((v, i) => w[i + 1] * (v - from[i]))

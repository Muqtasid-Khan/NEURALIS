import data from '../data/realDatasets.json'
import { knnPredict, rng } from './core'
import { nbFit, nbLogJoint } from './more'
export type DataKey = 'iris' | 'wine'
export const DATA = data as Record<DataKey, { name: string; features: string[]; classes: string[]; X: number[][]; y: number[] }>
export const MODELS = ['1-NN', '5-NN', '15-NN', 'Gaussian Naive Bayes'] as const
/** Stratified 60/20/20 split of row indices. */
export function split(y: number[], seed: number) {
  const g = rng(seed), out = { train: [] as number[], val: [] as number[], test: [] as number[] }
  for (const c of [...new Set(y)]) {
    const ids = y.map((v, i) => [v, i]).filter(p => p[0] === c).map(p => p[1])
    for (let i = ids.length - 1; i > 0; i--) { const j = Math.floor(g() * (i + 1)); [ids[i], ids[j]] = [ids[j], ids[i]] }
    const a = Math.round(ids.length * 0.6), b = Math.round(ids.length * 0.8)
    out.train.push(...ids.slice(0, a)); out.val.push(...ids.slice(a, b)); out.test.push(...ids.slice(b))
  }
  return out
}
/** Scaling statistics and model parameters come from training rows only. */
export function pipeline(key: DataKey, features: number[], seed: number) {
  if (!features.length) throw new RangeError('choose at least one feature')
  const d = DATA[key], s = split(d.y, seed), pick = (i: number) => features.map(j => d.X[i][j])
  const mean = features.map((_, j) => s.train.reduce((a, i) => a + pick(i)[j], 0) / s.train.length)
  const sd = features.map((_, j) => Math.sqrt(s.train.reduce((a, i) => a + (pick(i)[j] - mean[j]) ** 2, 0) / s.train.length) || 1)
  const z = (x: number[]) => x.map((v, j) => (v - mean[j]) / sd[j])
  const train = { X: s.train.map(i => z(pick(i))), y: s.train.map(i => d.y[i]) }
  const nb = nbFit(train), labels = [...new Set(train.y)].sort()
  const predict = (model: number, x: number[]) => {
    if (model < 3) return knnPredict(train, z(x), [1, 5, 15][model])
    const score = nbLogJoint(nb, z(x)); return labels[score.indexOf(Math.max(...score))]
  }
  const accuracy = (model: number, ids: number[]) => ids.filter(i => predict(model, pick(i)) === d.y[i]).length / ids.length
  const validation = MODELS.map((_, m) => accuracy(m, s.val)), best = validation.indexOf(Math.max(...validation))
  const confusion = (model: number) => d.classes.map((_, a) => d.classes.map((__, b) => s.test.filter(i => d.y[i] === a && predict(model, pick(i)) === b).length))
  return { d, s, mean, validation, best, predict, accuracy, confusion }
}

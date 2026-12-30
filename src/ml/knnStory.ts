export type Metric = 'euclidean' | 'manhattan'
export interface Neighbor { index: number; label: number; distance: number; point: number[] }
export function rankNeighbors(X: number[][], y: number[], query: number[], k: number, metric: Metric = 'euclidean'): Neighbor[] {
  if (!X.length || X.length !== y.length || !query.length || !Number.isInteger(k) || k < 1 || k > X.length || X.some(p => p.length !== query.length || !p.every(Number.isFinite)) || !query.every(Number.isFinite) || !y.every(Number.isFinite)) throw new RangeError('Expected matching finite training rows, labels, query and valid k')
  return X.map((point, index) => ({ index, label: y[index], point, distance: metric === 'euclidean' ? Math.sqrt(point.reduce((sum, v, j) => sum + (v - query[j]) ** 2, 0)) : point.reduce((sum, v, j) => sum + Math.abs(v - query[j]), 0) })).sort((a, b) => a.distance - b.distance || a.index - b.index)
}
export function vote(neighbors: Neighbor[]): { prediction: number; counts: Map<number, number> } {
  if (!neighbors.length) throw new RangeError('At least one neighbor is required')
  const counts = new Map<number, number>(); neighbors.forEach(n => counts.set(n.label, (counts.get(n.label) ?? 0) + 1))
  const max = Math.max(...counts.values()), tied = new Set([...counts].filter(([, count]) => count === max).map(([label]) => label))
  return { prediction: neighbors.find(n => tied.has(n.label))!.label, counts }
}
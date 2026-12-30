export function treeGini(labels: number[]): number {
  if (!labels.length) return 0
  const counts = new Map<number, number>()
  labels.forEach(label => counts.set(label, (counts.get(label) ?? 0) + 1))
  return 1 - [...counts.values()].reduce((sum, count) => sum + (count / labels.length) ** 2, 0)
}
export function splitImpurity(labels: number[], leftIndices: number[]): { parent: number; weightedChild: number; gain: number } {
  if (!labels.length || leftIndices.length === 0 || leftIndices.length === labels.length) throw new RangeError('A split must create two non-empty children')
  const leftSet = new Set(leftIndices)
  if (leftSet.size !== leftIndices.length || leftIndices.some(i => !Number.isInteger(i) || i < 0 || i >= labels.length)) throw new RangeError('Split indices must be unique valid row indices')
  const left = labels.filter((_, i) => leftSet.has(i)), right = labels.filter((_, i) => !leftSet.has(i))
  const parent = treeGini(labels), weightedChild = left.length / labels.length * treeGini(left) + right.length / labels.length * treeGini(right)
  return { parent, weightedChild, gain: parent - weightedChild }
}

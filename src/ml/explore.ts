import { rng, gauss, knnPredict, kmInit, kmStep } from './core'
import { logFit, sigmoid } from './more'
import { fitLinear, predict } from './apps'
import { split3, evaluateValidationThreshold } from './evaluation'
/** [label, min, max, step, default] is a slider; [label, options] is a menu whose value is the option index. */
export type Control = [string, number, number, number, number] | [string, string[]]
export interface View { dots: [number, number, number][]; lines: [number, number][][]; cells: [number, number, number][]; stats: [string, string][]; x: string; y: string; equal?: boolean }
const f = (v: number) => (Number.isFinite(v) ? String(Number(v.toFixed(4))) : '—')
const view = (x: string, y: string, v: Partial<View>): View => ({ dots: [], lines: [], cells: [], stats: [], x, y, ...v })
const range = (n: number) => Array.from({ length: n }, (_, i) => i)
export function blobs(gap: number, seed: number, n = 60) {
  const g = rng(seed), y = range(n).map(i => i % 2)
  return { X: y.map(c => [(c ? gap : -gap) / 2 + gauss(g), gauss(g)]), y }
}
const grid = (color: (p: number[]) => number) => range(576).map(i => { const p = [-4 + (i % 24) / 3 + 1 / 6, -4 + Math.floor(i / 24) / 3 + 1 / 6]; return [p[0], p[1], color(p)] as [number, number, number] })
/** Largest eigenpairs of a symmetric matrix by power iteration with deflation. */
export function eigen(A: number[][]) {
  const M = A.map(r => [...r])
  return A.map((_, k) => {
    let v = A.map((__, i) => 1 + 0.1 * ((i + k) % 3))
    for (let t = 0; t < 500; t++) { const w = M.map(r => r.reduce((s, a, i) => s + a * v[i], 0)), n = Math.hypot(...w); if (n < 1e-12) break; v = w.map(a => a / n) }
    const norm = Math.hypot(...v); v = v.map(a => a / norm)
    const value = v.reduce((s, a, i) => s + a * M[i].reduce((t, m, j) => t + m * v[j], 0), 0)
    M.forEach((r, i) => r.forEach((_, j) => { r[j] -= value * v[i] * v[j] }))
    return { value, v }
  })
}
export const LABS_SPEC: Record<string, { title: string; lead: string; controls: Control[]; run: (v: number[]) => View }> = {
  'decision-boundary': { title: 'Decision boundary explorer', lead: 'Compare a nearest-centroid line with a kNN boundary on synthetic classes.', controls: [['Model', ['nearest centroid', 'kNN']], ['Neighbours k', 1, 25, 2, 5], ['Class gap', 0, 5, 0.5, 2], ['Seed', 1, 20, 1, 3]], run: ([model, k, gap, seed]) => {
    const d = blobs(gap, seed), mean = [0, 1].map(c => [0, 1].map(j => d.X.reduce((s, p, i) => s + (d.y[i] === c ? p[j] / 30 : 0), 0)))
    const cls = (p: number[]) => model ? knnPredict(d, p, k) : Math.hypot(p[0] - mean[1][0], p[1] - mean[1][1]) < Math.hypot(p[0] - mean[0][0], p[1] - mean[0][1]) ? 1 : 0
    return view('feature 1', 'feature 2', { cells: grid(cls), dots: d.X.map((p, i) => [p[0], p[1], d.y[i]]), stats: [['training accuracy', f(d.X.filter((p, i) => cls(p) === d.y[i]).length / 60)]] }) } },
  'regression-surface': { title: 'Regression surface explorer', lead: 'Fit a plane or quadratic surface to z = 1 + x − y + curve·x² + noise. Brighter cells are fitted higher.', controls: [['Surface', ['plane', 'quadratic']], ['True curve', 0, 1, 0.1, 0.5], ['Noise', 0, 2, 0.1, 0.5]], run: ([quad, curve, noise]) => {
    const g = rng(8), X = range(80).map(() => [g() * 8 - 4, g() * 8 - 4]), z = X.map(([a, b]) => 1 + a - b + curve * a * a + noise * gauss(g))
    const phi = ([a, b]: number[]) => quad ? [a, b, a * a, b * b, a * b] : [a, b], w = fitLinear(X.map(phi), z), lo = Math.min(...z), hi = Math.max(...z)
    return view('x', 'y', { cells: grid(p => (predict(w, phi(p)) - lo) / (hi - lo)), stats: [['RMSE', f(Math.sqrt(X.reduce((s, p, i) => s + (z[i] - predict(w, phi(p))) ** 2, 0) / 80))], ['intercept', f(w[0])], ['x coefficient', f(w[1])], ['y coefficient', f(w[2])]] }) } },
  'clustering-viz': { title: 'Clustering visualizer', lead: 'Run k-means step by step on three synthetic groups.', controls: [['Clusters k', 1, 5, 1, 3], ['Iterations', 0, 10, 1, 0], ['Seed', 1, 20, 1, 2]], run: ([k, steps, seed]) => {
    const g = rng(5), X = range(60).map(i => [[-2, -1], [2, -1], [0, 2.5]][i % 3].map(m => m + 0.6 * gauss(g))); let s = kmInit(X, k, seed)
    for (let i = 0; i < steps && !s.converged; i++) s = kmStep(X, s)
    return view('feature 1', 'feature 2', { dots: [...X.map((p, i) => [p[0], p[1], s.labels[i]] as [number, number, number]), ...s.cents.map((c, i) => [c[0], c[1], 10 + i] as [number, number, number])], stats: [['inertia', f(s.inertia)], ['converged', s.converged ? 'yes' : 'no']] }) } },
  'dimred-viz': { title: 'Dimensionality reduction explorer', lead: 'View a synthetic 3D cloud in 2D by dropping an axis or by PCA.', controls: [['View', ['PCA', 'drop z', 'drop y', 'drop x']], ['Third-direction spread', 0, 2, 0.1, 0.3]], run: ([mode, t]) => {
    const g = rng(4), raw = range(120).map(() => { const a = 2 * gauss(g), b = gauss(g), c = t * gauss(g); return [a + c, b + 0.5 * a, b - c] })
    const mean = [0, 1, 2].map(j => raw.reduce((s, p) => s + p[j], 0) / 120), X = raw.map(p => p.map((v, j) => v - mean[j]))
    const C = [0, 1, 2].map(i => [0, 1, 2].map(j => X.reduce((s, p) => s + p[i] * p[j], 0) / 119)), e = eigen(C), total = C[0][0] + C[1][1] + C[2][2]
    const axes = [[e[0].v, e[1].v], [[1, 0, 0], [0, 1, 0]], [[1, 0, 0], [0, 0, 1]], [[0, 1, 0], [0, 0, 1]]][mode]
    const kept = axes.reduce((s, a) => s + a.reduce((u, ai, i) => u + ai * a.reduce((w, aj, j) => w + aj * C[i][j], 0), 0), 0)
    return view('first coordinate', 'second coordinate', { dots: X.map(p => { const q = axes.map(a => p.reduce((s, v, i) => s + v * a[i], 0)); return [q[0], q[1], 0] }), stats: [['variance kept', f(kept / total)], ['PCA maximum', f((e[0].value + e[1].value) / total)]] }) } },
  'geometry-lab': { title: 'Vector geometry lab', lead: 'u lies on the x axis. Turn and stretch v and watch its projection.', controls: [['Length of u', 1, 5, 0.5, 3], ['Length of v', 1, 5, 0.5, 3], ['Angle of v (degrees)', 0, 180, 5, 45]], run: ([a, b, deg]) => {
    const t = deg * Math.PI / 180, x = b * Math.cos(t), y = b * Math.sin(t)
    return view('x', 'y', { equal: true, lines: [[[0, 0], [a, 0]], [[0, 0], [x, y]], [[x, y], [x, 0]]], dots: [[a, 0, 0], [x, y, 1], [x, 0, 2]], stats: [['dot product', f(a * x)], ['cosine', f(Math.cos(t))], ['projection length', f(x)], ['parallelogram area', f(a * y)], ['distance |u − v|', f(Math.hypot(a - x, y))]] }) } },
  'plot-gallery': { title: 'Scientific plot gallery', lead: 'One sample drawn in three ways.', controls: [['Plot', ['run sequence', 'empirical CDF', 'normal quantile-quantile']], ['Sample size', 10, 200, 10, 50], ['Skew', ['normal sample', 'skewed sample']]], run: ([kind, n, skew]) => {
    const g = rng(6), v = range(n).map(() => { const z = gauss(g); return skew ? Math.exp(z) : z }), s = [...v].sort((a, b) => a - b)
    const z = (p: number) => { let lo = -6, hi = 6; for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; let area = 0.5, term = m, sum = m; for (let j = 1; j < 100; j++) { term *= m * m / (2 * j + 1); sum += term } area += sum * Math.exp(-m * m / 2) / Math.sqrt(2 * Math.PI); if (area < p) lo = m; else hi = m } return lo }
    const pts: [number, number][] = kind === 0 ? v.map((y, i) => [i + 1, y]) : kind === 1 ? s.map((x, i) => [x, (i + 1) / n]) : s.map((y, i) => [z((i + 0.5) / n), y])
    return view(['order', 'value', 'normal quantile'][kind], ['value', 'proportion at or below', 'sample quantile'][kind], { dots: pts.map(p => [p[0], p[1], 0]), lines: kind < 2 ? [pts] : [], stats: [['minimum', f(s[0])], ['maximum', f(s[n - 1])], ['mean', f(v.reduce((a, b) => a + b, 0) / n)]] }) } },
  'training-sim': { title: 'Model training simulator', lead: 'Gradient descent fits a polynomial; green is training loss and amber is validation loss.', controls: [['Degree', 1, 7, 1, 3], ['Learning rate', 0.05, 0.5, 0.05, 0.2], ['Epochs', 10, 500, 10, 100]], run: ([deg, rate, epochs]) => {
    const g = rng(9), data = range(40).map(() => { const x = g() * 2 - 1; return [x, Math.sin(3 * x) + 0.25 * gauss(g)] }), phi = (x: number) => range(deg + 1).map(j => x ** j)
    let w = Array<number>(deg + 1).fill(0); const mse = (part: number[][]) => part.reduce((s, [x, y]) => s + (phi(x).reduce((a, v, j) => a + v * w[j], 0) - y) ** 2, 0) / part.length
    const train = data.slice(0, 28), val = data.slice(28), a: [number, number][] = [[0, mse(train)]], b: [number, number][] = [[0, mse(val)]]
    for (let t = 1; t <= epochs; t++) { const grad = w.map(() => 0); train.forEach(([x, y]) => { const p = phi(x), e = p.reduce((s, v, j) => s + v * w[j], 0) - y; p.forEach((v, j) => { grad[j] += 2 * e * v / train.length }) }); w = w.map((v, j) => v - rate * grad[j]); a.push([t, mse(train)]); b.push([t, mse(val)]) }
    return view('epoch', 'mean squared error', { lines: [a, b], stats: [['training MSE', f(a[epochs][1])], ['validation MSE', f(b[epochs][1])]] }) } },
  'gd-sim': { title: 'Gradient descent simulator', lead: 'Minimise (x² + κy²)/2 from (4, 1). Steps above 2/κ diverge.', controls: [['Curvature κ', 1, 10, 1, 4], ['Learning rate', 0.02, 0.6, 0.02, 0.2], ['Steps', 1, 30, 1, 10]], run: ([k, rate, steps]) => {
    const path: [number, number][] = [[4, 1]]; for (let i = 0; i < steps; i++) { const [x, y] = path[i]; path.push([x * (1 - rate), y * (1 - rate * k)]) }
    const [x, y] = path[steps], shown = path.filter(p => Math.abs(p[1]) <= 8)
    return view('x', 'y', { lines: [shown], dots: [...shown.map(p => [p[0], p[1], 0] as [number, number, number]), [0, 0, 1]], stats: [['final loss', f((x * x + k * y * y) / 2)], ['stability limit', f(Math.min(2, 2 / k))], ['behaviour', rate * k > 2 ? 'diverges' : rate * k === 2 ? 'oscillates' : 'converges']] }) } },
  'classification-sim': { title: 'Classification simulator', lead: 'Generate two classes, fit logistic regression on training data, tune the threshold on validation data and evaluate on held-out test points.', controls: [['Class gap', 0, 5, 0.5, 2], ['Threshold', 0.05, 0.95, 0.05, 0.5], ['Seed', 1, 20, 1, 1]], run: ([gap, t, seed]) => {
    const { train, val, test } = split3(blobs(gap, seed, 200), 0.2, 0.2, seed), m = logFit(train, 0.3, 200)
    const e = evaluateValidationThreshold(val.X.map(m.prob), val.y, test.X.map(m.prob), test.y, t)
    return view('feature 1', 'feature 2', { cells: grid(p => (sigmoid(m.b + m.w[0] * p[0] + m.w[1] * p[1]) >= t ? 1 : 0)), dots: val.X.map((p, i) => [p[0], p[1], val.y[i]]), stats: [['selected threshold', f(e.selected)], ['validation accuracy (slider t)', f(e.validation.accuracy)], ['test TP / FP', `${e.test.tp} / ${e.test.fp}`], ['test FN / TN', `${e.test.fn} / ${e.test.tn}`], ['test accuracy (selected t)', f(e.test.accuracy)], ['test precision (selected t)', f(e.test.precision)], ['test recall (selected t)', f(e.test.recall)]] }) } },
}

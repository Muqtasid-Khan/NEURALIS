import { p, eq, def, list, example, quiz, exercises, refs, chart, r, planet } from './helpers'

export default planet({ id: 'scaling-experiments', title: 'Feature Scaling Experiments', subtitle: 'See how units change distances and optimisation', intro: 'See how units change distances and optimisation.' }, [
 { id: 'theory', title: 'Theory and mathematics', kind: 'math', blocks: [
  p(r`Objectives: apply standardisation and min-max scaling and predict their effect. Prerequisites: mean, standard deviation and distance.`),
  def('Standardisation', r`$z=(x-\mu)/\sigma$, with $\mu,\sigma>0$ taken from the training data.`),
  p(r`Min-max scaling is $(x-\min)/(\max-\min)$. A squared Euclidean distance adds squared differences, so changing the unit of one feature by a factor $c$ multiplies its term by $c^2$ and can change which neighbour is nearest.`),
  eq('Scaled distance', r`d^2(a,b)=\sum_j\left(\frac{a_j-b_j}{\sigma_j}\right)^2`),
  p(r`Fit scaling on training data only. Tree splits are unaffected by strictly increasing rescaling; kNN, k-means, SVM and gradient descent usually are affected. Min-max scaling is sensitive to outliers.`),
 ] },
 { id: 'practice', title: 'Worked example and practice', kind: 'practice', blocks: [
  example('Standardise', 'Scale 2, 4, 6, 8 using the population standard deviation.', ['mean 5'], r`z=(x-\mu)/\sigma`, [r`$\sigma=\sqrt5=2.236$`], '-1.342, -0.447, 0.447, 1.342', 'The new mean is 0 and variance 1.'), example('Min-max', 'Scale the same values to [0, 1].', ['min 2', 'max 8'], r`(x-2)/6`, [r`Subtract 2, divide by 6`], '0, 0.333, 0.667, 1', 'A single large outlier would squeeze the others.'), example('Neighbour flips', 'Query (25, 50000); B = (45, 50100), C = (26, 51000) as (age, income).', ['sd 10 and 10000'], r`d^2=\sum(\Delta_j/\sigma_j)^2`, [r`Raw: $d_B=101.98,\;d_C=1000.0$`, r`Scaled: $d_B=2.000,\;d_C=0.141$`], 'B is nearer raw, C is nearer scaled', 'Units alone changed the neighbour.'),
  chart({ title: 'Distances as income is rescaled', xLabel: 'income divisor', yLabel: 'distance from query', caption: 'The lines show which point is nearer.', params: [{ id: 'a', label: 'age divisor', min: 1, max: 20, step: 1, init: 10 }], build: v => [['B', 20, 100], ['C', 1, 1000]].map(([name, da, di]) => ({ name: String(name), pts: Array.from({ length: 10 }, (_, i): [number, number] => [1000 * (i + 1), Math.hypot(Number(da) / v.a, Number(di) / (1000 * (i + 1)))]) })) }),
  quiz([{ q: 'Which model is least affected by rescaling a feature?', options: ['Decision tree', 'kNN', 'k-means', 'RBF SVM'], correct: 0, why: 'Splits depend on order.' }, { q: 'Where do mu and sigma come from?', options: ['Training data', 'Test data', 'All data', 'Each row'], correct: 0, why: 'This avoids leakage.' }]),
  exercises([{ level: 'basic', q: 'With training mean 5 and sd 2, scale a test value of 11.', answer: '3.' }, { level: 'intermediate', q: 'Can a min-max scaled test value exceed 1?', answer: 'Yes, if it exceeds the training maximum.' }]),
  refs(['James, G., Witten, D., Hastie, T., Tibshirani, R. and Taylor, J. (2023). An Introduction to Statistical Learning: with Applications in Python. Springer. https://www.statlearning.com/']),
 ] },
])

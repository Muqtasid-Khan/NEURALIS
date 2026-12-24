import { p, h3, eq, def, note, list, table, example, code, quiz, exercises, refs, lab, chart, details, r, planet } from './helpers'
import { SCALING_TABLE, fitScaler, applyScaler, standardize, minMaxScale, maxAbsScale, robustScale, columnStats, nearestNeighbours, gramCondition, gdPath, type ScaleMethod } from '../../ml/prep'
import { jacobiEigen, pearson } from '../../ml/foundations'
import { olsMulti } from '../../ml/dataprep'
import { quantile, median } from '../../ml/datasci'
import type { PlanetContent } from '../types'

const f = (x: number, d = 4) => (Number.isFinite(x) ? (Math.abs(x) < 1e-12 ? '0' : x.toFixed(d)) : String(x))
const e2 = (x: number) => (Number.isFinite(x) ? x.toExponential(2) : String(x))
const mean = (v: number[]): number => v.reduce((a, b) => a + b, 0) / v.length

const { columns, rows } = SCALING_TABLE
const col = (j: number) => rows.map(r => r[j])
const st = columns.map((_, j) => standardize(col(j)))
const mm = columns.map((_, j) => minMaxScale(col(j)))
const ma = columns.map((_, j) => maxAbsScale(col(j)))
const rb = columns.map((_, j) => robustScale(col(j)))
const scaleOf = (m: ScaleMethod) => { const s = fitScaler(rows, m); return { center: s.center, scale: s.scale, Z: applyScaler(rows, s), stats: columnStats(applyScaler(rows, s)) } }
const STD = scaleOf('standard'), MM = scaleOf('minmax'), MA = scaleOf('maxabs'), RB = scaleOf('robust')
const Z = STD.Z

const rawStatsRows = columns.map((c, j) => [c, f(Math.min(...col(j)), 2), f(Math.max(...col(j)), 2), f(st[j].mean, 4), f(st[j].sd, 4), f(median(col(j)), 3), f(rb[j].scale, 4), f(Math.max(...col(j).map(Math.abs)), 1)])
const methodRows: string[][] = [
  ['standard', f(STD.center[0], 3) + '; ' + f(STD.center[1], 1) + '; ' + f(STD.center[2], 3), f(STD.scale[0], 4) + '; ' + f(STD.scale[1], 1) + '; ' + f(STD.scale[2], 4), ...STD.stats.map(s => '[' + f(s.min, 3) + ', ' + f(s.max, 3) + ']')],
  ['min-max', f(MM.center[0], 1) + '; ' + f(MM.center[1], 1) + '; ' + f(MM.center[2], 1), f(MM.scale[0], 1) + '; ' + f(MM.scale[1], 1) + '; ' + f(MM.scale[2], 2), ...MM.stats.map(s => '[' + f(s.min, 3) + ', ' + f(s.max, 3) + ']')],
  ['max-abs', f(MA.center[0], 1) + '; ' + f(MA.center[1], 1) + '; ' + f(MA.center[2], 1), f(MA.scale[0], 1) + '; ' + f(MA.scale[1], 1) + '; ' + f(MA.scale[2], 2), ...MA.stats.map(s => '[' + f(s.min, 3) + ', ' + f(s.max, 3) + ']')],
  ['robust', f(RB.center[0], 3) + '; ' + f(RB.center[1], 1) + '; ' + f(RB.center[2], 3), f(RB.scale[0], 3) + '; ' + f(RB.scale[1], 1) + '; ' + f(RB.scale[2], 4), ...RB.stats.map(s => '[' + f(s.min, 3) + ', ' + f(s.max, 3) + ']')],
]
const zRows = rows.map((r, i) => [String(i + 1), ...r.map(v => String(v)), ...Z[i].map(v => f(v, 4))])

// Nearest neighbours of row 1 (age 25, income 32000, spend 4.2) in raw and standardised space.
const rawNN = nearestNeighbours(rows, rows[0], 4)
const zNN = nearestNeighbours(Z, Z[0], 4)
const nnRows = rawNN.map((n, i) => [String(i + 1), String(n.index + 1), f(n.dist, 1), String(zNN[i].index + 1), f(zNN[i].dist, 4)])
const distPair = (a: number, b: number) => Math.sqrt(rows[a].reduce((s, v, j) => s + (v - rows[b][j]) ** 2, 0))
const zDistPair = (a: number, b: number) => Math.sqrt(Z[a].reduce((s, v, j) => s + (v - Z[b][j]) ** 2, 0))
const raw12 = distPair(0, 1), raw13 = distPair(0, 2), raw23 = distPair(1, 2)
const z12 = zDistPair(0, 1), z13 = zDistPair(0, 2), z23 = zDistPair(1, 2)
const ratioRaw = raw12 / raw23, ratioZ = z12 / z23

// Conditioning and gradient descent for spend ~ age + income.
const ySpend = col(2)
const Xraw = rows.map(r => [r[0], r[1]])
const Xz = applyScaler(Xraw, fitScaler(Xraw, 'standard'))
const kappaRaw = gramCondition(Xraw), kappaZ = gramCondition(Xz)
const gramEig = (X: number[][]) => {
  const A = X.map(r => [1, ...r])
  const G = A[0].map((_, i) => A[0].map((_, j) => A.reduce((s, r) => s + r[i] * r[j], 0) / A.length))
  const eig = jacobiEigen(G)
  return { lmax: Math.max(...eig.values), lmin: Math.min(...eig.values) }
}
const eRaw = gramEig(Xraw), eZ = gramEig(Xz)
const lrRawStable = 2 / eRaw.lmax, lrZStable = 2 / eZ.lmax
const olsR = olsMulti(Xraw, ySpend), olsS = olsMulti(Xz, ySpend)
const obR = olsR.beta, obZ = olsS.beta, r2Raw = olsR.r2, r2Z = olsS.r2
const lossStar = olsR.sse / ySpend.length
const lrFixed = 1e-10
const gdRawFixed = gdPath(Xraw, ySpend, lrFixed, 200)
const gdZFixed = gdPath(Xz, ySpend, lrFixed, 200)
const lrZUsed = 0.3, lrRawUsed = 1e-10
const gdRawUsed = gdPath(Xraw, ySpend, lrRawUsed, 200)
const gdZUsed = gdPath(Xz, ySpend, lrZUsed, 200)
const hitStep = (losses: number[], tol: number) => { const i = losses.findIndex(v => v <= tol); return i }
const L0 = gdZUsed.losses[0]
const tol1 = lossStar + 0.01 * (L0 - lossStar)
const hitZ = hitStep(gdZUsed.losses, tol1), hitRaw = hitStep(gdRawUsed.losses, tol1)
const gdRows = [0, 10, 25, 50, 100, 200].map(t => [String(t), e2(gdRawFixed.losses[t]), f(gdZFixed.losses[t], 4)])



// Charts.
const rawScatter = chart({
  title: 'Raw customer table: age against income, coloured by nothing but units',
  xLabel: 'age (years)', yLabel: 'income (currency units)',
  caption: `Ten synthetic customers. The age axis spans 36 years and the income axis spans 86,000 currency units, so a Euclidean distance on the raw columns is dominated by income: row 2 and row 3 differ by 9 years and 13,000 in income, and their raw distance is ${f(raw13, 0)} against ${f(raw12, 0)} between rows 1 and 2.`,
  series: [{ name: 'customers (age, income)', kind: 'scatter' as const, pts: rows.map(r => [r[0], r[1]] as [number, number]) }],
})
const zScatter = chart({
  title: 'After standardisation: every column has mean 0 and standard deviation 1',
  xLabel: 'age (z-score)', yLabel: 'income (z-score)',
  caption: `The same ten customers after z-score standardisation. Both axes now run from about −1.4 to +1.9, so distance reflects disagreement on both features. The points lie close to the diagonal because older customers earn more: the correlation between age and income is ${f(pearson(col(0), col(1)), 4)}, and standardising does not remove correlation — it only puts the columns on a common unit.`,
  series: [{ name: 'customers (standardised)', kind: 'scatter' as const, pts: Z.map(r => [r[0], r[1]] as [number, number]) }],
})
const gdChart = chart({
  title: 'Gradient descent on spend ~ age + income: raw units versus standardised features at the same learning rate',
  xLabel: 'iteration', yLabel: 'MSE loss (log scale not applied; capped at 1e6)',
  caption: `Full-batch gradient descent from zero coefficients with learning rate η = ${lrFixed.toExponential(0)}. Raw features (pink) fall from ${f(gdRawFixed.losses[0], 3)} to ${f(gdRawFixed.losses[200], 4)} in 200 steps and then stall there, far above the optimal MSE ${f(lossStar, 4)}: the normal-equation matrix has condition number ${e2(kappaRaw)} and smallest eigenvalue ${eRaw.lmin.toExponential(2)}, so the step size that is stable for the largest eigenvalue (at most ${lrRawStable.toExponential(2)}) makes almost no progress along the small-eigenvalue direction. Standardised features (teal) barely move at this rate — the loss only drops from ${f(gdZFixed.losses[0], 3)} to ${f(gdZFixed.losses[200], 3)} — because a rate small enough for raw income is far too small for features whose largest eigenvalue is only ${f(eZ.lmax, 3)}.`,
  series: [
    { name: 'raw age, income', kind: 'line' as const, pts: gdRawFixed.losses.map((v, t) => [t, Math.min(v, 1e6)] as [number, number]) },
    { name: 'standardised age, income', kind: 'line' as const, pts: gdZFixed.losses.map((v, t) => [t, Math.min(v, 1e6)] as [number, number]) },
  ],
})
const spreadChart = chart({
  title: 'Column standard deviations before scaling: income dwarfs the others',
  xLabel: 'column', yLabel: 'standard deviation (raw units)', xCats: columns,
  caption: `Raw standard deviations: age ${f(st[0].sd, 3)}, income ${f(st[1].sd, 1)}, spend ${f(st[2].sd, 4)}. Income's spread is about ${f(st[1].sd / st[2].sd, 0)} times spend's, which is why an unscaled Euclidean distance is almost a rescaled income difference.`,
  series: [{ name: 'raw standard deviation', kind: 'bar' as const, pts: st.map((s, i) => [i, s.sd] as [number, number]) }],
})

const chapters = [
  { id: 'foundations', title: 'Why Feature Scales Matter', kind: 'fundamentals' as const, blocks: [
    p(r`Feature scaling transforms the columns of a feature matrix so that they share a common unit or range. The values of one column may be measured in years, another in currency units and a third on a 0–10 rating; a model that adds or compares them — a distance, a dot product, a gradient step, a penalty — will treat a one-unit change in income as comparable to a one-year change in age, which it is not. Scaling does not change the information in the data: every transformation in this planet is a fixed affine map applied column by column, so it preserves the order of values within a column and the correlation between columns. What it changes is how the numbers enter a model's arithmetic.`),
    def('Feature scaling', r`A column-wise transformation $x_j \mapsto (x_j - c_j) / s_j$ that subtracts a location $c_j$ and divides by a spread $s_j$ estimated from the data, so that the transformed columns are on comparable units. The pair $(c_j, s_j)$ is a fitted parameter: it must be stored and reused unchanged on new rows.`),
    p(r`The general form is an affine map per column. Different choices of $c_j$ and $s_j$ give the standard families: the mean and standard deviation give z-score standardisation; the minimum and range give min-max scaling; zero and the maximum absolute value give max-abs scaling; the median and interquartile range give robust scaling. Each answers a different question about what "one unit" should mean.`),
    eq('Column-wise affine scaling', r`\tilde x_{ij} = \frac{x_{ij} - c_j}{s_j},\qquad j = 1, \dots, p,\qquad c_j, s_j \text{ estimated from the training rows only}`),
    p(r`The table used throughout this planet is a reproducible synthetic customer table with ten rows and three columns: age in years, income in currency units and a spend score from 0 to 10. The raw columns differ enormously in location and spread: age has mean ${f(st[0].mean, 2)} and standard deviation ${f(st[0].sd, 3)}; income has mean ${f(st[1].mean, 0)} and standard deviation ${f(st[1].sd, 0)}; spend has mean ${f(st[2].mean, 3)} and standard deviation ${f(st[2].sd, 4)}. A one-unit change in spend is therefore about ${f(st[1].sd / st[2].sd, 0)} times more important to a Euclidean distance than a one-unit change in income.`),
    spreadChart,
    table('Raw column statistics of the customer table (n = 10)', ['Column', 'Min', 'Max', 'Mean', 'SD (n − 1)', 'Median', 'IQR', 'Max |x|'], rawStatsRows),
    p(r`The first chapter builds the vocabulary; the concepts chapter derives each scaler and shows how outliers affect it; the mathematics chapter connects scaling to the conditioning of the least-squares problem and the convergence of gradient descent; the advanced chapter studies what scaling does to distances and to regularised models; the applications chapter gives the practical rules and pitfalls. Every number in the tables is produced by the same functions the laboratory calls.`),
    example('Reading the raw table',
      'For the customer table compute the range, the mean and the sample standard deviation of each column, and state which column dominates a raw Euclidean distance between two customers.',
      [`age: ${col(0).join(', ')}`, `income: ${col(1).join(', ')}`, `spend: ${col(2).join(', ')}`],
      r`\bar x = \frac{1}{n}\sum_{i=1}^{n} x_i,\qquad s = \sqrt{\frac{1}{n-1}\sum_{i=1}^{n}(x_i - \bar x)^2}`,
      [r`Age: minimum ${Math.min(...col(0))}, maximum ${Math.max(...col(0))}, range ${Math.max(...col(0)) - Math.min(...col(0))}, mean ${f(st[0].mean, 2)}, sd ${f(st[0].sd, 3)}.`, r`Income: minimum ${Math.min(...col(1))}, maximum ${Math.max(...col(1))}, range ${Math.max(...col(1)) - Math.min(...col(1))}, mean ${f(st[1].mean, 0)}, sd ${f(st[1].sd, 0)}.`, r`Spend: minimum ${Math.min(...col(2))}, maximum ${Math.max(...col(2))}, range ${f(Math.max(...col(2)) - Math.min(...col(2)), 1)}, mean ${f(st[2].mean, 3)}, sd ${f(st[2].sd, 4)}.`, r`The income standard deviation is about ${f(st[1].sd / st[0].sd, 0)} times the age standard deviation and ${f(st[1].sd / st[2].sd, 0)} times the spend standard deviation, so income dominates any unscaled distance.`],
      r`Standard deviations: age ${f(st[0].sd, 3)}, income ${f(st[1].sd, 0)}, spend ${f(st[2].sd, 4)}; income dominates.`,
      r`The units of the three columns are not comparable, so any method that adds squared differences across columns — nearest neighbours, k-means, PCA, gradient descent on raw features, kernel methods — is effectively fitting on income alone until the columns are scaled.`),
    note('info', 'Synthetic data in this planet', r`The customer table is fixed in the shared numeric core (ten rows, three columns) so that every table and chart in the guide can be reproduced by hand. It is synthetic: the numbers were chosen to span different units, not sampled from real customers. The scalers are fitted on these ten rows in the guide and the lab, which is the right way to learn what a scaler does; a production scaler is fitted on training rows only.`),
  ] },
  { id: 'concepts', title: 'Standardisation, Min-Max, Max-Abs and Robust Scaling', kind: 'concepts' as const, blocks: [
    p(r`The four common column scalers differ only in how they choose the centre $c$ and the unit $s$. Z-score standardisation centres on the mean and divides by the sample standard deviation; it is the default for linear models, PCA and gradient-based fitting. Min-max scaling maps the minimum to 0 and the maximum to 1 and is popular when a model expects inputs in a bounded range. Max-abs scaling divides by the largest absolute value, which keeps zeros at zero and suits sparse data such as text features. Robust scaling centres on the median and divides by the interquartile range, so that a few extreme values do not determine the unit.`),
    eq('Z-score standardisation', r`z_{ij} = \frac{x_{ij} - \bar x_j}{s_j},\qquad \bar x_j = \frac{1}{n}\sum_{i=1}^{n} x_{ij},\qquad s_j = \sqrt{\frac{1}{n-1}\sum_{i=1}^{n}(x_{ij} - \bar x_j)^2}`),
    eq('Min-max scaling', r`u_{ij} = \frac{x_{ij} - \min_i x_{ij}}{\max_i x_{ij} - \min_i x_{ij}} \in [0, 1]`),
    eq('Max-abs scaling', r`w_{ij} = \frac{x_{ij}}{\max_i |x_{ij}|},\qquad w_{ij} \in [-1, 1]`),
    eq('Robust scaling', r`r_{ij} = \frac{x_{ij} - \mathrm{median}(x_{\cdot j})}{\mathrm{IQR}(x_{\cdot j})},\qquad \mathrm{IQR} = Q_{0.75} - Q_{0.25}`),
    p(r`For the customer table the standard scaler stores centres (${STD.center.map(v => f(v, 3)).join(', ')}) and scales (${STD.scale.map(v => f(v, 4)).join(', ')}). Row 1 (age 25, income 32000, spend 4.2) becomes (${Z[0].map(v => f(v, 4)).join(', ')}): about ${f(Math.abs(Z[0][0]), 1)} standard deviations below average age, ${f(Math.abs(Z[0][1]), 1)} below average income and ${f(Math.abs(Z[0][2]), 1)} below average spend. Row 8 (age 61, income 118000, spend 9.1) becomes (${Z[7].map(v => f(v, 4)).join(', ')}), well above average on all three columns.`),
    table('Every row of the customer table after z-score standardisation', ['Row', 'Age', 'Income', 'Spend', 'z(age)', 'z(income)', 'z(spend)'], zRows),
    p(r`The same four scalers give visibly different outputs on the same data. After standardisation every column has mean 0 and standard deviation 1. After min-max scaling every column lies in [0, 1] with the minimum at 0 and the maximum at 1, but the mean is not 0.5 unless the data are symmetric: age has mean ${f(MM.stats[0].mean, 3)}, income ${f(MM.stats[1].mean, 3)} and spend ${f(MM.stats[2].mean, 3)}, because the distributions are not uniform. After max-abs scaling the values keep their sign and the largest magnitude is 1: age ranges from ${f(MA.stats[0].min, 3)} to ${f(MA.stats[0].max, 3)} and income from ${f(MA.stats[1].min, 3)} to ${f(MA.stats[1].max, 3)}. After robust scaling the median is 0 and the IQR is 1: age ranges from ${f(RB.stats[0].min, 3)} to ${f(RB.stats[0].max, 3)} and income from ${f(RB.stats[1].min, 3)} to ${f(RB.stats[1].max, 3)}.`),
    table('Output ranges of the four scalers on the customer table (columns in the order age, income, spend)', ['Scaler', 'Centre c', 'Scale s', 'age range', 'income range', 'spend range'], methodRows),
    example('Computing the standardised value of row 8',
      'Row 8 has age 61, income 118000 and spend 9.1. Using the stored standard scaler parameters, compute its three z-scores and verify that the standardised column means are zero.',
      [`centres: ${STD.center.map(v => f(v, 4)).join(', ')}`, `scales: ${STD.scale.map(v => f(v, 4)).join(', ')}`],
      r`z_{8j} = \frac{x_{8j} - c_j}{s_j},\qquad z_{\text{age}} = \frac{61 - ${f(STD.center[0], 4)}}{${f(STD.scale[0], 4)}} = ${f(Z[7][0], 4)}`,
      [r`Age: $(61 - ${f(STD.center[0], 4)}) / ${f(STD.scale[0], 4)} = ${f(Z[7][0], 4)}$.`, r`Income: $(118000 - ${f(STD.center[1], 4)}) / ${f(STD.scale[1], 4)} = ${f(Z[7][1], 4)}$.`, r`Spend: $(9.1 - ${f(STD.center[2], 4)}) / ${f(STD.scale[2], 4)} = ${f(Z[7][2], 4)}$.`, r`Column means of the transformed table: ${STD.stats.map(s => f(s.mean, 6)).join(', ')} (zero up to rounding), and column standard deviations ${STD.stats.map(s => f(s.sd, 6)).join(', ')}.`],
      r`z(row 8) = (${Z[7].map(v => f(v, 4)).join(', ')}); standardised columns have mean 0 and sd 1.`,
      r`The z-score says how many standard deviations a value lies from the mean. It is meaningful only relative to the training distribution: a new customer with age 70 would get a z-score above 2.3, which tells the model the value is unusual for this population.`),
    h3('Robustness to outliers'),
    p(r`The mean and standard deviation are sums over all rows, so a single extreme value moves them. The median and IQR depend only on the middle of the ordered data: changing the largest value to a billion leaves the median unchanged and moves the 75th percentile only slightly if at all, since for ten values the percentile interpolation between the eighth and ninth values is unchanged. Robust scaling therefore gives outliers large but finite scores that keep their relative order, while a mean-and-standard-deviation scaler can have its whole unit inflated by one outlier, shrinking every other value toward zero. On this table there are no extreme outliers, so the robust centre ${f(RB.center[0], 2)} for age is close to the mean ${f(STD.center[0], 2)} and the robust scale ${f(RB.scale[0], 2)} is larger than the standard deviation ${f(STD.scale[0], 2)} because the IQR of ten values is about 1.35 standard deviations for normal-like data.`),
    details('Which scaler should I use?', [
      list([
        'Standard (z-score): default for linear and logistic regression with penalties, PCA, k-means, k-nearest neighbours, SVMs, neural networks and gradient-based optimisers. It assumes the column is roughly symmetric; heavy outliers inflate the standard deviation.',
        'Min-max: when a model or a requirement needs bounded inputs (some neural-network inputs, image pixels, a dashboard slider); sensitive to single extreme values because the range is set by the two most extreme rows.',
        'Max-abs: sparse data such as bag-of-words or TF-IDF counts; preserves zeros, which standardisation does not.',
        'Robust: columns with genuine outliers or heavy tails that you do not want to delete; the centre is the median and the unit is the IQR.',
        'No scaling: tree-based models (decision trees, random forests, gradient-boosted trees) split on thresholds and are invariant to any monotone per-column transformation; scaling neither helps nor hurts them.',
      ]),
    ]),
    p(r`All four scalers share one property: they are fitted. The centre and scale are estimated from data, stored, and then applied to new rows with the stored values. Fitting on the same rows you transform is what the guide and the lab do to show the arithmetic; in a model the fit must happen on the training rows only, and the Data Preprocessing planet shows how fitting before splitting leaks test information into the training features.`),
  ] },
  { id: 'math', title: 'Conditioning, Gradient Descent and Least Squares', kind: 'math' as const, blocks: [
    p(r`Scaling is not cosmetic. The speed and numerical stability of fitting a model depend on the shape of the loss surface, and that shape is governed by the eigenvalues of the normal-equation matrix $G = \frac{1}{n} A^{\top} A$, where $A$ is the design matrix with a leading column of ones. Multiplying a column by a constant multiplies the corresponding rows and columns of $G$, which changes its eigenvalues and hence its condition number.`),
    eq('Normal-equation matrix and condition number', r`G = \frac{1}{n} A^{\top} A,\qquad \kappa(G) = \frac{\lambda_{\max}(G)}{\lambda_{\min}(G)}`),
    p(r`For spend regressed on age and income, the raw design matrix has $G$ with largest eigenvalue ${eRaw.lmax.toExponential(3)} and smallest eigenvalue ${eRaw.lmin.toExponential(3)}: the condition number is ${e2(kappaRaw)}. After standardising both predictors the eigenvalues become ${f(eZ.lmax, 4)} and ${f(eZ.lmin, 5)} and the condition number drops to ${f(kappaZ, 2)}. The large raw condition number comes from the income column: its entries are around 65,600 with a spread of 27,621, so the income direction in $G$ has an eigenvalue of order $10^9$ while the intercept direction has one of order 0.01.`),
    eq('Gradient descent step and stability limit', r`\beta_{t+1} = \beta_t - \eta\,\nabla L(\beta_t),\qquad L(\beta) = \frac{1}{n}\sum_{i=1}^{n}\big(\beta^{\top} a_i - y_i\big)^2,\qquad 0 < \eta < \frac{2}{\lambda_{\max}(G)}`),
    p(r`Gradient descent on mean squared error converges for a learning rate below $2/\lambda_{\max}$. With raw features that limit is about ${lrRawStable.toExponential(2)}: the income column has entries around 65,600, so the curvature along the income direction is of order $10^9$ and any step larger than a few $10^{-10}$ diverges. But the smallest eigenvalue is only ${eRaw.lmin.toExponential(2)}, so a step of that size makes almost no progress in the other directions: the stable and the useful learning rates differ by a factor of about ${e2(kappaRaw)}. With standardised features the limit is ${f(lrZStable, 3)}, a number of the same order as ordinary learning rates, and the condition number is only ${f(kappaZ, 1)}.`),
    table('Gradient-descent loss at selected iterations for spend ~ age + income (raw versus standardised predictors, learning rate η = 1e-10)', ['Iteration', 'Raw, η = 1e-10', 'Scaled, η = 1e-10'], gdRows),
    gdChart,
    p(r`At the same fixed learning rate of $10^{-10}$ the raw model falls from ${f(gdRawFixed.losses[0], 3)} to ${f(gdRawFixed.losses[200], 4)} and then stalls, still ${f(gdRawFixed.losses[200] - lossStar, 3)} above the least-squares optimum ${f(lossStar, 4)}, because the rate is below the ${lrRawStable.toExponential(2)} that the income column would allow and the remaining direction has eigenvalue ${eRaw.lmin.toExponential(2)}. The standardised model at the same rate barely moves — the loss only drops from ${f(gdZFixed.losses[0], 3)} to ${f(gdZFixed.losses[200], 3)} — because $10^{-10}$ is far below the ${f(lrZStable, 3)} that standardised features allow. The next example gives each problem a rate inside its own stability limit.`),
    example('How many steps does gradient descent need?',
      'For the standardised spend regression, the optimal loss is the least-squares residual MSE. Using a learning rate inside the stability limit of each problem (η = 0.3 for standardised features, η = 1e-10 for raw features), find the first iteration at which the loss is within 1% of the optimal loss, and compare with the raw problem.',
      [`optimal loss L* = ${f(lossStar, 6)}`, `initial loss L0 = ${f(L0, 4)} (all coefficients zero)`, `standardised eigenvalues: λmax = ${f(eZ.lmax, 4)}, λmin = ${f(eZ.lmin, 5)}, stability limit 2/λmax = ${f(lrZStable, 3)}, η = ${lrZUsed}`, `raw eigenvalues: λmax = ${eRaw.lmax.toExponential(3)}, λmin = ${eRaw.lmin.toExponential(3)}, stability limit 2/λmax = ${lrRawStable.toExponential(2)}, η = ${lrRawUsed}`],
      r`L(\beta_t) - L^* \le \big(1 - \eta\lambda_{\min}\big)^{2t}\big(L(\beta_0) - L^*\big) \quad\text{for } \eta \le \frac{2}{\lambda_{\max}}`,
      [r`Target loss: $L^* + 0.01(L_0 - L^*) = ${f(tol1, 6)}$.`, r`Standardised run at η = ${lrZUsed}: the loss first falls below the target at iteration ${hitZ} (loss ${f(gdZUsed.losses[hitZ], 6)}).`, r`Raw run at η = ${lrRawUsed}: the loss ${hitRaw < 0 ? 'never falls below the target within 200 steps; it stalls at about ' + f(gdRawUsed.losses[200], 4) : 'first falls below the target at iteration ' + hitRaw}.`, r`The contraction rate is governed by $\eta\lambda_{\min}$: with the largest stable rate $\eta = 2/\lambda_{\max}$ it equals $2\lambda_{\min}/\lambda_{\max} = 2/\kappa$, which for the raw problem is about ${e2(2 / kappaRaw)} per step, so the loss would need on the order of ${e2(Math.log(100) / (2 / kappaRaw))} steps to fall by a factor of 100; for the standardised problem it is ${f(2 / kappaZ, 4)} per step.`],
      r`${hitZ} steps for the standardised problem; ${hitRaw < 0 ? 'more than 200' : hitRaw + ' steps'} for the raw problem.`,
      r`The convergence rate of gradient descent depends on the condition number, not on the scale of the coefficients. Standardising is the cheapest way to make the condition number small when columns have very different units.`),
    p(r`A closed-form least-squares solution does not iterate, so scaling does not change the fitted values or $R^2$; it changes the coefficients and the numerical stability of solving for them. On this table the raw regression gives spend = ${f(olsR.beta[0], 4)} + ${olsR.beta[1].toExponential(3)} × age + ${olsR.beta[2].toExponential(3)} × income, while the standardised regression gives ${f(olsS.beta[0], 4)} + ${f(olsS.beta[1], 4)} × z(age) + ${f(olsS.beta[2], 4)} × z(income). Both have $R^2 = ${f(olsR.r2, 4)}$; the standardised coefficients are directly comparable, while the raw income coefficient is tiny because it is measured per single currency unit.`),
  ] },
  { id: 'advanced', title: 'Distances, Neighbours and Regularised Models', kind: 'advanced' as const, blocks: [
    p(r`Distance-based methods are the most direct victims of unscaled features. The Euclidean distance between two rows is the square root of a sum of squared differences across columns. A column whose standard deviation is 15,000 times larger than another's contributes roughly $15{,}000^2 = 2.25 \times 10^8$ times as much to the squared distance. Nearest neighbours, k-means centroids, radial-basis kernels and hierarchical clustering therefore silently ignore the small-unit columns until the features are scaled.`),
    eq('Euclidean distance between two rows', r`d(a, b) = \sqrt{\sum_{j=1}^{p} (a_j - b_j)^2},\qquad d^2 = \sum_{j=1}^{p} \frac{(a_j - b_j)^2}{s_j^2} \text{ after scaling by } s_j`),
    p(r`For the customer table, the raw distances from row 1 (age 25, income 32000) to rows 2, 3 and 4 are ${f(raw12, 0)}, ${f(raw13, 0)} and ${f(rawNN[1].dist, 0)}. Row 4 (age 29, income 39000, spend 3.9) is the nearest neighbour because it has the closest income; row 2 (age 32, income 48000, spend 5.8) is 16,000 away even though it is closer in spend than row 3. After standardisation the distances from row 1 become ${f(zNN[1].dist, 3)} (row 4), ${f(zNN[2].dist, 3)} (row 9) and ${f(zNN[3].dist, 3)} (row 2). Row 9 (age 34, income 45000, spend 4.8) overtakes row 2 because it is closer on age and spend, which the raw distance ignored.`),
    table('Nearest neighbours of row 1 (age 25, income 32000, spend 4.2): raw versus standardised', ['Rank', 'Raw: row', 'Raw: distance', 'Scaled: row', 'Scaled: distance'], nnRows),
    p(r`The ranking change is the practical symptom. A model that asks "who is like customer 1?" gets a different answer before and after scaling: raw, the answer is driven by income alone; scaled, it balances age, income and spend. The relative distance of rows 2 and 3 also changes: raw, row 2 is ${f(ratioRaw, 2)} times as far from row 1 as row 3 is; scaled, the ratio is ${f(ratioZ, 3)}.`),
    zScatter,
    h3('Regularised models and coefficient interpretation'),
    p(r`Ridge regression penalises the sum of squared coefficients. Because the penalty is applied to coefficients on the raw scale, it penalises a coefficient measured in per-currency units differently from one measured in per-year units: the income coefficient is naturally tiny (a change of one currency unit changes spend by about $10^{-4}$), so the penalty barely touches it, while the age coefficient is naturally larger and is shrunk more. Standardising the predictors first puts every coefficient on the scale of "spend change per one standard deviation of the predictor", so the penalty treats the predictors symmetrically.`),
    eq('Ridge objective on standardised features', r`\hat\beta = \arg\min_{\beta}\;\frac{1}{n}\sum_{i=1}^{n}\big(\beta_0 + \sum_{j=1}^{p} \beta_j z_{ij} - y_i\big)^2 + \lambda \sum_{j=1}^{p}\beta_j^2,\qquad \beta_j = \text{change in } y \text{ per one SD of } x_j`),
    p(r`The fitted ridge solution for a given $\lambda$ is $\hat\beta = (Z^{\top}Z + n\lambda I)^{-1} Z^{\top} y$ with centred columns. Standardising also makes the coefficients comparable: on the customer table the standardised ordinary least-squares coefficients are ${f(olsS.beta[1], 4)} for age and ${f(olsS.beta[2], 4)} for income, meaning that one standard deviation more age is associated with about ${f(olsS.beta[1], 2)} more spend and one standard deviation more income with about ${f(olsS.beta[2], 2)} more spend. On the raw scale the income coefficient is ${olsR.beta[2].toExponential(3)} per currency unit, which looks negligible until multiplied by an income difference of tens of thousands.`),
    table('Raw versus standardised least-squares coefficients for spend ~ age + income', ['Coefficient', 'Raw units', 'Standardised units'], [
      ['intercept', f(olsR.beta[0], 4), f(olsS.beta[0], 4)],
      ['age', f(olsR.beta[1], 6), f(olsS.beta[1], 4)],
      ['income', olsR.beta[2].toExponential(3), f(olsS.beta[2], 4)],
      ['R²', f(olsR.r2, 4), f(olsS.r2, 4)],
    ]),
    h3('Transforming new rows and inverting the scale'),
    p(r`A fitted scaler is applied to new rows with the stored parameters, not recomputed. Applying the standard scaler of the ten training rows to a new customer aged 45 with income 70000 and spend 6.0 gives z-scores (${f((45 - STD.center[0]) / STD.scale[0], 3)}, ${f((70000 - STD.center[1]) / STD.scale[1], 3)}, ${f((6.0 - STD.center[2]) / STD.scale[2], 3)}). A prediction made on the scaled features is converted back to spend units with the inverse of the affine map: $\hat y = \beta_0 + \sum_j \beta_j (x_j - c_j)/s_j = (\beta_0 - \sum_j \beta_j c_j/s_j) + \sum_j (\beta_j / s_j) x_j$. For the standardised regression above the implied raw-scale coefficients are ${f(olsS.beta[1] / STD.scale[0], 6)} per year of age and ${((obZ[2] as number) / STD.scale[1]).toExponential(3)} per currency unit, which matches the raw least-squares coefficients.`),
    eq('Inverse of standardisation for predictions', r`\hat y = \beta_0 + \sum_{j=1}^{p} \beta_j \frac{x_j - c_j}{s_j} = \Big(\beta_0 - \sum_{j=1}^{p} \frac{\beta_j c_j}{s_j}\Big) + \sum_{j=1}^{p} \frac{\beta_j}{s_j}\, x_j`),
    example('Reversing a standardised prediction',
      'The standardised least-squares fit is spend = ' + f(olsS.beta[0], 4) + ' + ' + f(olsS.beta[1], 4) + ' × z(age) + ' + f(olsS.beta[2], 4) + ' × z(income). Convert it to raw units and predict the spend of a customer aged 45 with income 70000.',
      [`centres: ${STD.center.slice(0, 2).map(v => f(v, 4)).join(', ')}`, `scales: ${STD.scale.slice(0, 2).map(v => f(v, 4)).join(', ')}`, `z(age) = ${f((45 - STD.center[0]) / STD.scale[0], 4)}, z(income) = ${f((70000 - STD.center[1]) / STD.scale[1], 4)}`],
      r`\hat y = \beta_0 + \beta_1\frac{45 - ${f(STD.center[0], 2)}}{${f(STD.scale[0], 4)}} + \beta_2\frac{70000 - ${f(STD.center[1], 1)}}{${f(STD.scale[1], 1)}}`,
      [r`Raw-scale coefficients: intercept ${f(olsS.beta[0] - olsS.beta[1] * STD.center[0] / STD.scale[0] - olsS.beta[2] * STD.center[1] / STD.scale[1], 4)}, age ${f(olsS.beta[1] / STD.scale[0], 6)}, income ${((obZ[2] as number) / STD.scale[1]).toExponential(3)}.`, r`Prediction on the z scale: ${f(olsS.beta[0], 4)} + ${f(olsS.beta[1], 4)} × ${f((45 - STD.center[0]) / STD.scale[0], 4)} + ${f(olsS.beta[2], 4)} × ${f((70000 - STD.center[1]) / STD.scale[1], 4)} = ${f(olsS.beta[0] + olsS.beta[1] * (45 - STD.center[0]) / STD.scale[0] + olsS.beta[2] * (70000 - STD.center[1]) / STD.scale[1], 4)}.`, r`The same value is obtained from the raw-scale equation, which is the check that the inverse was applied correctly.`],
      r`Predicted spend ${f(olsS.beta[0] + olsS.beta[1] * (45 - STD.center[0]) / STD.scale[0] + olsS.beta[2] * (70000 - STD.center[1]) / STD.scale[1], 3)} on the original scale.`,
      r`Scaling is an affine change of coordinates. Any linear prediction can be converted back to the original units; what cannot be recovered is the information lost by a non-invertible step such as clipping or binning, which is not part of affine scaling.`),
    note('warn', 'Fit on training data, apply everywhere else', r`The centre and scale are estimated from data. If they are computed on the full dataset before the training and test split, the test rows influence the training features; the effect on the score is usually small for scaling but the procedure is wrong and the Data Preprocessing planet quantifies it. Store the fitted centre and scale with the model, apply them unchanged to validation, test and production rows, and refit them inside each cross-validation fold.`),
  ] },
  { id: 'applications', title: 'Choosing a Scaler, Pipelines and Pitfalls', kind: 'applications' as const, blocks: [
    p(r`Scaling is a small step with large practical consequences and a handful of well-known traps. The table below summarises which models need it, which are indifferent and which are harmed by the wrong choice.`),
    table('Models and their sensitivity to feature scaling', ['Model family', 'Sensitive to scaling?', 'Reason', 'Default choice'], [
      ['k-nearest neighbours, k-means, hierarchical clustering', 'Yes, strongly', 'Euclidean distances add squared differences across columns', 'Standard; robust if outliers'],
      ['PCA, LDA, ridge and lasso, logistic regression with penalty', 'Yes', 'Variance, coefficients and penalties depend on units', 'Standard'],
      ['Gradient descent on any smooth loss', 'Yes, for speed', 'Condition number of the Hessian depends on units', 'Standard'],
      ['SVM with RBF kernel', 'Yes, strongly', 'Kernel width is a distance scale', 'Standard'],
      ['Decision trees, random forests, gradient-boosted trees', 'No', 'Splits depend only on the order of values', 'None needed'],
      ['Naive Bayes (Gaussian)', 'No, in theory', 'Each class-conditional density is fitted per feature', 'None needed; standard for numerical stability'],
      ['Neural networks', 'Yes', 'Gradient flow and initialisation assume comparable inputs', 'Standard or min-max'],
    ]),
    eq('Pipeline: fit on train, transform both', r`\phi = \mathrm{fit}(X_{\text{train}}),\qquad \tilde X_{\text{train}} = \phi(X_{\text{train}}),\qquad \tilde X_{\text{test}} = \phi(X_{\text{test}})`),
    code('python', `from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler, MinMaxScaler, RobustScaler, MaxAbsScaler
from sklearn.linear_model import Ridge
from sklearn.model_selection import cross_val_score

# The scaler lives inside the pipeline: every cross-validation fold fits it on the training folds only.
model = Pipeline([
    ("scale", StandardScaler()),      # or MinMaxScaler(), MaxAbsScaler(), RobustScaler()
    ("ridge", Ridge(alpha=1.0)),
])
scores = cross_val_score(model, X, y, cv=5, scoring="r2")
model.fit(X_train, y_train)
# The fitted parameters are stored on the scaler and reused for any new row:
# model.named_steps["scale"].mean_, .scale_
new_rows = model.named_steps["scale"].transform(X_new)
`, 'A scikit-learn pipeline keeps the scaler inside the training folds and stores the fitted centre and scale with the model, so new rows are transformed with the training parameters.'),
    p(r`The same idea in a few lines without a library: compute the centre and scale on the training matrix, apply them to the training and test matrices, and keep them in a dictionary or a model object. The laboratory does exactly this with the shared functions fitScaler and applyScaler.`),
    h3('Common pitfalls'),
    list([
      'Fitting the scaler on the full dataset, including the test rows, before splitting: the test distribution leaks into the training features. Fit on training rows only.',
      'Recomputing the scaler on each new batch at prediction time: a single row has standard deviation zero, and a batch of ten rows has a different centre from the training set, so the same customer gets different features on different days. Use the stored parameters.',
      'Using min-max scaling on a column with one extreme outlier: the outlier sets the range and compresses all other values into a tiny interval near zero. Check for outliers first or use robust scaling.',
      'Scaling the target variable by accident: scaling applies to features. A scaled target changes the units of the prediction and must be inverted before reporting; it is sometimes useful for gradient descent but is a separate decision.',
      'Scaling a constant column: the standard deviation is zero and the division is undefined. Store a scale of 1 for constant columns so they map to 0, which is what the shared scaler does.',
      'Scaling after one-hot encoding: one-hot columns are already 0/1 indicators; standardising them changes their interpretation and is usually unnecessary for linear models, although it is harmless for distance-based models. Standardising the numeric columns only is the usual rule.',
      'Scaling before creating interaction or polynomial features versus after: standardise the inputs first, then build products; products of raw variables are dominated by the larger-unit variable.',
      'Forgetting that scaling does not remove skew or outliers: a right-skewed column remains right-skewed after z-score standardisation. A log or Box-Cox transform changes the shape; scaling only changes the unit.',
    ], true),
    h3('Limitations and scope'),
    p(r`This planet treats column-wise affine scaling of dense numeric features. Row-wise normalisation (unit-norm scaling of each row, as in text embeddings and cosine similarity) is a different operation: it divides each row by its own norm so that only direction matters. Quantile or rank-based transformations (mapping each value to its percentile) are monotone but not affine; they are a feature-engineering transformation, covered with other nonlinear transforms. And scaling is not a substitute for handling outliers, missing values or skewed distributions: a robust scaler makes outliers less influential but does not remove them, and standardisation assumes the spread is a meaningful unit.`),
    details('Checklist before fitting a model', [
      list([
        'Inspect each numeric column: mean, standard deviation, minimum, maximum, median, IQR and count of zeros.',
        'Choose the scaler from the model family and the column distribution, not by habit.',
        'Put the scaler inside a pipeline so that it is fitted on the training folds only.',
        'Store the fitted centre and scale with the model and reuse them for every new row.',
        'Convert predictions back to the original units and report them on that scale.',
        'Compare the condition number or training curve before and after scaling for gradient-based models.',
        'For distance-based models, check that the nearest-neighbour ranking makes sense in domain terms after scaling.',
      ], true),
    ]),
  ] },
  { id: 'lab', title: 'Feature Scaling Laboratory', kind: 'lab' as const, blocks: [
    lab(),
    p(r`The laboratory uses the same ten-row customer table as the guide. Pick a transformation — none, standard, min-max, max-abs or robust — and the table shows every transformed feature value next to the raw ones, with the column means, standard deviations and ranges. A scatter panel shows age against income before and after the transformation; a nearest-neighbour panel ranks the four nearest rows to a chosen probe before and after scaling; and a gradient-descent panel runs full-batch descent on spend ~ age + income at a learning rate you set, showing raw and standardised loss side by side.`),
    list([
      'Choose standard scaling and confirm that every column has mean 0 and standard deviation 1 in the statistics grid.',
      'Switch to min-max and look at the ranges: each column now spans [0, 1] but the means differ from 0.5 because the distributions are not uniform.',
      'Switch to robust and compare the centre (median) and scale (IQR) with the mean and standard deviation in the raw-statistics table.',
      'In the nearest-neighbour panel choose row 1 as the probe: raw, the neighbours are ordered by income; after standard scaling, row 9 overtakes row 2.',
      'In the gradient-descent panel the rate starts at η = 10^−10: the raw loss drops from 41.5 to about 0.75 and then stalls there, while the standardised loss barely moves. Raise η to 10^−9 or above and the raw loss overflows (the plotted value hits the 10^6 cap); at η = 10^−2 the standardised run reaches the optimum 0.1426 within 200 steps, and it still converges until η passes about 1.1, where the standardised run overflows too.',
      'Read the condition numbers in the statistics grid: about 3.6 × 10^11 raw against about 185 standardised for age and income.',
    ]),
    note('info', 'What the lab computes', r`The lab calls fitScaler and applyScaler for the four transformations, columnStats for the column summary, nearestNeighbours for the raw and scaled rankings, gramCondition for the condition number of the normal-equation matrix, and gdPath for full-batch gradient descent from zero coefficients on the mean squared error of spend on [1, age, income]. The scatter plots are drawn from the transformed rows. The learning-rate slider sets η = 10^e with e from −12 to 0; the loss axis is capped at 10^6 for display and values at the cap mean the run has overflowed.`),
  ] },
  { id: 'practice', title: 'Practice and References', kind: 'practice' as const, blocks: [
    quiz([
      { q: 'A column has mean 50 and sample standard deviation 10. What is the z-score of the value 65?', options: ['0.65', '1.5', '15', '6.5'], correct: 1, why: '(65 − 50) / 10 = 1.5.' },
      { q: 'Which scaler maps every value into [0, 1] with the minimum at 0 and the maximum at 1?', options: ['Standard (z-score)', 'Min-max', 'Max-abs', 'Robust'], correct: 1, why: 'Min-max computes (x − min) / (max − min); standardisation gives mean 0 and sd 1, not a fixed range.' },
      { q: 'Which scaler is most robust to a single extreme outlier in a column?', options: ['Standard, because it uses all values', 'Min-max, because it divides by the range', 'Robust, because the median and IQR depend only on the middle of the data', 'Max-abs, because it keeps the sign'], correct: 2, why: 'The median and IQR are order statistics of the middle of the data; an extreme value changes neither the median nor the quartiles much, whereas the mean, standard deviation, range and maximum are all affected.' },
      { q: 'On the customer table, the raw standard deviations are age 11.97, income 27621 and spend 1.78. Which column dominates a raw Euclidean distance?', options: ['Age', 'Income', 'Spend', 'All equally'], correct: 1, why: 'Squared differences are dominated by the column with the largest standard deviation, income, which is about 15,500 times spend.' },
      { q: 'The raw normal-equation matrix for spend ~ age + income has condition number about 3.6 × 10^11 and the standardised one about 185. What does this imply for gradient descent?', options: ['Gradient descent converges at the same speed in both cases', 'The stable learning rate is far smaller for raw features and convergence is far slower', 'The raw optimum is worse than the standardised optimum', 'Gradient descent cannot be applied to standardised features'], correct: 1, why: 'Stability needs η < 2/λmax, which is about 4 × 10^−10 raw against 1.1 scaled, and the convergence rate depends on 2/(κ + 1). The optimum is the same.' },
      { q: 'After standard scaling, the nearest neighbour of row 1 changes from row 4 (raw) to row 4 (scaled) but row 9 overtakes row 2. Why?', options: ['Because scaling changes the data', 'Because raw distances are dominated by income, while scaled distances weigh age, income and spend comparably', 'Because row 2 was removed', 'Because standardisation reorders the rows'], correct: 1, why: 'Scaling changes the units in which differences are measured. Row 9 is closer to row 1 on age and spend but farther on income; raw distance sees only income.' },
      { q: 'Why must a fitted scaler be stored and reused rather than refitted on new rows?', options: ['Refitting is slower', 'A single new row has zero standard deviation and a batch would get different centres, so the same customer would be encoded differently', 'Refitting is impossible in numpy', 'Because new rows have no outliers'], correct: 1, why: 'The scaler parameters are part of the fitted model. Recomputing them on prediction data changes the meaning of every feature and breaks the model.' },
      { q: 'A constant column is passed to a standard scaler. What should happen?', options: ['The standard deviation is zero and division is undefined; the column should map to 0 with scale set to 1', 'The column should be dropped silently', 'The standard deviation is set to 0 and values become infinite', 'The scaler should throw an error and stop'], correct: 0, why: 'A constant column carries no information. Storing scale 1 maps it to zero without a division by zero; the shared scaler does this.' },
      { q: 'Which model family is invariant to any monotone per-column scaling?', options: ['k-nearest neighbours', 'Ridge regression', 'Decision trees', 'PCA'], correct: 2, why: 'Tree splits compare a feature with a threshold and depend only on the order of values, which monotone scaling preserves. Distance, penalty and variance-based methods are not invariant.' },
      { q: 'Why does ridge regression on raw features penalise predictors unequally?', options: ['Because the penalty is random', 'Because the penalty applies to coefficients in their natural units, which differ across columns', 'Because ridge ignores the intercept', 'Because raw features are always correlated'], correct: 1, why: 'A coefficient measured per currency unit is naturally tiny and barely penalised, while one measured per year is larger; standardising puts all coefficients on the per-standard-deviation scale so the penalty is symmetric.' },
    ]),
    exercises([
      { level: 'basic', q: 'A column has values 2, 4, 6, 8, 10. Compute its min-max scaled values.', hint: 'min = 2, max = 10, range = 8.', answer: 'Subtract 2 and divide by 8: 0, 0.25, 0.5, 0.75, 1.' },
      { level: 'basic', q: 'A column has values −4, 2, 6. Compute its max-abs scaled values.', hint: 'max |x| = 6.', answer: 'Divide by 6: −0.667, 0.333, 1.' },
      { level: 'intermediate', q: 'A column has values 1, 2, 3, 4, 100. Compute the mean and sample standard deviation, then the z-score of 100. Compare with the robust z-score using the median and IQR.', hint: 'Median = 3; Q1 and Q3 for five values are 2 and 4 with linear interpolation.', answer: 'Mean = 22, sample sd = 43.94, z(100) = 1.775. Median = 3, IQR = 2, robust score = (100 − 3)/2 = 48.5. The standard scaler hides the outlier (1.78 sd), the robust scaler exposes it (48.5 IQRs).' },
      { level: 'intermediate', q: 'The customer table has income mean 65600 and sample standard deviation 27621.25. A new customer earns 90000. What is the z-score of the income?', hint: 'z = (x − mean) / sd.', answer: '(90000 − 65600) / 27621.25 = 0.8834.' },
      { level: 'challenge', q: 'A colleague standardises the features, fits ridge with λ = 1, then reports the coefficient of income as 0.07 "per unit of income". What is wrong and how would you report it?', hint: 'Think about the units of a coefficient on standardised features.', answer: 'The coefficient is per one standard deviation of income (about 27,621 currency units on the training data), not per currency unit. To report per currency unit divide by the training standard deviation: 0.07 / 27621.25 ≈ 2.5 × 10^−6. Report both the unit and the standard deviation used.' },
      { level: 'challenge', q: 'A k-means model on unscaled data puts almost all points in clusters defined by a single column, and after standardising the clusters look different. Explain why and say whether scaling changed the algorithm or the answer to a different question.', hint: 'Consider the objective of k-means.', answer: 'k-means minimises within-cluster sum of squared Euclidean distances. On raw data the column with the largest variance contributes almost all of that sum, so clusters are defined by it; after scaling each column contributes according to its correlation structure instead. The algorithm is unchanged; scaling changed which notion of similarity the objective measures, and the scaled answer is the one that treats the columns as comparably important.' },
    ]),
    refs([
      'Géron, A. (2022). Hands-On Machine Learning with Scikit-Learn, Keras, and TensorFlow (3rd ed.). O’Reilly Media.',
      'Hastie, T., Tibshirani, R., & Friedman, J. (2009). The Elements of Statistical Learning (2nd ed.). Springer. https://doi.org/10.1007/978-0-387-84858-7',
      'Bishop, C. M. (2006). Pattern Recognition and Machine Learning. Springer.',
      'Boyd, S., & Vandenberghe, L. (2004). Convex Optimization. Cambridge University Press. https://doi.org/10.1017/CBO9780511804441',
      'Nocedal, J., & Wright, S. J. (2006). Numerical Optimization (2nd ed.). Springer.',
      'sklearn developers. Preprocessing data. scikit-learn User Guide. https://scikit-learn.org/stable/modules/preprocessing.html',
      'sklearn developers. Pipeline and ColumnTransformer. scikit-learn User Guide. https://scikit-learn.org/stable/modules/compose.html',
    ]),
  ] },
]

const content: PlanetContent = planet({
  id: 'scaling',
  title: 'Feature Scaling',
  subtitle: 'Standardisation, min-max, max-abs and robust scaling, and why units change distances and convergence',
  intro: r`Features come in different units: years, currency, ratings. This planet derives the four common column scalers — z-score standardisation, min-max, max-abs and robust scaling — and shows on a reproducible ten-row customer table exactly how each changes every feature value. It connects scaling to the conditioning of the least-squares problem, to the convergence of gradient descent at a fixed learning rate, to nearest-neighbour rankings and to the symmetry of ridge penalties. The interactive laboratory lets you switch transformation and watch the values, statistics, neighbour order and gradient-descent path change together.`,
}, chapters)

export default content

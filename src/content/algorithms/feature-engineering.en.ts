import { p, h3, eq, def, note, list, table, example, code, quiz, exercises, refs, lab, chart, details, r, planet } from './helpers'
import {
  boxCox, yeoJohnson, boxCoxLambda, yeoJohnsonLambda, equalWidthBins, quantileBins, polyFeatures, interactionFeatures, cyclicalEncode,
  minMaxScale, robustScale, targetEncode, hashBucket, mutualInformation, chiSquareStat, varianceThreshold, correlationWithTarget, r2Score, cvR2, olsMulti,
  syntheticHouses,
} from '../../ml/dataprep'
import { seededLogNormal, skewness, summarise, median } from '../../ml/datasci'
import type { PlanetContent } from '../types'

const f = (x: number, d = 2) => (Number.isFinite(x) ? x.toFixed(d) : '—')
const mean = (v: number[]): number => v.reduce((a, b) => a + b, 0) / v.length

// Skewed sample used for transformation examples.
const LOGN = seededLogNormal(400, 42)
const sl = summarise(LOGN)
const bc = boxCoxLambda(LOGN)
const yj = yeoJohnsonLambda([-5, -1, 0, 0.5, 1, 2, 4, 8, 16, 40])
const MIXED = [-5, -1, 0, 0.5, 1, 2, 4, 8, 16, 40]
const profileAt = (lam: number): number => bc.profile.find(pt => Math.abs(pt.lambda - lam) < 1e-9)?.loglik ?? NaN
const profileRows = [-1, -0.5, 0, 0.5, 1, 2].map(lam => [String(lam), f(profileAt(lam), 2), String(lam === 0 ? 'log transform' : lam === 0.5 ? 'square root' : lam === -1 ? 'reciprocal' : lam === 1 ? 'no transform' : lam === -0.5 ? 'reciprocal square root' : 'squared')])
const bc08 = boxCox([1, 2, 4, 8], 0.5), bcLog = boxCox([1, 2, 4, 8], 0)
const yjHalf = yeoJohnson(MIXED, 0.5)

// Reproducible house-price table: right-skewed price, log(price) linear in the features.
const H = syntheticHouses(120, 5)
const logP = H.price.map(Math.log)
const sp = summarise(H.price)
const houseLambda = boxCoxLambda(H.price)
const rawFit = olsMulti(H.area.map(a => [a]), H.price)
const logFit = olsMulti(H.area.map(a => [a]), logP)
const degStats = [1, 2, 3, 4].map(deg => {
  const X = polyFeatures(H.area, deg)
  const fr = olsMulti(X, H.price), fl = olsMulti(X, logP)
  return { deg, rawTrain: fr.r2, rawCv: cvR2(X, H.price, 5, 0), logTrain: fl.r2, logCv: cvR2(X, logP, 5, 0) }
})
const degreeRows = degStats.map(d => [String(d.deg), f(d.rawTrain, 4), f(d.rawCv, 4), f(d.logTrain, 4), f(d.logCv, 4)])
const rawCvByDegree = [1, 2, 3, 4].map(deg => cvR2(polyFeatures(H.area, deg), H.price, 5, 0))

// Binning of distance.
const ew = equalWidthBins(H.distance, 4), qb = quantileBins(H.distance, 4)
const meanPriceByBin = (bin: number[]) => [0, 1, 2, 3].map(b => {
  const idx = bin.map((x, i) => (x === b ? i : -1)).filter(i => i >= 0)
  return idx.reduce((s, i) => s + H.price[i], 0) / idx.length
})
const ewPrice = meanPriceByBin(ew.bin), qbPrice = meanPriceByBin(qb.bin)
const binRows = [0, 1, 2, 3].map(b => [
  `${f(ew.edges[b], 2)} to ${f(ew.edges[b + 1], 2)}`, String(ew.bin.filter(x => x === b).length), f(ewPrice[b], 1),
  `${f(qb.edges[b], 2)} to ${f(qb.edges[b + 1], 2)}`, String(qb.bin.filter(x => x === b).length), f(qbPrice[b], 1),
])

// Interaction and feature-set progression.
const inter = interactionFeatures(H.area.map((a, i) => [a, H.rooms[i]]), ['area', 'rooms'])
const te10 = targetEncode(H.neighbourhood, H.price, 10)
const featureSets: { name: string; X: number[][] }[] = [
  { name: 'area', X: H.area.map(a => [a]) },
  { name: '+ rooms, age, distance', X: H.area.map((a, i) => [a, H.rooms[i], H.age[i], H.distance[i]]) },
  { name: '+ quadratic area', X: H.area.map((a, i) => [a, a * a, H.rooms[i], H.age[i], H.distance[i]]) },
  { name: '+ target encoding', X: H.area.map((a, i) => [a, H.rooms[i], H.age[i], H.distance[i], te10.mapping[H.neighbourhood[i]]]) },
]
const setResults = featureSets.map(s => {
  const fit = olsMulti(s.X, logP)
  return { name: s.name, p: s.X[0].length, train: fit.r2, adj: fit.adjR2, cv: cvR2(s.X, logP, 5, 0) }
})
const setRows = setResults.map(s => [s.name, String(s.p), f(s.train, 4), f(s.adj, 4), f(s.cv, 4)])

// Target encoding and smoothing.
const smoothGrid = [0, 5, 10, 25, 50, 100, 500]
const smoothVals = smoothGrid.map(m => targetEncode(H.neighbourhood, H.price, m).mapping['B'])
const smoothRows = smoothGrid.map((m, i) => {
  const t = targetEncode(H.neighbourhood, H.price, m)
  return [String(m), f(t.mapping['B'], 2), f(t.mapping['A'], 2), f(t.mapping['E'], 2)]
})
const loo10 = targetEncode(H.neighbourhood, H.price, 10, true)
const nB = H.neighbourhood.filter(v => v === 'B').length
const sumB = H.neighbourhood.reduce((s, v, i) => s + (v === 'B' ? H.price[i] : 0), 0)
const uniqueCat = ['a', 'b', 'c']
const uniqueY = [1, 2, 3]
const leakIn = targetEncode(uniqueCat, uniqueY, 0, false).encoded
const leakLoo = targetEncode(uniqueCat, uniqueY, 0, true).encoded
const leakLooSmooth = targetEncode(uniqueCat, uniqueY, 10, true).encoded

// Screening statistics.
const corr = correlationWithTarget(H.area.map((a, i) => [a, H.rooms[i], H.age[i], H.distance[i]]), H.price)
const vars = varianceThreshold(H.area.map((a, i) => [a, H.rooms[i]]))
const priceBins = equalWidthBins(H.price, 3).bin
const miNb = mutualInformation(H.neighbourhood, priceBins)
const contingency = ['A', 'B', 'C', 'D', 'E'].map(nb => [0, 1, 2].map(b => H.neighbourhood.filter((v, i) => v === nb && priceBins[i] === b).length))
const chi = chiSquareStat(contingency)

const scatterChart = chart({
  title: 'House price against area: a curved relationship on the raw scale',
  xLabel: 'area (square metres)', yLabel: 'price (thousand currency units)',
  caption: `120 synthetic houses. Raw price rises exponentially with area, so a straight line through the raw values underfits: the linear fit has R² ${f(rawFit.r2, 4)} against ${f(logFit.r2, 4)} for a straight line through log(price). The spread also widens with area, a sign that a multiplicative model is more natural.`,
  series: [{ name: 'houses', kind: 'scatter' as const, pts: H.area.map((a, i) => [a, H.price[i]] as [number, number]) }],
})
const profileChart = chart({
  title: 'Box-Cox profile log-likelihood for the log-normal sample (n = 400)',
  xLabel: 'lambda', yLabel: 'profile log-likelihood',
  caption: `Profile log-likelihood over lambda from −2 to 2 for 400 draws from a log-normal distribution with sigma = 0.6. The maximum is at lambda = ${f(bc.lambda, 3)}, essentially the log transform (lambda = 0), where the log-likelihood is ${f(bc.loglik, 2)}; at lambda = 0 it is ${f(profileAt(0), 2)}.`,
  series: [{ name: 'profile log-likelihood', kind: 'line' as const, pts: bc.profile.map(pt => [pt.lambda, pt.loglik] as [number, number]) }],
})
const degreeChart = chart({
  title: 'Cross-validated R² for polynomial degree on the raw price scale',
  xLabel: 'polynomial degree', yLabel: '5-fold CV R²', xCats: ['1', '2', '3', '4'],
  caption: `Raw price fitted on area alone with polynomial degree 1 to 4: 5-fold cross-validated R² ${rawCvByDegree.map(v => f(v, 4)).join(', ')}. Degree 2 captures the curvature and improves on the line, while degrees 3 and 4 add terms that fit training noise and lose cross-validated accuracy.`,
  series: [{ name: 'CV R²', kind: 'bar' as const, pts: rawCvByDegree.map((v, i) => [i, +v.toFixed(4)] as [number, number]) }],
})
const teChart = chart({
  title: 'Smoothed target encoding of neighbourhood B as the smoothing constant varies',
  xLabel: 'smoothing m', yLabel: 'encoded value for B', xCats: smoothGrid.map(String),
  caption: `Raw mean price of B is ${f(smoothVals[0], 2)} (n = ${nB}) and the overall prior is ${f(te10.prior, 2)}. As the smoothing constant grows from 0 to 500 the encoding shrinks toward the prior: ${smoothGrid.map((m, i) => `m = ${m}: ${f(smoothVals[i], 2)}`).join(', ')}.`,
  series: [{ name: 'encoded value', kind: 'bar' as const, pts: smoothVals.map((v, i) => [i, +v.toFixed(2)] as [number, number]) }],
})
const setChart = chart({
  title: 'Cross-validated R² as engineered features are added (log price)',
  xLabel: 'feature set', yLabel: '5-fold CV R²', xCats: ['area', '+ rooms/age/dist', '+ quadratic area', '+ target enc.'],
  caption: `5-fold cross-validated R² on log(price): area alone ${f(setResults[0].cv, 4)}; adding rooms, age and distance ${f(setResults[1].cv, 4)}; adding a quadratic area term ${f(setResults[2].cv, 4)}; adding the target encoding of neighbourhood ${f(setResults[3].cv, 4)}. The quadratic term does not help once the target is on the log scale, while the neighbourhood encoding does.`,
  series: [{ name: 'CV R²', kind: 'bar' as const, pts: setResults.map((s, i) => [i, +s.cv.toFixed(4)] as [number, number]) }],
})

const chapters = [
  { id: 'foundations', title: 'Features Are the Interface Between Data and Model', kind: 'fundamentals' as const, blocks: [
    p(r`A model never sees the raw world; it sees the feature matrix we hand it. Feature engineering is the design of that matrix: choosing which variables to include, transforming them so that their relationship with the target is easier to learn, combining them into new variables that encode domain knowledge, and encoding categorical variables so that a numerical model can use them. A good feature can turn a problem that needs a complex model into one a linear model solves well; a poorly designed feature can hide the signal or leak the answer.`),
    def('Feature', r`A measurable input variable used by a model, derived from the raw data by selection, transformation or combination. The complete set of features for one observation forms a row of the design matrix.`),
    def('Feature engineering', r`The process of creating, transforming and selecting features from raw data so that the structure relevant to the prediction task is represented in a form the model can learn from, while avoiding leakage of information the model would not have at prediction time.`),
    p(r`Formally, feature engineering is a map from raw inputs to model inputs. If the raw observation is a vector $x$, the model works with $\phi(x)$, and a linear model in the engineered space is $\hat y = w^{\top}\phi(x) + b$. This is linear in the parameters $w$ but generally nonlinear in the raw inputs $x$: a polynomial feature, an interaction or a log transform lets a linear model represent a curved or multiplicative relationship without changing the fitting algorithm.`),
    eq('Feature map and linear model in engineered space', r`\phi: \mathbb{R}^{p} \to \mathbb{R}^{q},\qquad \hat y(x) = w^{\top}\phi(x) + b = \sum_{j=1}^{q} w_j\,\phi_j(x) + b`),
    table('Feature types and their default handling', ['Feature type', 'Example', 'Default handling', 'Watch out for'], [
      ['Continuous numeric', 'Area, age, temperature', 'Standardise or scale; transform if skewed or curved', 'Outliers and heavy tails; units differ across features'],
      ['Count', 'Number of rooms, visits', 'Keep as numeric, or log(1 + count) if very skewed', 'Long right tails; zeros'],
      ['Nominal categorical', 'Neighbourhood, product category', 'One-hot encoding, or target encoding for high cardinality', 'The dummy trap; rare categories; unseen categories at test time'],
      ['Ordinal categorical', 'Education level, satisfaction rating', 'Ordinal encoding with the correct order', 'Assuming equal spacing between levels'],
      ['Cyclical', 'Hour of day, month of year', 'Sine and cosine of the angle', 'Treating 23:00 and 00:00 as far apart'],
      ['Datetime', 'Timestamp of an event', 'Expand into components, elapsed time, cyclical parts, flags', 'Leakage from future timestamps'],
      ['Text', 'Review, description', 'Bag of words, TF-IDF, hashing or embeddings', 'Vocabulary built on the full data leaks test information'],
      ['Interaction', 'Product of area and rooms', 'Multiply or combine related features', 'Combinatorial explosion of terms'],
    ]),
    p(r`The house-price table used throughout this planet makes the role of the target scale visible. Price is generated multiplicatively, so its raw distribution is right-skewed: mean ${f(sp.mean, 2)}, median ${f(sp.median, 2)}, standard deviation ${f(sp.sd, 2)} and skewness ${f(sp.skewness, 3)}. Its logarithm is almost symmetric, with skewness ${f(skewness(logP), 4)}. A straight-line model of price on area explains ${f(rawFit.r2 * 100, 1)}% of the variance on the raw scale, while a straight line of log price on area explains ${f(logFit.r2 * 100, 1)}%. The features are identical; only the target has been transformed, and the model fits much better because the transformation matches how the data were generated.`),
    scatterChart,
    p(r`The scatter shows both symptoms of the wrong scale: the relationship bends upward and the vertical spread grows with area. A polynomial in area can bend the line to fit the curve on the raw scale, and the next chapters show how far that goes; transforming the target removes the curvature at a stroke. Neither choice is universally better. The transformation must be fitted inside the training data, its inverse is needed to report predictions on the original scale, and some models or loss functions are defined only on positive targets.`),
    example('Raw price versus log price on the same feature',
      'For the 120 synthetic houses, compare the skewness of price and log(price) and the R² of a simple linear regression of each on area alone.',
      [`price: mean ${f(sp.mean, 2)}, median ${f(sp.median, 2)}, sd ${f(sp.sd, 2)}, skewness ${f(sp.skewness, 3)}`, `log(price): skewness ${f(skewness(logP), 4)}`, `raw regression: price = ${f(rawFit.beta[0], 3)} + ${f(rawFit.beta[1], 3)} × area, R² = ${f(rawFit.r2, 4)}`, `log regression: log(price) = ${f(logFit.beta[0], 3)} + ${f(logFit.beta[1], 4)} × area, R² = ${f(logFit.r2, 4)}`],
      r`\mathrm{skew}(p) = \frac{n}{(n-1)(n-2)}\sum_{i=1}^{n}\Big(\frac{p_i - \bar p}{s_p}\Big)^3,\qquad R^2 = 1 - \frac{\sum_i (y_i - \hat y_i)^2}{\sum_i (y_i - \bar y)^2}`,
      [r`Raw price is strongly right-skewed: skewness ${f(sp.skewness, 3)}, mean ${f(sp.mean, 2)} well above median ${f(sp.median, 2)}.`, r`Log price is almost symmetric: skewness ${f(skewness(logP), 4)}.`, r`Raw linear fit: $R^2 = ${f(rawFit.r2, 4)}$; the line misses the curvature.`, r`Log linear fit: $R^2 = ${f(logFit.r2, 4)}$, an improvement of ${f((logFit.r2 - rawFit.r2) * 100, 1)} percentage points on the same single feature.`],
      r`Skewness falls from ${f(sp.skewness, 2)} to ${f(skewness(logP), 3)} and R² rises from ${f(rawFit.r2, 3)} to ${f(logFit.r2, 3)} with the same predictor.`,
      r`The target transformation made the relationship linear and stabilised the variance. On the original scale the log model is multiplicative: each extra square metre multiplies expected price by about ${f(Math.exp(logFit.beta[1]), 4)}, a ${f((Math.exp(logFit.beta[1]) - 1) * 100, 2)}% increase.`),
    note('info', 'Synthetic data in this planet', r`The house table is generated by the shared numeric core from a fixed seed: area, rooms, age, distance and neighbourhood are drawn from simple distributions, and log(price) is a linear function of them plus noise. A log-normal sample with seed 42 supplies the skewed variable for the transformation examples. Because the data-generating process is known, the guide and the lab can show exactly which engineered features recover it and which only add noise.`),
  ] },
  { id: 'concepts', title: 'Transformations: Box-Cox, Yeo-Johnson and Binning', kind: 'concepts' as const, blocks: [
    p(r`Transformations change the scale of a variable while preserving the order of its values. A log transform compresses a long right tail; a square root is milder; a reciprocal turns large values into small ones. The Box-Cox family collects the power transforms into a single formula with a parameter lambda, chosen from the data by maximum likelihood so that the transformed variable is as close to normal as possible. The Yeo-Johnson family extends the same idea to variables that contain zero or negative values.`),
    eq('Box-Cox transformation (x > 0)', r`z_i(\lambda) = \begin{cases} \dfrac{x_i^{\lambda} - 1}{\lambda}, & \lambda \neq 0,\\[4pt] \ln x_i, & \lambda = 0. \end{cases}`),
    eq('Yeo-Johnson transformation (all real x)', r`z_i(\lambda) = \begin{cases} \dfrac{(x_i + 1)^{\lambda} - 1}{\lambda}, & x_i \ge 0,\; \lambda \neq 0,\\[4pt] \ln(x_i + 1), & x_i \ge 0,\; \lambda = 0,\\[4pt] -\dfrac{(1 - x_i)^{2 - \lambda} - 1}{2 - \lambda}, & x_i < 0,\; \lambda \neq 2,\\[4pt] -\ln(1 - x_i), & x_i < 0,\; \lambda = 2. \end{cases}`),
    p(r`The parameter lambda is estimated by profile likelihood. For a given lambda the transformed values $z_i(\lambda)$ are computed, and the log-likelihood of a normal model for them is evaluated including the Jacobian of the transformation, which is what makes the comparison across lambdas fair. The value of lambda that maximises the profile is the estimate. Lambda near 1 means no transformation is needed, near 0 means a log, near 0.5 a square root and near minus 1 a reciprocal.`),
    eq('Box-Cox profile log-likelihood', r`\ell(\lambda) = -\frac{n}{2}\ln\Big(\frac{1}{n}\sum_{i=1}^{n}\big(z_i(\lambda) - \bar z(\lambda)\big)^2\Big) + (\lambda - 1)\sum_{i=1}^{n}\ln x_i`),
    table('Common transformations and when they help', ['Transformation', 'Effect', 'Typical use'], [
      ['Log', 'Compresses a right tail; turns multiplicative effects into additive ones', 'Income, prices, counts spanning orders of magnitude'],
      ['Square root', 'Milder compression of a right tail', 'Counts, small non-negative measurements'],
      ['Reciprocal', 'Turns large values into small ones; strong compression', 'Rates, times between events'],
      ['Box-Cox', 'Power family with lambda chosen by likelihood; positive data only', 'Making a positive variable approximately normal'],
      ['Yeo-Johnson', 'Power family defined for zero and negative values', 'Variables that include zero or negative observations'],
      ['Binning', 'Converts a numeric variable into categories', 'Nonlinear effects, discretising for tree models or reporting'],
    ]),
    example('Estimating lambda for a skewed sample',
      'A sample of 400 draws from a log-normal distribution with sigma = 0.6 has skewness 1.610. Estimate the Box-Cox lambda by profile likelihood and compare the skewness after the optimal transform with the skewness after a plain log transform.',
      [`n = 400, skewness = ${f(sl.skewness, 3)}, mean = ${f(sl.mean, 3)}, median = ${f(sl.median, 3)}`, `profile at lambda = −1: ${f(profileAt(-1), 2)}; −0.5: ${f(profileAt(-0.5), 2)}; 0: ${f(profileAt(0), 2)}; 0.5: ${f(profileAt(0.5), 2)}; 1: ${f(profileAt(1), 2)}`, `refined maximum at lambda = ${f(bc.lambda, 4)} with log-likelihood ${f(bc.loglik, 2)}`],
      r`\hat\lambda = \arg\max_{\lambda \in [-2, 2]} \ell(\lambda),\qquad \ell(\lambda) = -\frac{n}{2}\ln\Big(\frac{1}{n}\sum_i (z_i(\lambda) - \bar z)^2\Big) + (\lambda - 1)\sum_i \ln x_i`,
      [r`On the coarse grid the log-likelihood rises from ${f(profileAt(-1), 1)} at lambda = −1 to ${f(profileAt(0), 1)} at lambda = 0 and falls to ${f(profileAt(1), 1)} at lambda = 1.`, r`Golden-section refinement between −0.1 and 0.1 locates the maximum at lambda = ${f(bc.lambda, 4)}, close to zero.`, r`Skewness after the optimal transform: ${f(skewness(boxCox(LOGN, bc.lambda)), 4)}. Skewness after the log transform: ${f(skewness(boxCox(LOGN, 0)), 4)}.`, r`The estimated lambda is within ${f(Math.abs(bc.lambda), 3)} of zero, so the log is almost the maximum-likelihood choice; the small improvement in skewness does not justify a non-standard power.`],
      r`Lambda estimate ${f(bc.lambda, 4)} (essentially log); skewness ${f(sl.skewness, 3)} before, ${f(skewness(boxCox(LOGN, bc.lambda)), 4)} at the optimum and ${f(skewness(boxCox(LOGN, 0)), 4)} with the plain log.`,
      r`A log-normal sample has an optimal Box-Cox lambda near zero, as expected. The profile curve is flat near the maximum, which is typical: lambdas between about −0.1 and 0.2 give almost the same fit, so a simple log is usually preferred unless there is a reason to use the exact estimate.`),
    profileChart,
    table('Box-Cox profile log-likelihood for the log-normal sample at selected lambdas', ['Lambda', 'Profile log-likelihood', 'Interpretation'], profileRows),
    p(r`When a variable contains zeros or negatives the Box-Cox transform is undefined and Yeo-Johnson is the natural alternative. On a mixed sample that includes negative values and a strong right tail, the profile estimate is ${f(yj.lambda, 3)}. The transformed values at a fixed lambda can be checked directly: for the four positive values 1, 2, 4 and 8, Box-Cox with lambda 0.5 gives ${bc08.map(v => f(v, 3)).join(', ')}, and the log transform gives ${bcLog.map(v => f(v, 3)).join(', ')}.`),
    example('Applying Box-Cox and Yeo-Johnson by hand',
      'Apply Box-Cox with lambda 0.5 and the log transform to 1, 2, 4 and 8. Then apply Yeo-Johnson with lambda 0.5 to the mixed sample −5, −1, 0, 0.5, 1, 2, 4, 8, 16 and 40.',
      ['positive values: 1, 2, 4, 8', `mixed sample: ${MIXED.join(', ')}`, `Yeo-Johnson profile estimate: ${f(yj.lambda, 4)}`],
      r`z(0.5) = \frac{\sqrt{x} - 1}{0.5} = 2(\sqrt{x} - 1),\qquad z_{\text{YJ}}(0.5) = \begin{cases} 2(\sqrt{x+1} - 1), & x \ge 0\\ -2\big((1 - x)^{1.5} - 1\big)/1.5, & x < 0 \end{cases}`,
      [r`Box-Cox, lambda 0.5: $2(\sqrt{1} - 1) = ${f(bc08[0], 3)}$, $2(\sqrt{2} - 1) = ${f(bc08[1], 3)}$, $2(\sqrt{4} - 1) = ${f(bc08[2], 3)}$, $2(\sqrt{8} - 1) = ${f(bc08[3], 3)}$.`, r`Log transform: $0, ${f(bcLog[1], 3)}, ${f(bcLog[2], 3)}, ${f(bcLog[3], 3)}$.`, r`Yeo-Johnson, lambda 0.5: ${yjHalf.map(v => f(v, 3)).join(', ')}.`, r`Note that Yeo-Johnson is defined at zero, where Box-Cox is not, and the negative values are transformed by the separate branch.`],
      r`Box-Cox lambda 0.5: ${bc08.map(v => f(v, 3)).join(', ')}; Yeo-Johnson lambda 0.5: ${yjHalf.map(v => f(v, 3)).join(', ')}.`,
      r`The power transform is monotone, so ranks and order statistics are preserved; only the spacing changes. That is why transformations leave tree-based models largely unaffected but matter a lot for linear models, distance-based methods and anything that assumes normally distributed residuals.`),
    h3('Binning'),
    p(r`Binning converts a numeric variable into a categorical one by dividing its range into intervals. Equal-width bins make each interval the same length; quantile bins make each interval contain roughly the same number of observations. Binning lets a model represent a step-shaped relationship, and quantile bins are robust to skew because the cut points follow the data. The cost is a loss of resolution within each bin and a new choice of how many bins to use.`),
    eq('Equal-width and quantile bin edges', r`e_b = x_{\min} + \frac{b}{B}(x_{\max} - x_{\min}),\qquad e_b = Q\Big(\frac{b}{B}\Big),\qquad b = 0, 1, \dots, B`),
    p(r`For the distance variable of the house table, equal-width binning with four bins gives edges ${ew.edges.map(v => f(v, 2)).join(', ')} and counts ${[0, 1, 2, 3].map(b => ew.bin.filter(x => x === b).length).join(', ')}: the middle bins absorb most of the houses because distance is roughly symmetric around its centre. Quantile binning gives edges ${qb.edges.map(v => f(v, 2)).join(', ')} and counts ${[0, 1, 2, 3].map(b => qb.bin.filter(x => x === b).length).join(', ')}, almost exactly equal by construction. The mean price per bin rises from ${f(ewPrice[0], 1)} to ${f(ewPrice[3], 1)} with equal-width bins, but the equal-count bins show the effect more evenly.`),
    table('Equal-width and quantile bins of distance, with house counts and mean price', ['Equal-width interval', 'Houses', 'Mean price', 'Quantile interval', 'Houses', 'Mean price'], binRows),
    example('Comparing equal-width and quantile bins',
      'Bin the 120 house distances into four bins by equal width and by quantiles. Compare the edges, the number of houses per bin and the mean price per bin, and state which binning you would use for a linear model.',
      [`distance range: ${f(Math.min(...H.distance), 2)} to ${f(Math.max(...H.distance), 2)}`, `equal-width width: ${f((Math.max(...H.distance) - Math.min(...H.distance)) / 4, 2)}`, `equal-width counts: ${[0, 1, 2, 3].map(b => ew.bin.filter(x => x === b).length).join(', ')}`, `quantile counts: ${[0, 1, 2, 3].map(b => qb.bin.filter(x => x === b).length).join(', ')}`],
      r`e_b^{\text{width}} = x_{\min} + \frac{b}{4}(x_{\max} - x_{\min}),\qquad e_b^{\text{quantile}} = Q\Big(\frac{b}{4}\Big)`,
      [r`Equal-width edges ${ew.edges.map(v => f(v, 2)).join(', ')}; the counts ${[0, 1, 2, 3].map(b => ew.bin.filter(x => x === b).length).join(', ')} are uneven because distance is concentrated in the middle.`, r`Quantile edges ${qb.edges.map(v => f(v, 2)).join(', ')}; the counts ${[0, 1, 2, 3].map(b => qb.bin.filter(x => x === b).length).join(', ')} are almost equal.`, r`Mean price rises with bin in both schemes, from ${f(ewPrice[0], 1)} to ${f(ewPrice[3], 1)} for equal-width bins and from ${f(qbPrice[0], 1)} to ${f(qbPrice[3], 1)} for quantile bins.`, r`The first quantile bin has the lowest mean price although it includes the cheapest houses; the last bin, the furthest houses, has the highest mean price in both schemes.`],
      r`Equal-width counts ${[0, 1, 2, 3].map(b => ew.bin.filter(x => x === b).length).join(', ')} against quantile counts ${[0, 1, 2, 3].map(b => qb.bin.filter(x => x === b).length).join(', ')}.`,
      r`Quantile bins keep every bin well populated and are the safer default for linear models with indicator variables; equal-width bins are easier to explain and to apply to new data, and can leave extreme bins nearly empty.`),
    note('warn', 'Fit transformations on training data only', r`A Box-Cox lambda, bin edges or a standardisation mean and standard deviation are estimated from data. If they are estimated on the full dataset before splitting into training and test sets, the test rows influence the transformation and the evaluation is optimistic. Fit the transformation on the training split and apply the stored parameters to the test split, preferably inside a pipeline so the same rule is applied in every fold.`),
  ] },
  { id: 'math', title: 'Polynomials, Interactions and Cyclical Features', kind: 'math' as const, blocks: [
    p(r`Some structure cannot be expressed by transforming one variable at a time. A response may depend on a variable with diminishing or accelerating returns, on the product of two variables, or on the time of day in a way that wraps around midnight. Polynomials, interactions and cyclical encodings extend the feature map to represent these patterns while keeping the model linear in its parameters.`),
    eq('Polynomial features in one variable', r`\phi(x) = \big(x,\; x^2,\; \dots,\; x^d\big),\qquad \hat y = w_0 + \sum_{k=1}^{d} w_k x^k`),
    p(r`A polynomial of degree $d$ in one variable adds powers of that variable as separate features. A model linear in these features is a polynomial in $x$, so it can bend to fit curvature. The number of features grows quickly with the number of variables: a complete polynomial of degree $d$ in $p$ variables has $p + 1$ through degree $d$ terms, counting the intercept, which equals $\binom{p+d}{d}$; without the intercept it is $\binom{p+d}{d} - 1$. For four variables the counts are 4, 14, 34 and 69 terms for degrees 1 to 4.`),
    eq('Number of polynomial terms in p variables up to degree d', r`N(p, d) = \binom{p + d}{d} - 1,\qquad N(4, 1) = 4,\quad N(4, 2) = 14,\quad N(4, 3) = 34,\quad N(4, 4) = 69`),
    table('Number of polynomial features in four variables by degree', ['Degree d', 'Terms excluding intercept', 'Formula'], [
      ['1', '4', 'C(5, 1) − 1 = 4'],
      ['2', '14', 'C(6, 2) − 1 = 14'],
      ['3', '34', 'C(7, 3) − 1 = 34'],
      ['4', '69', 'C(8, 4) − 1 = 69'],
    ]),
    eq('Interaction feature', r`\phi_{jk}(x) = x_j \cdot x_k,\qquad \frac{\partial \hat y}{\partial x_j} = w_j + w_{jk}\,x_k`),
    p(r`An interaction feature is the product of two variables. It lets the effect of one variable on the prediction depend on the value of the other: in the equation above, the slope with respect to $x_j$ is $w_j + w_{jk}x_k$, which changes with $x_k$. For the house table, the product of area and rooms for the first house is ${f(inter.matrix[0][0], 1)}. Interaction terms multiply the number of features: every pair of predictors is a candidate, so with ten predictors there are 45 pairwise interactions before any transformation.`),
    p(r`Whether a polynomial or an interaction helps depends on the scale of the target and on the other features. On the raw price scale, a straight line in area explains ${f(degStats[0].rawTrain * 100, 1)}% of the variance and a quadratic explains ${f(degStats[1].rawTrain * 100, 1)}%, because price curves upward with area. On the log price scale, a straight line already explains ${f(degStats[0].logTrain * 100, 1)}% and the quadratic adds nothing (${f(degStats[1].logTrain * 100, 1)}%). The polynomial and the log transform are substitutes here: both exist to represent curvature, and the log does it with one parameter and better cross-validated accuracy.`),
    table('Training and 5-fold cross-validated R² by polynomial degree, raw price and log price', ['Degree', 'Raw: train R²', 'Raw: CV R²', 'Log: train R²', 'Log: CV R²'], degreeRows),
    example('Polynomial degree: where extra terms stop helping',
      'For the 120 houses, fit price on powers of area up to degree 1, 2, 3 and 4. Compare training R² and 5-fold cross-validated R² on the raw scale and on the log scale.',
      [`raw price: skewness ${f(sp.skewness, 3)}`, `log price: skewness ${f(skewness(logP), 4)}`, `raw CV R² by degree: ${rawCvByDegree.map(v => f(v, 4)).join(', ')}`, `log CV R² by degree: ${degStats.map(d => f(d.logCv, 4)).join(', ')}`],
      r`R^2_{\text{train}} = 1 - \frac{\mathrm{SSE}_{\text{train}}}{\mathrm{SST}_{\text{train}}},\qquad R^2_{\text{CV}} = 1 - \frac{\sum_{i}(y_i - \hat y_i^{\text{out-of-fold}})^2}{\sum_{i}(y_i - \bar y)^2}`,
      [r`Raw scale: training R² rises from ${f(degStats[0].rawTrain, 4)} at degree 1 to ${f(degStats[3].rawTrain, 4)} at degree 4, but cross-validated R² peaks at degree 2 (${f(degStats[1].rawCv, 4)}) and falls to ${f(degStats[3].rawCv, 4)} at degree 4.`, r`Log scale: training R² is already ${f(degStats[0].logTrain, 4)} at degree 1 and cross-validated R² is highest at degree 1 (${f(degStats[0].logCv, 4)}); extra powers add nothing.`, r`The gap between training and cross-validated R² at degree 4 on the raw scale is ${f(degStats[3].rawTrain - degStats[3].rawCv, 4)}, a sign of overfitting to noise.`, r`The quadratic on the raw scale (${f(degStats[1].rawCv, 4)}) still falls short of the straight line on the log scale (${f(degStats[0].logCv, 4)}), because the exponential curvature is not exactly quadratic.`],
      r`On raw price the best cross-validated degree is 2 (${f(degStats[1].rawCv, 4)}); on log price it is 1 (${f(degStats[0].logCv, 4)}), and higher degrees only add noise.`,
      r`Cross-validation, not training fit, decides the degree. Higher-degree polynomials fit training noise, and once the target is on the right scale the extra terms have nothing left to explain.`),
    degreeChart,
    h3('Cyclical features'),
    p(r`Time-of-day, day-of-week and month-of-year are cyclical: 23:00 and 00:00 are one hour apart, not 23. Encoding the hour as a single number tells a linear model that midnight is far from both late evening and early morning, which is wrong. The standard fix maps the cycle onto a circle with two features, a sine and a cosine of the angle $2\pi t / P$, where $P$ is the period.`),
    eq('Cyclical encoding', r`\phi_{\sin}(t) = \sin\Big(\frac{2\pi t}{P}\Big),\qquad \phi_{\cos}(t) = \cos\Big(\frac{2\pi t}{P}\Big),\qquad \phi_{\sin}^2 + \phi_{\cos}^2 = 1`),
    p(r`The pair lies on the unit circle, so the encoded point moves smoothly around the circle as time advances and returns to its starting point after one period. The Euclidean distance between two encoded times depends only on how far apart they are around the cycle, which is exactly what a distance-based model should see. For the hours 0, 6, 12 and 18 with period 24, the encodings are (0, 1), (1, 0), (0, −1) and (−1, 0).`),
    table('Cyclical encoding of selected hours (period 24)', ['Hour', 'sin(2 pi t / 24)', 'cos(2 pi t / 24)'], [0, 6, 12, 18].map((h, i) => [String(h), cyclicalEncode([h], 24).sin[0].toFixed(3), cyclicalEncode([h], 24).cos[0].toFixed(3)])),
    example('Interaction and polynomial features for one house',
      'For the first house, compute the interaction feature area × rooms and the polynomial features of area up to degree 3. Explain how an interaction changes the slope of the prediction with respect to area.',
      [`first house: area = ${H.area[0]}, rooms = ${H.rooms[0]}, price = ${H.price[0]}`, `polyFeatures(area, 3) = ${JSON.stringify(polyFeatures([H.area[0]], 3)[0].map(v => +v.toFixed(1)))}`, `interaction area × rooms = ${f(inter.matrix[0][0], 1)}`],
      r`\phi_{\text{area} \times \text{rooms}} = \text{area} \cdot \text{rooms} = ${H.area[0]} \times ${H.rooms[0]} = ${f(inter.matrix[0][0], 1)},\qquad \frac{\partial \hat y}{\partial \text{area}} = w_{\text{area}} + w_{\text{inter}}\cdot \text{rooms}`,
      [r`Interaction: $${H.area[0]} \times ${H.rooms[0]} = ${f(inter.matrix[0][0], 1)}$.`, r`Polynomial features of area up to degree 3: ${polyFeatures([H.area[0]], 3)[0].map(v => f(v, 1)).join(', ')}.`, r`With an interaction term, the slope with respect to area increases by $w_{\text{inter}}$ for each additional room, so larger houses get a larger marginal effect of area.`, r`Without the interaction the slope with respect to area is the same for every house, whatever its number of rooms.`],
      r`Interaction ${f(inter.matrix[0][0], 1)}; polynomial features ${polyFeatures([H.area[0]], 3)[0].map(v => f(v, 0)).join(', ')}.`,
      r`Interactions encode "it depends": the effect of one variable changes with another. They are powerful but multiply quickly, so they should be chosen from domain knowledge or validated by cross-validation rather than added all at once.`),
    note('proof', 'Why cyclical features preserve circular distance', r`Let $u(t) = (\sin(2\pi t/P), \cos(2\pi t/P))$. Then $\lVert u(t_1) - u(t_2) \rVert^2 = 2 - 2\cos(2\pi(t_1 - t_2)/P) = 4\sin^2(\pi(t_1 - t_2)/P)$. The squared Euclidean distance depends only on the circular difference $(t_1 - t_2) \bmod P$ and increases monotonically as that difference goes from 0 to $P/2$. Two times twelve hours apart in a daily cycle are therefore at distance 2, the maximum, and times one hour apart are close, regardless of whether they straddle midnight.`),
  ] },
  { id: 'advanced', title: 'Categorical Encodings, Target Encoding and Feature Selection', kind: 'advanced' as const, blocks: [
    p(r`Categorical variables need to be turned into numbers before most models can use them. One-hot encoding gives each category its own indicator column; ordinal encoding replaces categories by integers when they have a genuine order; target encoding replaces each category by a smoothed average of the target. One-hot is transparent and leak-free but creates a column per category, which becomes unwieldy for a variable with thousands of categories. Target encoding compresses any number of categories into one column but is easy to leak if not computed carefully.`),
    eq('Smoothed target encoding', r`\mathrm{TE}(c) = \frac{\sum_{i:\, x_i = c} y_i + m\,\bar y}{n_c + m},\qquad \bar y = \frac{1}{n}\sum_{i=1}^{n} y_i`),
    p(r`The formula averages the target within category $c$ and shrinks it toward the global mean $\bar y$ by $m$ pseudo-observations. A category with many rows is barely shrunk and its encoding is close to its raw mean; a rare category is pulled strongly toward the prior. The smoothing constant $m$ controls the bias-variance trade-off: small $m$ trusts the category mean even when it is based on a handful of rows, large $m$ ignores the category. On the house table the prior is ${f(te10.prior, 2)} and neighbourhood B has ${nB} houses with mean price ${f(smoothVals[0], 2)}; with $m = 10$ its encoding is ${f(te10.mapping['B'], 2)} and with $m = 100$ it is ${f(smoothVals[5], 2)}.`),
    eq('Leave-one-out target encoding', r`\mathrm{TE}_{\text{LOO}}(i) = \frac{\sum_{j:\, x_j = x_i,\, j \neq i} y_j + m\,\bar y}{n_{x_i} - 1 + m}`),
    p(r`Even smoothed target encoding leaks if a row's own target is included in its encoding: the encoded value partly tells the model the answer. The leave-one-out version removes the row's own target before computing its encoding. On the house table the first five houses have in-sample encodings ${te10.encoded.slice(0, 5).map(v => f(v, 2)).join(', ')} and leave-one-out encodings ${loo10.encoded.slice(0, 5).map(v => f(v, 2)).join(', ')}; the differences are small here because each neighbourhood has about twenty houses, but they grow when categories are rare. A single-member category has no other row to encode from and falls back to the prior.`),
    example('Computing the target encoding of neighbourhood B',
      'Neighbourhood B has 24 houses whose prices sum to 2469.20. The overall mean price is 86.55125. Compute the smoothed target encoding of B with m = 10 and with m = 0, and verify the shrinkage toward the prior.',
      [`n_B = ${nB}`, `sum of prices in B = ${f(sumB, 2)}`, `raw mean in B = ${f(sumB / nB, 4)}`, `prior = ${f(te10.prior, 4)}`],
      r`\mathrm{TE}(B) = \frac{${f(sumB, 2)} + m \times ${f(te10.prior, 4)}}{${nB} + m},\qquad m = 10:\;\frac{${f(sumB, 2)} + ${f(10 * te10.prior, 2)}}{${nB + 10}} = ${f(te10.mapping['B'], 4)}`,
      [r`With $m = 0$: $${f(sumB, 2)}/${nB} = ${f(smoothVals[0], 4)}$, the raw mean.`, r`With $m = 10$: $(${f(sumB, 2)} + ${f(10 * te10.prior, 2)})/${nB + 10} = ${f(te10.mapping['B'], 4)}$.`, r`With $m = 100$: the encoding moves to ${f(smoothVals[5], 2)}, closer to the prior ${f(te10.prior, 2)}.`, r`Shrinkage is visible in the table of encodings by smoothing: B falls from ${f(smoothVals[0], 2)} toward ${f(smoothVals[6], 2)} as $m$ grows to 500.`],
      r`TE(B) = ${f(te10.mapping['B'], 2)} with m = 10, against ${f(smoothVals[0], 2)} with no smoothing and a prior of ${f(te10.prior, 2)}.`,
      r`Smoothing is essential for rare categories: an encoding built from three houses can be extremely noisy and, with target encoding, extremely leaky. Choosing m by cross-validation, or using out-of-fold encoding, keeps the column informative without letting it memorise the target.`),
    teChart,
    table('Smoothed target encoding by smoothing constant for three neighbourhoods', ['Smoothing m', 'B (n = 24)', 'A (n = 28)', 'E (n = 19)'], smoothRows),
    h3('The hashing trick'),
    p(r`One-hot encoding of a variable with a million categories would create a million columns. The hashing trick instead maps each category to one of a fixed number $B$ of columns by hashing the category name, so memory stays bounded regardless of the vocabulary. The price is collisions: two different categories may hash to the same column and become indistinguishable. With 32-bit FNV-1a and $B$ buckets, the token red maps to bucket ${hashBucket('red', 8)}, green also to bucket ${hashBucket('green', 8)}, blue to ${hashBucket('blue', 8)}, and the words book and pen both map to bucket ${hashBucket('book', 8)} when $B = 8$.`),
    eq('Hashing trick', r`h(t) = \mathrm{FNV1a}(\mathrm{utf8}(t)) \bmod B,\qquad \phi_{h(t)}(t) = 1,\qquad \text{memory} = O(B) \text{ instead of } O(|\mathcal{V}|)`),
    p(r`Hash collisions are usually acceptable when the number of buckets is much larger than the number of active categories and the model can tolerate a little noise, which is why the trick is standard for text features. For a small categorical variable with a few dozen categories, one-hot encoding is simpler, interpretable and collision-free, and should be preferred.`),
    h3('Feature selection and screening'),
    p(r`More features are not always better: irrelevant features add noise, increase the risk of overfitting and slow the model down. Screening methods score each feature on its own before modelling. The variance threshold removes features that are almost constant. The correlation with the target measures linear association. Mutual information measures any dependence, linear or not, between two discrete or discretised variables, and the chi-square statistic tests independence in a contingency table.`),
    eq('Mutual information and chi-square statistic', r`I(X; Y) = \sum_{x, y} p(x, y)\,\ln\frac{p(x, y)}{p(x)\,p(y)},\qquad \chi^2 = \sum_{i, j}\frac{(O_{ij} - E_{ij})^2}{E_{ij}},\quad E_{ij} = \frac{(\text{row sum}_i)(\text{col sum}_j)}{n}`),
    p(r`On the house table the four numeric predictors have correlations with price of ${corr.map(v => f(v, 4)).join(', ')} for area, rooms, age and distance. Area dominates, rooms is weakly positive, age and distance are close to zero in raw price because the multiplicative model mixes them with area. Their population variances are ${f(vars[0], 1)} for area and ${f(vars[1], 2)} for rooms, so a variance threshold would keep both. The mutual information between neighbourhood and a three-bin discretisation of price is ${f(miNb, 4)} nats, and the chi-square test on the resulting five-by-three table gives $\chi^2 = ${f(chi.stat, 2)}$ on ${chi.df}$ degrees of freedom, p = ${f(chi.p, 3)}$: no evidence of marginal dependence.`),
    p(r`That last result is a warning about marginal screening. Neighbourhood looks useless on its own, yet adding its target encoding to a model that already contains area, rooms, age and distance raises cross-validated R² from ${f(setResults[1].cv, 4)} to ${f(setResults[3].cv, 4)}. The reason is that neighbourhood matters after conditioning on the other variables: a large house in a cheap neighbourhood is underpriced relative to a large house in an expensive one, and area alone masks the effect. A marginal test cannot see conditional importance; it is a first filter, not a final answer.`),
    table('Cross-validated R² as engineered features are added (log price)', ['Feature set', 'Parameters', 'Train R²', 'Adjusted R²', '5-fold CV R²'], setRows),
    setChart,
    table('Feature selection approaches', ['Family', 'Idea', 'Examples', 'Strength', 'Weakness'], [
      ['Filter', 'Score each feature independently of the model', 'Variance threshold, correlation, mutual information, chi-square', 'Fast; model-agnostic', 'Ignores interactions and conditional effects'],
      ['Wrapper', 'Search subsets and evaluate with the model', 'Forward selection, backward elimination, recursive feature elimination', 'Accounts for the model and interactions', 'Expensive; can overfit the validation set if not nested'],
      ['Embedded', 'Selection happens during fitting', 'L1 penalty, tree feature importance', 'Efficient; captures interactions', 'Specific to the model; importance measures can be unstable'],
    ]),
    table('Comparison of categorical encodings', ['Encoding', 'Output', 'Cardinality handled', 'Leakage risk', 'Interpretability'], [
      ['One-hot', 'One binary column per category', 'Low to moderate', 'None by construction', 'High: each coefficient is a category contrast'],
      ['Ordinal', 'One integer column', 'Low, with a genuine order', 'None', 'High if the order is meaningful'],
      ['Target encoding', 'One numeric column', 'Any, including high', 'High unless out-of-fold or smoothed', 'Moderate: value is a shrunken mean'],
      ['Hashing', 'Fixed number of indicator columns', 'Any; bounded memory', 'None from hashing itself', 'Low: collisions and hashed names obscure meaning'],
    ]),
    code('python', `from sklearn.compose import ColumnTransformer
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, FunctionTransformer, PolynomialFeatures, StandardScaler
from sklearn.linear_model import Ridge
import numpy as np

# Transformations are fitted inside the pipeline, so cross-validation refits them per fold.
numeric = Pipeline([
    ("log", FunctionTransformer(np.log1p, feature_names_out="one-to-one")),
    ("poly", PolynomialFeatures(degree=2, include_bias=False)),
    ("scale", StandardScaler()),
])
categorical = OneHotEncoder(handle_unknown="ignore", sparse_output=False)
pre = ColumnTransformer([("num", numeric, ["area", "rooms", "age", "distance"]),
                         ("cat", categorical, ["neighbourhood"])])
model = Pipeline([("pre", pre), ("ridge", Ridge(alpha=1.0))])
# model.fit(X_train, y_train)  ->  every transform is fitted on X_train only
`, 'A scikit-learn pipeline keeps every fitted transformation inside the training folds. Polynomial features, scaling and one-hot encoding are all applied consistently to training and test data.'),
  ] },
  { id: 'applications', title: 'Leakage, Validation and Practical Recipes', kind: 'applications' as const, blocks: [
    p(r`Feature engineering is where most leakage enters a machine-learning project. Leakage is any information in the features that would not be available at prediction time, or that has been computed using the target or the test rows. It produces models that look excellent in validation and fail in production. The defence is procedural: every transformation that learns something from data must be fitted on training data only and applied unchanged to validation and test data, ideally inside a cross-validation pipeline.`),
    table('Common leakage patterns in feature engineering', ['Pattern', 'What leaks', 'Fix'], [
      ['Fitting a scaler, imputer or Box-Cox on the full dataset', 'Test-set distribution enters the training features', 'Fit inside each cross-validation fold on training rows only'],
      ['Target encoding on all rows', 'Each row\'s own target is part of its encoding', 'Out-of-fold or leave-one-out encoding, or encode inside folds'],
      ['Group aggregates over the full dataset', 'A row\'s group mean includes its own target and test rows', 'Compute group features on training folds only'],
      ['Selecting features using the full dataset', 'Test rows influence which features are kept', 'Select inside the cross-validation loop'],
      ['Using future information in time-series features', 'Predictors from after the prediction time', 'Build features with a cut-off at the prediction time'],
      ['Binning edges from the full dataset', 'Test distribution shapes the bins', 'Fit bin edges on training data and reuse them'],
      ['Deduplicating or filtering after the split', 'Near-duplicate rows appear in both splits', 'Split after deduplication, grouped by entity'],
    ]),
    eq('Leakage-free fold transformation', r`\phi^{(t)} = \mathrm{fit}\big(X_{\text{train}}^{(t)}\big),\qquad \tilde X_{\text{train}}^{(t)} = \phi^{(t)}\big(X_{\text{train}}^{(t)}\big),\qquad \tilde X_{\text{val}}^{(t)} = \phi^{(t)}\big(X_{\text{val}}^{(t)}\big)`),
    p(r`The equation states the rule: in fold $t$ the transformation is fitted only on the training part, then applied unchanged to both parts. Cross-validation R² computed this way is an honest estimate of performance on unseen data. When a transformation is fitted once on all data and then cross-validation is run, the estimate is optimistic by an amount that grows with how much the transformation learns from individual rows; target encoding is the most extreme case.`),
    example('Why target encoding of unique categories leaks',
      'Three rows have categories a, b and c and targets 1, 2 and 3. Compute the target encoding with no smoothing (m = 0) in-sample, leave-one-out and with smoothing m = 10 leave-one-out. What does a model see in each case?',
      ['categories: a, b, c (each appears once)', 'targets: 1, 2, 3', `prior = ${mean(uniqueY)}`],
      r`\mathrm{TE}_{\text{in}}(i) = y_i,\qquad \mathrm{TE}_{\text{LOO}}(i) = \frac{0 + 0 \times \bar y}{0} \;\text{undefined} \;\Rightarrow\; \bar y = ${mean(uniqueY)}`,
      [r`In-sample with $m = 0$: encodings ${leakIn.join(', ')} — the encoded feature equals the target exactly, so a model can predict perfectly.`, r`Leave-one-out with $m = 0$: every category has no other member, so the encoding falls back to the prior, ${leakLoo.map(v => f(v, 2)).join(', ')}.`, r`Leave-one-out with $m = 10$: the encoding is $(0 + 10 \times 2)/(0 + 10) = 2$ for every row, ${leakLooSmooth.map(v => f(v, 2)).join(', ')}.`, r`The in-sample encoding gives a model R² of 1 on training data and no information at test time; the leave-one-out encoding gives no information at all, which is the honest answer when every category has one row.`],
      r`In-sample encodings ${leakIn.join(', ')} (perfect leak); leave-one-out encodings ${leakLoo.map(v => f(v, 2)).join(', ')} (prior only).`,
      r`Target encoding is only useful when categories have several rows and the encoding is computed without the row's own target. For high-cardinality identifiers with one row per category, target encoding is either useless or a leak; use hashing, embeddings or drop the identifier instead.`),
    p(r`A second practical recipe concerns the order of operations. Imputation, transformation, scaling, feature construction and selection should each be a step in a pipeline that is fitted on training data and applied to new data. This has three benefits: it prevents leakage, it makes the exact same preprocessing reproducible at prediction time, and it lets cross-validation refit every step per fold automatically. Writing transformations as ad hoc code on a copy of the dataframe is convenient for exploration and dangerous for evaluation.`),
    h3('Pitfalls in feature engineering'),
    list([
      'Creating features from the target, such as a group mean that includes the row itself, without out-of-fold logic.',
      'Fitting scalers, imputers, bin edges, Box-Cox lambdas or polynomial feature selection on the full dataset before splitting.',
      'Using future timestamps or quantities derived from the future as predictors.',
      'Adding polynomial and interaction terms indiscriminately until the feature count exceeds the sample size.',
      'Encoding a high-cardinality identifier with target encoding and reporting the in-sample score.',
      'Dropping a feature because its marginal correlation with the target is near zero, when it matters conditionally.',
      'Binning a continuous variable when the underlying relationship is smooth; binning discards resolution and can hide trends.',
      'Forgetting that a log transform changes the units of the prediction: report predictions on the original scale and, if needed, correct for the back-transform bias.',
      'Building features on data that contains duplicates of the test rows, such as repeated customers split across folds.',
    ], true),
    note('warn', 'The back-transform trap', r`If a model is fitted to log(price), then exp(prediction) estimates the median price for that feature combination, not the mean, because the exponential is convex. Averaging exp(predictions) over a validation set can therefore be biased low relative to the mean price. Report predictions on the original scale deliberately, and compare on the same scale as the business metric; a smearing correction or a model on the original scale with the log feature may be preferable depending on the loss.`),
    details('Checklist for a feature-engineering pipeline', [
      list([
        'Split into training, validation and test sets before fitting any transformation; split by entity and time where relevant.',
        'Start from the raw variables and a simple baseline model; add engineered features one group at a time.',
        'Fit every data-dependent transform inside the training folds and apply it unchanged to validation and test data.',
        'Transform skewed or multiplicative targets and predictors, and check the profile likelihood or residual plots to choose the transform.',
        'Add polynomial or interaction terms only when cross-validated performance improves.',
        'Encode nominal variables with one-hot for low cardinality, target encoding with out-of-fold logic for high cardinality, and hashing when memory is the constraint.',
        'Screen features marginally for obvious redundancy, then verify importance conditionally with the model and cross-validation.',
        'Check for leakage by comparing cross-validated and test performance; a large drop is a warning sign.',
        'Keep the pipeline in code, version it, and store the fitted transformer for production scoring.',
      ], true),
    ]),
    p(r`Limitations. This planet covers tabular feature engineering with numeric and categorical variables. Text and image features need their own representations — bag of words, TF-IDF, embeddings or learned representations — although the leakage and pipeline principles are the same. Deep learning models often learn features directly from raw inputs, but tabular data still benefit from careful transformations, and the distinction between a transformation that preserves information and one that makes structure easier to learn remains the central idea.`),
  ] },
  { id: 'lab', title: 'Feature Engineering Laboratory', kind: 'lab' as const, blocks: [
    lab(),
    p(r`The laboratory uses the same 120 synthetic houses as the guide. The transformation panel applies a chosen transform to a chosen variable and reports the skewness before and after together with the Box-Cox lambda estimate. The model panel fits a polynomial model on log price and reports training and cross-validated R² as the degree and feature set change. The encoding panel shows the target encoding of each neighbourhood for a chosen smoothing constant, with and without leave-one-out, and the binning panel shows equal-width and quantile bins of distance with the mean price in each bin.`),
    list([
      'Start with the transformation panel on price: the skewness falls from 1.37 to about 0 as the transform moves from none to log, and the Box-Cox lambda estimate is close to 0.',
      'Switch the transformed variable to area and compare: a log transform makes the relationship with price weaker, because price curves upward with area rather than flattening.',
      'In the model panel, increase the polynomial degree on log price from 1 to 4: training R² creeps up while cross-validated R² stops improving.',
      'Add rooms, age and distance to the feature set, then add the target encoding of neighbourhood, and watch cross-validated R² rise at each step.',
      'In the encoding panel, increase the smoothing constant from 0 to 500: the encoding of each neighbourhood shrinks toward the overall mean, and leave-one-out values differ most for small categories.',
      'In the binning panel, switch between equal-width and quantile bins: the equal-width counts are uneven while the quantile bins have almost equal counts.',
    ]),
    note('info', 'What the lab computes', r`The lab calls boxCox, yeoJohnson, boxCoxLambda, cvR2 with polyFeatures, targetEncode and the binning functions on the synthetic house table and the seeded log-normal sample. Training and cross-validated R² come from ordinary least squares on log price with five-fold splits; cross-validation refits the model per fold. The target encoding values shown are in-sample smoothed means, with the leave-one-out variant computed by excluding each row's own target.`),
  ] },
  { id: 'practice', title: 'Practice and References', kind: 'practice' as const, blocks: [
    quiz([
      { q: 'A Box-Cox profile likelihood peaks at lambda = 0.04. Which transformation does this suggest?', options: ['No transformation', 'A log transform', 'A square root transform', 'A reciprocal transform'], correct: 1, why: 'Lambda near 0 corresponds to the log transform; lambda 1 is no transform, 0.5 is the square root and −1 the reciprocal.' },
      { q: 'Why can Box-Cox not be applied to a variable containing zero or negative values?', options: ['Because the formula raises x to a power lambda, which is undefined for non-positive x', 'Because the log-likelihood has no maximum there', 'Because the Jacobian term is zero', 'Because the transformed values would be negative'], correct: 0, why: 'Box-Cox requires x raised to lambda and ln(x), neither of which is real for x ≤ 0; Yeo-Johnson extends the family to those values.' },
      { q: 'For four predictors, how many polynomial features (excluding the intercept) are there up to degree 2?', options: ['4', '10', '14', '20'], correct: 2, why: 'N(4, 2) = C(6, 2) − 1 = 15 − 1 = 14: four linear terms, four squares and six pairwise interactions.' },
      { q: 'In the house table, the best cross-validated R² on raw price is obtained at polynomial degree 2, while on log price degree 1 is best. Why?', options: ['Because log price has fewer observations', 'Because the exponential curvature is captured by the log transform, so extra polynomial terms only fit noise', 'Because polynomials are always worse on the log scale', 'Because degree 2 overfits only on raw price due to outliers in rooms'], correct: 1, why: 'log(price) is linear in area by construction, so the quadratic term has nothing to explain; on the raw scale the quadratic approximates the exponential curvature but higher powers overfit.' },
      { q: 'How should the hour of day be encoded for a linear model?', options: ['As an integer from 0 to 23', 'As a one-hot vector for every hour always', 'As a sine and cosine pair with period 24', 'As minutes since midnight'], correct: 2, why: 'Sine and cosine encode the cycle on a circle so that 23:00 and 00:00 are close; an integer treats them as far apart.' },
      { q: 'Neighbourhood B has 24 houses with mean price 102.88 and the overall mean is 86.55. With smoothing m = 10, what is its target encoding?', options: ['102.88', '98.08', '89.71', '86.55'], correct: 1, why: '(2469.20 + 10 × 86.55125)/(24 + 10) = 3334.71/34 = 98.08.' },
      { q: 'Why is target encoding computed on the full dataset before cross-validation a leak?', options: ['Because it makes the encoding slower', 'Because each row\'s own target contributes to its encoded value, so the feature contains the answer', 'Because it creates too many columns', 'Because it changes the target distribution'], correct: 1, why: 'In-sample target encoding includes the row itself; a model can read its own target from the encoding and validation scores become optimistic.' },
      { q: 'Neighbourhood has mutual information 0.034 nats with price and chi-square p = 0.51, yet adding its target encoding raises cross-validated R² from 0.955 to 0.979. What does this show?', options: ['The mutual information was computed incorrectly', 'Marginal screening can miss features whose value is conditional on other features', 'Target encoding always inflates cross-validated R²', 'The chi-square test should never be used for feature selection'], correct: 1, why: 'Mutual information and chi-square measure marginal dependence; a feature can be weakly associated with the target alone and strongly useful once other variables are accounted for.' },
      { q: 'What does the hashing trick trade for bounded memory?', options: ['Loss of numerical precision', 'Possible collisions between different categories in the same bucket', 'A requirement that all categories are numeric', 'Leakage of the target into the hash'], correct: 1, why: 'Hashing maps categories to a fixed number of buckets, so two categories can share a bucket and become indistinguishable; memory stays O(B) instead of growing with vocabulary size.' },
      { q: 'When a model is fitted to log(price) and predictions are transformed back with exp, what does exp(prediction) estimate?', options: ['The mean price exactly', 'The median price for that feature combination', 'The maximum price', 'The log of the mean price'], correct: 1, why: 'Exponentiating a predicted log value gives the conditional median under a symmetric log-error model; the mean is higher because the exponential is convex.' },
    ]),
    exercises([
      { level: 'basic', q: 'Apply the Box-Cox transform with lambda = 0.5 to the values 1, 4 and 9.', hint: 'Use (x^0.5 − 1)/0.5 = 2(√x − 1).', answer: 'For 1: 0; for 4: 2(2 − 1) = 2; for 9: 2(3 − 1) = 4.' },
      { level: 'basic', q: 'How many polynomial features excluding the intercept are there for three variables up to degree 3?', hint: 'N(p, d) = C(p + d, d) − 1.', answer: 'N(3, 3) = C(6, 3) − 1 = 20 − 1 = 19.' },
      { level: 'intermediate', q: 'A category has 8 rows with target sum 240. The global mean is 25. Compute its smoothed target encoding for m = 0, m = 5 and m = 20.', hint: 'Use (sum + m × prior)/(n + m).', answer: 'm = 0: 240/8 = 30. m = 5: (240 + 125)/(13) = 28.08. m = 20: (240 + 500)/(28) = 26.43. As m grows the encoding shrinks toward the prior 25.' },
      { level: 'intermediate', q: 'A cyclic variable has period 12 (months). Give the sine and cosine encoding for months 0, 3, 6 and 9.', hint: 'Angle = 2 pi t / 12.', answer: 'Month 0: (0, 1); month 3: (1, 0); month 6: (0, −1); month 9: (−1, 0).' },
      { level: 'challenge', q: 'A model on log price has cross-validated R² 0.95 when scaling and polynomial features are fitted inside the pipeline, but 0.99 when the scaler is fitted on the full dataset before cross-validation. Explain the difference and what you would report.', hint: 'Think about what the full-data scaler has seen.', answer: 'The 0.99 figure is optimistic because the scaler used the mean and standard deviation of all rows, including the validation folds, so validation rows influenced the training features. The honest estimate is 0.95 from the pipeline that refits the scaler in each fold; the full-data result should not be reported as performance.' },
      { level: 'challenge', q: 'A colleague adds a feature equal to the average target of all rows in the same city, computed on the full dataset, and finds the model\'s validation AUC rises sharply. Is this feature legitimate? How would you test it?', hint: 'Consider whether the feature would be available at prediction time and whether the row\'s own target is included.', answer: 'It is not legitimate as computed: the city average includes the row\'s own target and the targets of validation rows, so the feature leaks the answer. A legitimate version computes the city mean from training rows only, either out-of-fold for training rows or with smoothing, and applies the training-fold mapping to validation and test rows; if the rise in AUC disappears under that procedure, the original result was leakage.' },
    ]),
    refs([
      'Box, G. E. P., & Cox, D. R. (1964). An analysis of transformations. Journal of the Royal Statistical Society: Series B, 26(2), 211–252. https://doi.org/10.1111/j.2517-6161.1964.tb00553.x',
      'Yeo, I.-K., & Johnson, R. A. (2000). A new family of power transformations to improve normality or symmetry. Biometrika, 87(4), 954–959. https://doi.org/10.1093/biomet/87.4.954',
      'Micci-Barreca, D. (2001). A preprocessing scheme for high-cardinality categorical attributes in classification and prediction problems. ACM SIGKDD Explorations Newsletter, 3(1), 27–32. https://doi.org/10.1145/507533.507538',
      'Weinberger, K., Dasgupta, A., Langford, J., Smola, A., & Attenberg, J. (2009). Feature hashing for large scale multitask learning. Proceedings of the 26th International Conference on Machine Learning, 1113–1120. https://doi.org/10.1145/1553374.1553516',
      'Guyon, I., & Elisseeff, A. (2003). An introduction to variable and feature selection. Journal of Machine Learning Research, 3, 1157–1182. https://jmlr.org/papers/v3/guyon03a.html',
      'Kaufman, S., Rosset, S., Perlich, C., & Stitelman, O. (2012). Leakage in data mining: formulation, detection, and avoidance. ACM Transactions on Knowledge Discovery from Data, 6(4), 1–21. https://doi.org/10.1145/2382577.2382579',
      'Zheng, A., & Casari, A. (2018). Feature Engineering for Machine Learning. O’Reilly Media.',
      'Kuhn, M., & Johnson, K. (2019). Feature Engineering and Selection: A Practical Approach for Predictive Models. Chapman & Hall/CRC.',
      'Hyndman, R. J., & Athanasopoulos, G. (2021). Forecasting: Principles and Practice (3rd ed.). OTexts. https://otexts.com/fpp3/',
      'scikit-learn developers. Preprocessing data. scikit-learn User Guide. https://scikit-learn.org/stable/modules/preprocessing.html',
      'scikit-learn developers. Feature selection. scikit-learn User Guide. https://scikit-learn.org/stable/modules/feature_selection.html',
      'scikit-learn developers. Column Transformer and pipelines. scikit-learn User Guide. https://scikit-learn.org/stable/modules/compose.html',
    ]),
  ] },
]

const content: PlanetContent = planet({
  id: 'feature-engineering',
  title: 'Feature Engineering',
  subtitle: 'Transformations, interactions, encodings and selection that make structure learnable',
  intro: r`A model can only learn from the features it is given. This planet treats feature engineering as the design of the feature map between raw data and model: power transformations chosen by profile likelihood, binning, polynomial and interaction terms, cyclical encodings for periodic variables, target encoding with smoothing and leave-one-out protection, hashing for high-cardinality categories, and screening by variance, correlation, mutual information and chi-square tests. Every technique is demonstrated on a reproducible synthetic house-price table and a skewed sample where the data-generating process is known, and the interactive laboratory shows which engineered features improve cross-validated accuracy and which only add noise.`,
}, chapters)

export default content

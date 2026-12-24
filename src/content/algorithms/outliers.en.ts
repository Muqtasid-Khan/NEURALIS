import { p, h3, eq, def, note, list, table, example, code, quiz, exercises, refs, lab, chart, details, r, planet } from './helpers'
import {
  zScores, modifiedZ, tukeyFlags, grubbs, tQuantile, chi2Quantile, mahalanobis, mahalanobisAt, lof, isolationScores,
  olsMulti, hatValues, cooksDistance,
} from '../../ml/dataprep'
import { summarise, iqr, mad, scaledMad } from '../../ml/datasci'
import type { PlanetContent } from '../types'

const f = (x: number, d = 2) => (Number.isFinite(x) ? x.toFixed(d) : '—')

// Univariate example: nine ordinary values and one extreme value.
const V = [10, 11, 12, 12, 13, 14, 15, 15, 16, 100]
const sv = summarise(V)
const zV = zScores(V), mzV = modifiedZ(V), tkV = tukeyFlags(V), grV = grubbs(V)
const fenceLo = sv.q1 - 1.5 * sv.iqr, fenceHi = sv.q3 + 1.5 * sv.iqr
const SMALL = [10, 11, 12, 12, 13, 14, 15, 15, 16, 18]
const sSmall = summarise(SMALL)
const grubbsSmall = grubbs(SMALL)
const trimmedMean = V.slice(1, 9).reduce((a, b) => a + b, 0) / 8
const winsorMean = (11 + 11 + 12 + 12 + 13 + 14 + 15 + 15 + 16 + 16) / 10

// Bivariate example: ten correlated points, then a point off the pattern, a second opposite point and a leverage point.
const BX = [[1, 2], [2, 3], [3, 3], [4, 5], [5, 4], [6, 6], [7, 5], [8, 7], [9, 6], [10, 7]]
const mhClean = mahalanobis(BX)
const mhOne = mahalanobis([...BX, [10, 2]])
const mhBoth = mahalanobis([...BX, [10, 2], [1, 8]])
const mhReveal = mahalanobis([...BX, [1, 8]])
const mhLev = mahalanobis([...BX, [20, 12]])
const thr = Math.sqrt(chi2Quantile(0.975, 2))
const dCleanParams = [mahalanobisAt([10, 2], mhClean.mu, mhClean.cov), mahalanobisAt([1, 8], mhClean.mu, mhClean.cov)]
const chi2Rows = [1, 2, 3, 4, 5].map(k => [String(k), f(chi2Quantile(0.975, k), 3), f(Math.sqrt(chi2Quantile(0.975, k)), 3)])
const vRows = V.map((v, i) => [String(v), f(zV[i], 2), f(mzV[i], 2), Math.abs(zV[i]) > 3 ? 'yes' : 'no', Math.abs(mzV[i]) > 3.5 ? 'yes' : 'no', tkV[i] ? 'yes' : 'no'])
const distRows = [
  ['(4, 5)', f(mhClean.d[3], 3), f(mhOne.d[3], 3), f(mhBoth.d[3], 3), f(mhReveal.d[3], 3)],
  ['(5, 4)', f(mhClean.d[4], 3), f(mhOne.d[4], 3), f(mhBoth.d[4], 3), f(mhReveal.d[4], 3)],
  ['(6, 6)', f(mhClean.d[5], 3), f(mhOne.d[5], 3), f(mhBoth.d[5], 3), f(mhReveal.d[5], 3)],
  ['(10, 2)', '—', f(mhOne.d[10], 3), f(mhBoth.d[10], 3), '—'],
  ['(1, 8)', '—', '—', f(mhBoth.d[11], 3), f(mhReveal.d[10], 3)],
  ['threshold', f(thr, 3), f(thr, 3), f(thr, 3), f(thr, 3)],
]

// Density and ensemble example: eight points in a tight cluster and one far point.
const CLOUD = [[0, 0], [0.2, 0.1], [-0.1, 0.2], [0.1, -0.2], [-0.2, -0.1], [0.3, -0.1], [-0.1, -0.3], [0.05, 0.25], [5, 5]]
const lofCloud = lof(CLOUD, 3)
const isoCloud = isolationScores(CLOUD, { trees: 100, subsample: 9, seed: 42 })
const cloudRows = CLOUD.map((pt, i) => [`(${pt[0]}, ${pt[1]})`, f(lofCloud.lof[i], 3), f(isoCloud[i], 3), i === 8 ? 'far point' : 'cluster'])

// Regression example: ten points on a line, then the last response is moved from 20.2 to 40.
const XS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]
const YC = [2.1, 3.9, 6.2, 8.0, 10.1, 12.2, 13.8, 16.1, 18.0, 20.2]
const YO = [...YC.slice(0, 9), 40]
const fitC = olsMulti(XS.map(x => [x]), YC)
const fitO = olsMulti(XS.map(x => [x]), YO)
const cookC = cooksDistance(XS.map(x => [x]), YC)
const cookO = cooksDistance(XS.map(x => [x]), YO)
const cookThreshold = 4 / XS.length
const cookRows = XS.map((x, i) => [String(x), f(YC[i], 1), f(YO[i], 1), f(fitC.hDiag[i], 3), f(cookC[i], 3), f(cookO[i], 3)])
const X11 = [...XS, 20], Y11 = [...YC, 24]
const hLev = hatValues(X11.map(x => [x]))
const cookLev = cooksDistance(X11.map(x => [x]), Y11)
const fitLev = olsMulti(X11.map(x => [x]), Y11)

const vChart = chart({
  title: 'Ten values with one extreme observation and the Tukey upper fence',
  xLabel: 'observation index', yLabel: 'value',
  caption: `Values in order: ${V.join(', ')}. The upper Tukey fence is Q3 + 1.5 IQR = ${f(sv.q3, 1)} + 1.5 × ${f(sv.iqr, 1)} = ${f(fenceHi, 1)}; the observation 100 lies far above it while the other nine lie between 10 and 16.`,
  series: [
    { name: 'observations', kind: 'scatter' as const, pts: V.map((v, i) => [i + 1, v] as [number, number]) },
    { name: `upper fence = ${f(fenceHi, 1)}`, kind: 'line' as const, dashed: true, pts: [[1, fenceHi], [10, fenceHi]] as [number, number][] },
  ],
})
const maskChart = chart({
  title: 'Masking: two opposite points added to ten correlated points',
  xLabel: 'x', yLabel: 'y',
  caption: `The ten core points follow a positive trend. Adding (10, 2) and (1, 8) gives both Mahalanobis distances ${f(mhBoth.d[10], 3)} and ${f(mhBoth.d[11], 3)}, below the ${f(thr, 3)} threshold, because the two points inflate the covariance in opposite directions.`,
  series: [
    { name: 'core points', kind: 'scatter' as const, pts: BX.map(pt => [pt[0], pt[1]] as [number, number]) },
    { name: 'added points (10, 2) and (1, 8)', kind: 'scatter' as const, pts: [[10, 2], [1, 8]] as [number, number][] },
  ],
})
const lofChart = chart({
  title: 'Local Outlier Factor (k = 3) for eight cluster points and one far point',
  xLabel: 'point index', yLabel: 'LOF', xCats: CLOUD.map((_, i) => String(i + 1)),
  caption: `LOF is about 1 for the eight cluster points (range ${f(Math.min(...lofCloud.lof.slice(0, 8)), 3)} to ${f(Math.max(...lofCloud.lof.slice(0, 8)), 3)}) and ${f(lofCloud.lof[8], 2)} for the far point at (5, 5). A value well above 1 means the point's neighbours are much denser than the point's own neighbourhood.`,
  series: [{ name: 'LOF', kind: 'bar' as const, pts: lofCloud.lof.map((v, i) => [i, +v.toFixed(3)] as [number, number]) }],
})
const regChart = chart({
  title: 'One changed response: the fitted line before and after',
  xLabel: 'x', yLabel: 'y',
  caption: `Clean data: fit y = ${f(fitC.beta[0], 3)} + ${f(fitC.beta[1], 3)}x, R² = ${f(fitC.r2, 4)}. With the last response changed from ${f(YC[9], 1)} to ${f(YO[9], 1)}: fit y = ${f(fitO.beta[0], 3)} + ${f(fitO.beta[1], 3)}x, R² = ${f(fitO.r2, 4)}. The single point has Cook's distance ${f(cookO[9], 2)} and tilts the whole line.`,
  series: [
    { name: 'original responses', kind: 'scatter' as const, pts: XS.slice(0, 9).map((x, i) => [x, YC[i]] as [number, number]) },
    { name: 'changed response (10, 40)', kind: 'scatter' as const, pts: [[10, 40]] as [number, number][] },
    { name: `clean fit ${f(fitC.beta[0], 2)} + ${f(fitC.beta[1], 2)}x`, kind: 'line' as const, dashed: true, pts: [[1, fitC.beta[0] + fitC.beta[1]], [10, fitC.beta[0] + fitC.beta[1] * 10]] as [number, number][] },
    { name: `contaminated fit ${f(fitO.beta[0], 2)} + ${f(fitO.beta[1], 2)}x`, kind: 'line' as const, pts: [[1, fitO.beta[0] + fitO.beta[1]], [10, fitO.beta[0] + fitO.beta[1] * 10]] as [number, number][] },
  ],
})
const robustChart = chart({
  title: 'Mean, median, trimmed mean and winsorised mean on the ten-value sample',
  xLabel: 'summary', yLabel: 'value', xCats: ['mean', 'median', 'trimmed 10%', 'winsorised 10%'],
  caption: `The ordinary mean is ${f(sv.mean, 2)}, while the median, the 10% trimmed mean and the 10% winsorised mean all equal ${f(trimmedMean, 2)}. The robust summaries are unaffected by moving the largest value from 16 to 100.`,
  series: [{ name: 'summary value', kind: 'bar' as const, pts: [sv.mean, sv.median, trimmedMean, winsorMean].map((v, i) => [i, +v.toFixed(2)] as [number, number]) }],
})

const chapters = [
  { id: 'foundations', title: 'What Is an Outlier?', kind: 'fundamentals' as const, blocks: [
    p(r`An outlier is an observation that lies far from the bulk of the data under some model of how the data should behave. The definition is relative: far from the bulk in one variable, far from the pattern in several variables at once, or far from what a regression predicts given its predictors. A value that is extreme for one purpose is unremarkable for another — a salary of 500 thousand is unusual in a general population and ordinary among senior surgeons — so detection is always relative to a stated population and a stated rule.`),
    def('Outlier', r`An observation whose value, or whose combination of values across variables, is unusually far from the rest of the data under a specified model or distance. An outlier may be a recording error, a member of a different population, or a genuine extreme event.`),
    def('Anomaly and novelty', r`An anomaly is an observation that does not conform to the normal pattern of the data; novelty detection describes the same idea when the training data are assumed clean and new observations are screened against them. The statistical tools are shared; the difference is whether the reference sample may itself contain anomalies.`),
    p(r`It helps to separate three questions that are often conflated. Detection asks which observations are unusual under a stated rule. Explanation asks why they are unusual: a data-entry error, a unit mix-up, a sensor fault, a mixture of two populations, or a real rare event. Action asks what to do: correct, remove, keep and model robustly, or report separately. Only the first question is statistical; the second needs domain knowledge and the third needs judgement about consequences. Deleting an outlier that is a genuine rare event can be as damaging as keeping one that is a data-entry error.`),
    table('Kinds of outlier and typical detection methods', ['Kind', 'Example', 'Typical methods'], [
      ['Univariate extreme', 'One temperature reading of 100 degrees among readings near 20', 'z-score, modified z-score, Tukey fences, Grubbs test'],
      ['Multivariate outlier', 'A point far from the cloud in two correlated variables while ordinary in each alone', 'Mahalanobis distance, robust covariance, isolation forest'],
      ['Regression influence or leverage', 'One point with an extreme predictor that tilts the fitted line', 'Leverage h_ii, Cook\'s distance, residual plots'],
      ['Local density outlier', 'A point in a sparse region while other regions are dense', 'Local Outlier Factor, k-nearest-neighbour distance'],
      ['Contextual outlier', 'A high electricity reading that is normal in summer but not in winter', 'Context-specific models or seasonal residuals'],
      ['Collective outlier', 'A short sequence of readings that is jointly implausible though each value is ordinary', 'Sequence or window models, subsequence distances'],
    ]),
    p(r`The classical summaries are themselves dragged by the outlier they are meant to expose. The arithmetic mean and the standard deviation give every observation weight proportional to its squared deviation from the mean, so one extreme value moves the mean toward itself and inflates the standard deviation enough to make its own z-score look modest. This is the masking effect: the very presence of the outlier hides it. The median and the median absolute deviation depend only on the order of the values and resist up to half the sample being corrupted.`),
    eq('Mean and sample standard deviation under contamination', r`\bar x = \frac{1}{n}\sum_{i=1}^{n} x_i,\qquad s = \sqrt{\frac{1}{n-1}\sum_{i=1}^{n}(x_i - \bar x)^2},\qquad \text{breakdown point of } (\bar x, s) = 0`),
    p(r`The breakdown point of an estimator is the fraction of observations that can be made arbitrarily large before the estimate becomes meaningless. For the mean and standard deviation it is zero: a single arbitrarily large value sends both to infinity. For the median it is 50%, and for the MAD it is also 50%. The next worked example shows the practical consequence on ten numbers, nine of which lie between 10 and 16.`),
    example('How one extreme value moves the mean and the standard deviation',
      'The sample is 10, 11, 12, 12, 13, 14, 15, 15, 16 and 100. Compute the mean, the sample standard deviation, the median, the interquartile range and the scaled MAD, and compare the two families of summaries.',
      [`n = 10, sum = ${V.reduce((a, b) => a + b, 0)}`, 'ordered values: 10, 11, 12, 12, 13, 14, 15, 15, 16, 100', `deviations from the mean: ${V.map(v => f(v - sv.mean, 1)).join(', ')}`],
      r`\bar x = \frac{218}{10} = ${f(sv.mean, 1)},\qquad s = \sqrt{\frac{\sum (x_i - \bar x)^2}{9}} = ${f(sv.sd, 2)},\qquad \text{median} = \frac{13 + 14}{2} = 13.5`,
      [r`Mean $= 218/10 = ${f(sv.mean, 1)}$.`, r`Squared deviations sum to $6827.6$, so $s^2 = 6827.6/9 = ${f(sv.sd ** 2, 2)}$ and $s = ${f(sv.sd, 2)}$.`, r`Median: average of the fifth and sixth order statistics, $(13 + 14)/2 = 13.5$.`, r`Quartiles $Q_{0.25} = ${f(sv.q1, 1)}$, $Q_{0.75} = ${f(sv.q3, 1)}$, so IQR $= ${f(sv.iqr, 1)}$; MAD $= ${f(mad(V), 1)}$ and scaled MAD $= 1.4826 \times ${f(mad(V), 1)} = ${f(scaledMad(V), 2)}$.`],
      r`Mean ${f(sv.mean, 1)} and sd ${f(sv.sd, 2)} against median ${f(sv.median, 1)}, IQR ${f(sv.iqr, 1)} and scaled MAD ${f(scaledMad(V), 2)}.`,
      r`The single value 100 pulls the mean from about 13.5 to ${f(sv.mean, 1)} and the standard deviation to ${f(sv.sd, 2)}, eight times the scaled MAD of ${f(scaledMad(V), 2)}. A z-score computed with this mean and sd is only 2.84, which is why the classical rule needs care.`),
    eq('Variance inflation under contamination', r`s^2 \approx (1 - \varepsilon)\,\sigma_0^2 + \varepsilon(1 - \varepsilon)\,\Delta^2,\qquad \varepsilon = \text{contaminated fraction},\quad \Delta = \mu_1 - \mu_0`),
    p(r`The approximation treats the data as a mixture: a proportion $1-\varepsilon$ from a clean population with mean $\mu_0$ and variance $\sigma_0^2$, and a proportion $\varepsilon$ from a shifted population with mean $\mu_1 = \mu_0 + \Delta$. The variance of the mixture is the average of the within-group variances plus the variance of the group means, which gives the formula. With $\varepsilon = 0.1$ and a shift of 80, the second term alone is $0.09 \times 6400 = 576$, which is most of the observed variance of ${f(sv.sd ** 2, 1)}. The outlier contributes almost all the variance it is then measured against.`),
    note('info', 'Synthetic data in this planet', r`All datasets in this planet are small synthetic examples defined in the shared numeric core: a ten-value univariate sample, a ten-point correlated cloud with added contaminants, a nine-point density example and a ten-point regression line with one changed response. Every z-score, distance, LOF value, isolation score and Cook's distance quoted in the text is computed from these datasets by the same functions that drive the laboratory.`),
  ] },
  { id: 'concepts', title: 'Univariate Rules: z-Score, Modified z, Tukey Fences and Grubbs', kind: 'concepts' as const, blocks: [
    p(r`Four classical rules dominate univariate outlier screening. Each standardises an observation by a measure of the spread and flags values beyond a threshold. They differ in which spread they use and in whether the threshold is fixed or adjusted for sample size, and those differences decide how well they behave when the outlier is part of the spread estimate.`),
    eq('z-score', r`z_i = \frac{x_i - \bar x}{s},\qquad \text{flag if } |z_i| > 3 \;\;(\text{about } 0.3\% \text{ of a normal sample})`),
    eq('Modified z-score (Iglewicz and Hoaglin)', r`M_i = \frac{0.6745\,(x_i - \mathrm{median}(x))}{\mathrm{MAD}},\qquad \mathrm{MAD} = \mathrm{median}\,\lvert x_i - \mathrm{median}(x)\rvert,\qquad \text{flag if } |M_i| > 3.5`),
    eq('Tukey fences', r`\text{lower} = Q_{0.25} - k\,\mathrm{IQR},\qquad \text{upper} = Q_{0.75} + k\,\mathrm{IQR},\qquad k = 1.5 \text{ (outlier) or } 3 \text{ (far out)}`),
    eq("Grubbs' test statistic and critical value", r`G = \frac{\max_i \lvert x_i - \bar x \rvert}{s},\qquad G_{\text{crit}} = \frac{n-1}{\sqrt{n}}\sqrt{\frac{t^2}{n - 2 + t^2}},\qquad t = t_{1 - \alpha/(2n),\, n-2}`),
    p(r`The constant 0.6745 in the modified z-score makes the MAD a consistent estimate of the standard deviation for normal data, because the median of the absolute deviations of a normal sample is about 0.6745 standard deviations. A modified z-score above 3.5 therefore corresponds roughly to a z-score above 3.5, but computed with a spread that the outlier cannot inflate. The Tukey fences come from the boxplot: the box spans the middle half of the data and the whiskers extend 1.5 box lengths beyond it. Grubbs' test is a formal hypothesis test of the null hypothesis that all observations come from the same normal distribution; its critical value grows with the sample size through the t quantile at tail probability $\alpha/(2n)$, a Bonferroni-style adjustment for testing the most extreme of $n$ values.`),
    table('Comparison of univariate rules', ['Rule', 'Spread used', 'Flag when', 'Breakdown of spread', 'Notes'], [
      ['z-score', 'Mean and sd', '|z| > 3', '0%', 'Fails when the outlier inflates the sd; assumes approximate normality'],
      ['Modified z', 'Median and MAD', '|M| > 3.5', '50%', 'Recommended default for univariate screening; infinite when MAD = 0'],
      ['Tukey fences', 'Quartiles and IQR', 'outside Q1 − 1.5 IQR or Q3 + 1.5 IQR', '25%', 'Ties to the boxplot; 3 × IQR marks far outliers; no normality assumption'],
      ['Grubbs', 'Mean and sd', 'G > G critical at level alpha', '0%', 'Formal test for one outlier under normality; not for several outliers at once'],
    ]),
    table('The ten-value sample under four rules', ['x', 'z', 'modified z', '|z| > 3', '|M| > 3.5', 'Tukey fence'], vRows),
    p(r`The table makes the masking effect concrete. The z-score of the largest value is only ${f(zV[9], 2)}, below the usual threshold of 3, because the standard deviation is ${f(sv.sd, 2)}: the outlier has inflated the very quantity used to judge it. The modified z-score of the same value is ${f(mzV[9], 2)}, the Tukey fence flags it because the upper fence is ${f(fenceHi, 1)}, and Grubbs' test gives $G = ${f(grV.G, 3)}$ against a critical value of $${f(grV.critical, 3)}$. Three of the four rules flag the value; the z-score alone does not.`),
    example('Flagging the extreme value with all four rules',
      'For the sample 10, 11, 12, 12, 13, 14, 15, 15, 16 and 100, compute the z-score, modified z-score, Tukey fences and Grubbs test for the largest value, and state which rules flag it.',
      [`mean = ${f(sv.mean, 1)}, sd = ${f(sv.sd, 3)}`, `median = ${f(sv.median, 1)}, MAD = ${f(mad(V), 1)}, Q1 = ${f(sv.q1, 1)}, Q3 = ${f(sv.q3, 1)}, IQR = ${f(sv.iqr, 1)}`, `n = 10, alpha = 0.05`],
      r`z = \frac{100 - ${f(sv.mean, 1)}}{${f(sv.sd, 2)}} = ${f(zV[9], 2)},\qquad M = \frac{0.6745\,(100 - 13.5)}{1.5} = ${f(mzV[9], 2)},\qquad G = ${f(grV.G, 3)} > ${f(grV.critical, 3)}`,
      [r`z-score: $(100 - ${f(sv.mean, 1)})/${f(sv.sd, 2)} = ${f(zV[9], 2)}$, which is below 3, so the z-rule does not flag it.`, r`Modified z-score: $0.6745 \times (100 - 13.5)/1.5 = ${f(mzV[9], 2)}$, far above 3.5, so the modified z-rule flags it.`, r`Tukey: upper fence $15 + 1.5 \times 3 = ${f(fenceHi, 1)}$; 100 lies above it, so the fence flags it.`, r`Grubbs: $G = ${f(grV.G, 3)}$ against critical value ${f(grV.critical, 3)}$ (t quantile ${f(tQuantile(1 - 0.05 / 20, 8), 3)}$ on 8 degrees of freedom); flagged.`],
      r`Modified z, Tukey fences and Grubbs flag 100; the z-score does not because the outlier inflates the standard deviation.`,
      r`When one rule disagrees with the others, look at what the rule assumes. The z-score assumes the mean and standard deviation describe the bulk; here they do not. The modified z-score and the fences are the more trustworthy univariate screens for a single extreme value.`),
    p(r`A large value is not automatically an outlier. Whether a point is flagged depends on the sample size and on how far it lies from the rest, and in small samples the Grubbs critical value is large enough that moderately extreme values are not significant. The next example shows a value that looks unusual but passes the formal test, which is a reminder that detection rules trade sensitivity against false alarms and should be chosen with the cost of each in mind.`),
    example('A large value that is not flagged by Grubbs',
      'Replace the value 100 in the sample by 18, giving 10, 11, 12, 12, 13, 14, 15, 15, 16, 18. Compute Grubbs test and explain the result.',
      ['sample: 10, 11, 12, 12, 13, 14, 15, 15, 16, 18', `n = 10, alpha = 0.05, critical value ${f(grubbsSmall.critical, 3)}`],
      r`G = \frac{\lvert 18 - \bar x \rvert}{s} = ${f(grubbsSmall.G, 3)} < ${f(grubbsSmall.critical, 3)}`,
      [r`Mean of the modified sample: $(10 + 11 + 12 + 12 + 13 + 14 + 15 + 15 + 16 + 18)/10 = ${f(sSmall.mean, 1)}$.`, r`Standard deviation: $s = ${f(sSmall.sd, 3)}$.`, r`$G = 4.4 / ${f(sSmall.sd, 3)} = ${f(grubbsSmall.G, 3)}$, below the critical value $${f(grubbsSmall.critical, 3)}$.`],
      r`Grubbs does not flag 18: G = ${f(grubbsSmall.G, 3)} is below the critical value ${f(grubbsSmall.critical, 3)}.`,
      r`In a sample of ten the critical value is large, so a value that is moderately separated from the rest is not statistically unusual under the normal model. Flagging is a screening decision; whether to act on a point also depends on how much it changes the analysis.`),
    vChart,
    p(r`The chart shows the same sample with the upper fence drawn at ${f(fenceHi, 1)}. Nine points sit between 10 and 16; the tenth lies an order of magnitude above the fence. Plotting the values with the rule drawn on top is the simplest way to check that a threshold behaves sensibly, because a rule that flags many ordinary points or misses an obvious extreme value is visible at a glance.`),
    h3('Zero MAD and other edge cases'),
    p(r`When more than half the values are identical, the MAD is zero and the modified z-score is undefined. The implementation returns zero for observations equal to the median and infinite for the others, which flags any differing value; that is defensible for screening but should be treated as a signal that the variable is nearly constant or heavily discretised rather than as a precise rule. The same care applies to the IQR: when it is zero, the Tukey fences collapse onto the quartiles and every value different from them is flagged.`),
  ] },
  { id: 'math', title: 'Multivariate Outliers, Mahalanobis Distance and the Masking Effect', kind: 'math' as const, blocks: [
    p(r`A point can be ordinary in every variable on its own and still be unusual in combination. A house with a small area and a very high price is not extreme in area or in price separately, but it breaks the relationship between them. Univariate rules cannot see such points because they examine each column in isolation. The multivariate generalisation of the z-score measures how far a point lies from the centre of the joint distribution, taking the correlations between variables into account.`),
    eq('Covariance matrix and Mahalanobis distance', r`\hat\Sigma = \frac{1}{n-1}\sum_{i=1}^{n}(x_i - \bar x)(x_i - \bar x)^{\top},\qquad D^2(x) = (x - \bar x)^{\top}\,\hat\Sigma^{-1}\,(x - \bar x)`),
    p(r`The Mahalanobis distance squares the standardised deviation in the metric defined by the inverse covariance matrix. When the variables are uncorrelated and have equal variance, $\hat\Sigma$ is a multiple of the identity and $D^2$ reduces to the sum of squared z-scores. When variables are correlated, directions in which the data vary little are penalised more heavily than directions of large variation, so a point that follows the correlation is not far even if its coordinates look large, while a point that departs from the correlation is far even if each coordinate is modest.`),
    eq('Null distribution and threshold', r`D^2(X) \sim \chi^2_p \;\text{ for } X \sim N_p(\mu, \Sigma),\qquad \text{flag if } D(x) > \sqrt{\chi^2_{p,\,0.975}}`),
    p(r`Under a multivariate normal distribution the squared Mahalanobis distance of a new observation follows a chi-square distribution with $p$ degrees of freedom. A 97.5% threshold therefore flags about 2.5% of clean observations by construction: with 60 clean points, roughly one or two false alarms are expected. That rate is a deliberate choice; lowering the threshold catches more genuine outliers at the price of more false alarms. The threshold grows with the dimension, as the table shows.`),
    table('Chi-square 97.5% quantiles and Mahalanobis thresholds by dimension', ['Dimensions p', 'Chi-square 0.975 quantile', 'Distance threshold'], chi2Rows),
    p(r`The ten core points of the bivariate example follow a clear positive trend, with mean (${f(mhClean.mu[0], 1)}, ${f(mhClean.mu[1], 1)}), covariance matrix with entries ${f(mhClean.cov[0][0], 3)}, ${f(mhClean.cov[0][1], 3)} and ${f(mhClean.cov[1][1], 3)}, and Mahalanobis distances between ${f(Math.min(...mhClean.d), 3)} and ${f(Math.max(...mhClean.d), 3)}, all below the bivariate threshold of ${f(thr, 3)}. None of the ten points is a multivariate outlier. Now add a point at (10, 2), far below the trend at the right edge.`),
    example('One point off the trend: Mahalanobis distance before and after',
      'Add the point (10, 2) to the ten core points. Compute its Mahalanobis distance using the clean mean and covariance, then recompute all distances using the mean and covariance of the eleven points. Compare the two values and the distances of the core points.',
      [`clean mean (${f(mhClean.mu[0], 2)}, ${f(mhClean.mu[1], 2)})`, `clean covariance [[${f(mhClean.cov[0][0], 3)}, ${f(mhClean.cov[0][1], 3)}], [${f(mhClean.cov[0][1], 3)}, ${f(mhClean.cov[1][1], 3)}]]`, `threshold ${f(thr, 3)}`, 'added point (10, 2)'],
      r`D^2(x) = (x - \bar x)^{\top}\hat\Sigma^{-1}(x - \bar x),\qquad D_{\text{clean}}(10, 2) = ${f(dCleanParams[0], 3)},\qquad D_{\text{contaminated}}(10, 2) = ${f(mhOne.d[10], 3)}`,
      [r`Using the clean mean and covariance, the distance of (10, 2) is $${f(dCleanParams[0], 3)}$, far above the threshold ${f(thr, 3)}.`, r`Recomputing with the eleven-point covariance gives $${f(mhOne.d[10], 3)}$: the point's own presence inflates the covariance and shrinks its distance by more than half.`, r`The distance of the ordinary point (4, 5) falls from ${f(mhClean.d[3], 3)} to ${f(mhOne.d[3], 3)}, and (5, 4) falls from ${f(mhClean.d[4], 3)} to ${f(mhOne.d[4], 3)}.`, r`The point is still flagged at ${f(mhOne.d[10], 3)} against ${f(thr, 3)}, but the margin is much smaller than the clean-parameter distance suggests.`],
      r`Distance ${f(dCleanParams[0], 3)} with clean parameters against ${f(mhOne.d[10], 3)} after the point is included; the covariance inflation dilutes the distance and shrinks the distances of ordinary points.`,
      r`Classical Mahalanobis distance uses the sample covariance, which has breakdown point zero: one extreme point can pull the covariance far enough to hide itself or other points. The next example shows the extreme case, masking, where two points hide each other completely.`),
    p(r`Masking occurs when several outliers inflate the covariance so much that none of them exceeds the threshold. Add two points to the ten core points: (10, 2) below the trend at the right and (1, 8) above the trend at the left. They pull the covariance in opposite directions: the off-diagonal covariance drops from ${f(mhClean.cov[0][1], 3)} to ${f(mhBoth.cov[0][1], 3)}, the data cloud becomes nearly spherical, and the two contaminants move toward the edge of a much larger ellipse. Their distances fall to ${f(mhBoth.d[10], 3)} and ${f(mhBoth.d[11], 3)}, both below ${f(thr, 3)}: neither is flagged.`),
    example('Masking and revelation with two contaminants',
      'Add both (10, 2) and (1, 8) to the ten core points and compute all Mahalanobis distances. Then remove (10, 2) and recompute the distance of (1, 8).',
      [`threshold ${f(thr, 3)}`, `covariance with both points: [[${f(mhBoth.cov[0][0], 3)}, ${f(mhBoth.cov[0][1], 3)}], [${f(mhBoth.cov[0][1], 3)}, ${f(mhBoth.cov[1][1], 3)}]]`, `covariance with only (1, 8) added: [[${f(mhReveal.cov[0][0], 3)}, ${f(mhReveal.cov[0][1], 3)}], [${f(mhReveal.cov[0][1], 3)}, ${f(mhReveal.cov[1][1], 3)}]]`],
      r`D_{\text{both}}(10, 2) = ${f(mhBoth.d[10], 3)} < ${f(thr, 3)},\qquad D_{\text{both}}(1, 8) = ${f(mhBoth.d[11], 3)} < ${f(thr, 3)},\qquad D_{\text{revealed}}(1, 8) = ${f(mhReveal.d[10], 3)} > ${f(thr, 3)}`,
      [r`With both points present, distances of the two contaminants are ${f(mhBoth.d[10], 3)} and ${f(mhBoth.d[11], 3)}, both below the threshold: masked.`, r`Removing (10, 2) restores the correlation: the covariance of the remaining eleven points has off-diagonal ${f(mhReveal.cov[0][1], 3)}, and the distance of (1, 8) becomes ${f(mhReveal.d[10], 3)}, above the threshold: revealed.`, r`Using the clean mean and covariance, the distance of (1, 8) would have been ${f(dCleanParams[1], 3)}.`, r`Neither contaminant is extreme in x or y alone, so univariate rules on x or y would miss them as well.`],
      r`Both contaminants are masked (${f(mhBoth.d[10], 3)} and ${f(mhBoth.d[11], 3)} below ${f(thr, 3)}); removing one reveals the other at ${f(mhReveal.d[10], 3)}.`,
      r`Masking is the multivariate form of the variance inflation seen with the z-score. It is why robust covariance estimators are used in practice and why removing flagged points one at a time and refitting is a standard diagnostic.`),
    table('Mahalanobis distances of selected points under four configurations', ['Point', 'Clean ten points', 'With (10, 2)', 'With both contaminants', 'With (1, 8) only'], distRows),
    maskChart,
    p(r`The scatter shows why the two contaminants are hard to see. The ten core points form a tilted ellipse; the two added points lie on opposite sides of it, roughly on the line perpendicular to the trend. Together they stretch the ellipse along that perpendicular until both points sit comfortably inside it. A single point at (10, 2) stretches the ellipse in one direction only, which is why one contaminant is still flagged at ${f(mhOne.d[10], 3)} while two opposite contaminants mask each other.`),
    h3('Robust covariance and the minimum covariance determinant'),
    p(r`The remedy is to estimate the centre and covariance from the bulk of the data rather than from all of it. The minimum covariance determinant estimator, MCD, searches for the subset of $h$ observations whose covariance matrix has the smallest determinant, uses that subset's mean and covariance as robust estimates, and then computes Mahalanobis distances with those robust parameters. With $h$ about half the sample, up to roughly half the observations can be arbitrarily corrupted without pulling the estimate away from the clean cloud.`),
    eq('Minimum covariance determinant objective', r`(\hat\mu_{\text{MCD}}, \hat\Sigma_{\text{MCD}}) = \arg\min_{\substack{S \subset \{1,\dots,n\}\\ |S| = h}} \det\Big(\widehat{\mathrm{Cov}}(S)\Big),\qquad h \approx \lfloor (n + p + 1)/2 \rfloor`),
    p(r`The exact minimisation is combinatorial, so practical implementations use the fast-MCD algorithm, which draws many random starting subsets, iteratively replaces the worst points by better ones and keeps the subset with the smallest determinant. The robust distance is then $D_{\text{rob}}(x) = \sqrt{(x - \hat\mu_{\text{MCD}})^{\top}\hat\Sigma_{\text{MCD}}^{-1}(x - \hat\mu_{\text{MCD}})}$, compared with a chi-square threshold that is typically scaled up slightly to account for the estimation of the subset. In the masked example, a robust estimate computed from the ten core points would recover the clean covariance of the table and flag both contaminants.`),
    note('proof', 'Why squared Mahalanobis distances follow a chi-square distribution', r`If $X \sim N_p(\mu, \Sigma)$ and $\Sigma$ is invertible, then $Z = \Sigma^{-1/2}(X - \mu) \sim N_p(0, I)$. The squared Mahalanobis distance is $D^2 = (X - \mu)^{\top}\Sigma^{-1}(X - \mu) = Z^{\top}Z = \sum_{j=1}^{p} Z_j^2$, a sum of $p$ independent squared standard normals, which by definition has a chi-square distribution with $p$ degrees of freedom. With estimated mean and covariance the distribution is only approximately chi-square, which is one reason the threshold is a guide rather than an exact test.`),
  ] },
  { id: 'advanced', title: 'Density, Neighbourhood and Ensemble Methods; Regression Diagnostics', kind: 'advanced' as const, blocks: [
    p(r`Distance from a single global centre is not always the right notion of unusual. Data often form clusters of different densities, and a point can be an outlier locally, in a sparse region next to a dense cluster, even though it is not far from the global centre. Local density methods compare each point with its neighbours rather than with the whole dataset. Ensemble methods combine many simple random partitions to score how easily a point can be separated from the rest. Regression diagnostics ask a different question again: not whether a point is unusual in its predictors, but whether it changes the fitted model.`),
    h3('Local Outlier Factor'),
    p(r`The Local Outlier Factor compares the local density around a point with the local densities around its $k$ nearest neighbours. For each point, the k-distance is the distance to its k-th nearest neighbour, and the reachability distance from point $i$ to point $j$ is the larger of the distance between them and the k-distance of $j$. The local reachability density of a point is the inverse of the average reachability distance to its neighbours. A point surrounded by points in sparse regions has a low local density; if its neighbours sit in denser regions, the ratio of their density to its own is large and the point is flagged.`),
    eq('Reachability distance and local reachability density', r`\mathrm{reach}_k(i, j) = \max\big\{k\text{-distance}(j),\; d(i, j)\big\},\qquad \mathrm{lrd}_k(i) = \Big(\frac{1}{|N_k(i)|}\sum_{j \in N_k(i)} \mathrm{reach}_k(i, j)\Big)^{-1}`),
    eq('Local Outlier Factor', r`\mathrm{LOF}_k(i) = \frac{1}{|N_k(i)|}\sum_{j \in N_k(i)} \frac{\mathrm{lrd}_k(j)}{\mathrm{lrd}_k(i)},\qquad \mathrm{LOF}_k \approx 1 \text{ for inliers},\quad \mathrm{LOF}_k \gg 1 \text{ for outliers}`),
    p(r`The nine-point example has eight points in a tight cluster around the origin and one far point at (5, 5). With $k = 3$, the cluster points have LOF values between ${f(Math.min(...lofCloud.lof.slice(0, 8)), 3)} and ${f(Math.max(...lofCloud.lof.slice(0, 8)), 3)}, while the far point has LOF ${f(lofCloud.lof[8], 2)}. Its neighbours are the cluster points, whose local densities are enormous compared with its own, so the ratio is large. Unlike Mahalanobis distance, LOF does not assume a single elliptical cloud, so it handles clusters of different densities; the price is that it needs a choice of $k$ and a distance on standardised features, and it can be sensitive to both.`),
    lofChart,
    table('LOF and isolation score for the nine-point example', ['Point', 'LOF (k = 3)', 'Isolation score', 'Role'], cloudRows),
    h3('Isolation forest'),
    p(r`An isolation forest builds many random binary trees. Each tree repeatedly chooses a random feature and a random split value within the range of the data at that node, and partitions the points until each leaf holds a single point or a small group. Points that are unusual are cut off from the rest early and end up at shallow leaves; ordinary points require many splits to isolate. The anomaly score averages the path length across trees and maps it to a number between zero and one, where values above 0.5 are candidates for inspection and values near one are maximally isolated.`),
    eq('Average path length of an unsuccessful search and isolation score', r`c(n) = 2H(n-1) - \frac{2(n-1)}{n},\qquad s(x, n) = 2^{-\,\mathbb{E}[h(x)] / c(n)},\qquad H(i) \approx \ln i + 0.5772`),
    p(r`The factor $c(n)$ is the expected path length of a random point in a binary search tree of $n$ points, which normalises the score so that it does not depend on the subsample size. On the nine-point example, the eight cluster points score between ${f(Math.min(...isoCloud.slice(0, 8)), 3)} and ${f(Math.max(...isoCloud.slice(0, 8)), 3)} and the far point scores ${f(isoCloud[8], 3)}. The method is popular because it is fast, handles many dimensions without a covariance estimate and needs no assumption about the shape of the normal data; its scores are relative to the reference sample and should not be read as probabilities.`),
    example('LOF and isolation score for the far point',
      'For the nine-point example (eight points near the origin and the point (5, 5)), compute LOF with k = 3 and the isolation score with 100 trees on all nine points. Compare the two scores with those of the cluster points.',
      ['cluster: (0, 0), (0.2, 0.1), (−0.1, 0.2), (0.1, −0.2), (−0.2, −0.1), (0.3, −0.1), (−0.1, −0.3), (0.05, 0.25)', 'far point: (5, 5)', 'LOF with k = 3; isolation forest with 100 trees, subsample 9, seed 42'],
      r`\mathrm{LOF}_3(5,5) = ${f(lofCloud.lof[8], 2)},\qquad s(5,5) = ${f(isoCloud[8], 3)},\qquad \max_{\text{cluster}} \mathrm{LOF}_3 = ${f(Math.max(...lofCloud.lof.slice(0, 8)), 3)}`,
      [r`The far point's k-distance is ${f(lofCloud.kDistance[8], 3)} against at most ${f(Math.max(...lofCloud.kDistance.slice(0, 8)), 3)} for the cluster points.`, r`Its local reachability density is tiny because every neighbour is about 7 units away, while the neighbours' own densities are large.`, r`LOF: $${f(lofCloud.lof[8], 2)}$ for the far point against at most $${f(Math.max(...lofCloud.lof.slice(0, 8)), 3)}$ for the cluster.`, r`Isolation score: $${f(isoCloud[8], 3)}$ for the far point against at most $${f(Math.max(...isoCloud.slice(0, 8)), 3)}$ for the cluster.`],
      r`LOF ${f(lofCloud.lof[8], 2)} and isolation score ${f(isoCloud[8], 3)} for the far point, against cluster maxima of ${f(Math.max(...lofCloud.lof.slice(0, 8)), 3)} and ${f(Math.max(...isoCloud.slice(0, 8)), 3)}.`,
      r`Both methods separate the far point clearly. LOF expresses the separation as a density ratio and can be read directly; the isolation score is bounded between zero and one and is comparable across datasets of similar size.`),
    h3('Leverage and Cook\'s distance in regression'),
    p(r`In a regression the relevant question is whether an observation changes the fitted model. Two quantities describe this. Leverage measures how far an observation's predictors lie from the centre of the predictor space; it depends only on the predictors, not on the response. Cook's distance combines leverage with the size of the residual, so it measures how much the fitted values would move if the observation were removed. A point with high leverage and a small residual may barely affect the fit; a point with modest leverage and a large residual can move it a lot.`),
    eq('Leverage and Cook\'s distance', r`h_{ii} = x_i^{\top}(X^{\top}X)^{-1}x_i,\qquad D_i = \frac{e_i^2}{p\,s^2}\,\frac{h_{ii}}{(1 - h_{ii})^2},\qquad \text{inspect if } D_i > \frac{4}{n}`),
    p(r`In the formulas $x_i$ is the row of the design matrix including the intercept, $p$ is the number of parameters, $e_i$ is the residual and $s^2$ is the residual variance. Leverage values lie between $1/n$ and 1 and sum to $p$. For the ten points on a line, leverage is highest at the ends of the predictor range (${f(fitC.hDiag[0], 3)}$ at $x = 1$ and $x = 10$) and lowest near the middle (${f(fitC.hDiag[4], 3)}$). Moving the last response from 20.2 to 40 leaves the leverage unchanged, as it must, but changes the fit dramatically.`),
    example('Cook\'s distance for a single altered response',
      'The ten responses are 2.1, 3.9, 6.2, 8.0, 10.1, 12.2, 13.8, 16.1, 18.0 and 20.2 for x = 1 to 10. Change the last response to 40, refit the line and compute Cook\'s distance for each point. Which point is influential?',
      [`clean fit: y = ${f(fitC.beta[0], 4)} + ${f(fitC.beta[1], 4)}x, R² = ${f(fitC.r2, 4)}`, `changed fit: y = ${f(fitO.beta[0], 4)} + ${f(fitO.beta[1], 4)}x, R² = ${f(fitO.r2, 4)}`, `leverage of point 10: ${f(fitO.hDiag[9], 3)}`, `threshold 4/n = ${f(cookThreshold, 2)}`],
      r`D_i = \frac{e_i^2}{p\,s^2}\,\frac{h_{ii}}{(1 - h_{ii})^2},\qquad D_{10} = ${f(cookO[9], 3)} > \frac{4}{10} = ${f(cookThreshold, 2)}`,
      [r`Clean line: slope ${f(fitC.beta[1], 3)}, intercept ${f(fitC.beta[0], 3)}, $R^2 = ${f(fitC.r2, 4)}$.`, r`Changed line: slope ${f(fitO.beta[1], 3)}, intercept ${f(fitO.beta[0], 3)}, $R^2 = ${f(fitO.r2, 4)}$.`, r`Largest Cook's distance is ${f(cookO[9], 3)} at the changed point; the next largest is ${f(Math.max(...cookO.slice(0, 9)), 3)} at x = 9.`, r`On the clean data the largest Cook's distance is ${f(Math.max(...cookC), 3)}, below the threshold; changing one response raises it to $${f(cookO[9], 3)}$.`],
      r`Point 10 has Cook's distance ${f(cookO[9], 2)} against a threshold of ${f(cookThreshold, 2)}; the next largest is ${f(Math.max(...cookO.slice(0, 9)), 3)}. The single changed response moves the slope from ${f(fitC.beta[1], 2)} to ${f(fitO.beta[1], 2)}.`,
      r`A single point with high leverage and a large residual dominates the fit. Cook's distance detects it; a plot of residuals against leverage, or simply refitting without each suspicious point, confirms the influence.`),
    regChart,
    table('Responses, leverage and Cook\'s distance for the ten regression points', ['x', 'original y', 'changed y', 'leverage h', 'Cook D original', 'Cook D changed'], cookRows),
    p(r`A high-leverage point need not be an outlier. A point at $x = 20$ lies far beyond the predictor range and therefore has leverage ${f(hLev[10], 3)}$ in the regression with eleven points, yet a response close to the trend line produces only a modest Cook's distance. In the bivariate cloud, the point (20, 12) lies along the correlation direction and has Mahalanobis distance ${f(mhLev.d[10], 3)}, below the ${f(thr, 3)}$ threshold, so it is not a multivariate outlier at all; its influence would show only when it is paired with a response that departs from the trend. Leverage, outlyingness and influence are three different properties, and a point should be examined for each separately.`),
    p(r`Adding the point (20, 24) to the ten clean regression points illustrates the difference between leverage and influence. The point has leverage ${f(hLev[10], 3)}$, nearly seven times that of the highest-leverage point in the original data, and its Cook's distance is ${f(cookLev[10], 2)}$, far above the threshold of ${f(4 / 11, 2)}$. The fitted slope changes from ${f(fitC.beta[1], 3)} to ${f(fitLev.beta[1], 3)} and the intercept from ${f(fitC.beta[0], 3)} to ${f(fitLev.beta[0], 3)}$ even though the new point lies reasonably close to the original line. A high-leverage point has the potential to change the fit; whether it does depends on its response.`),
    code('python', `import numpy as np
from sklearn.covariance import EllipticEnvelope
from sklearn.ensemble import IsolationForest
from sklearn.neighbors import LocalOutlierFactor

X = np.array([[1, 2], [2, 3], [3, 3], [4, 5], [5, 4], [6, 6], [7, 5], [8, 7], [9, 6], [10, 7],
              [10, 2], [1, 8]], dtype=float)

# Robust covariance (minimum covariance determinant) with a chi-square decision rule
robust = EllipticEnvelope(contamination=0.1, random_state=0).fit(X)
print("robust flags:", robust.predict(X))

# Local density: negative_outlier_factor_ is -LOF; larger means more outlying
lof_model = LocalOutlierFactor(n_neighbors=3, novelty=False)
print("LOF:", np.round(-lof_model.fit_predict(X) * lof_model.negative_outlier_factor_, 2))

# Isolation forest: score_samples is the negative anomaly score
iso = IsolationForest(n_estimators=100, random_state=0).fit(X)
print("isolation:", np.round(-iso.score_samples(X), 3))
`, 'Outlier detection in scikit-learn. EllipticEnvelope is a robust covariance estimator in the MCD family; LocalOutlierFactor and IsolationForest implement the density and ensemble methods described above.'),
  ] },
  { id: 'applications', title: 'What to Do with a Flagged Point', kind: 'applications' as const, blocks: [
    p(r`A flag is the start of an investigation, not a verdict. The first question is whether the value is possible: a negative age, a temperature above the sensor range or a date in the future is an error and should be corrected or set to missing. The second question is whether it is a genuine extreme value. Rare events such as a large transaction, a heatwave or a record-breaking sale are often the most interesting observations in the dataset, and removing them can bias the analysis toward the ordinary. The third question is whether the conclusion changes if the point is kept, removed or modelled differently; if it does, both results should be reported.`),
    table('Response to a flagged observation', ['Situation', 'Action', 'Reason'], [
      ['Value is impossible (negative age, unit error)', 'Correct from the source or set to missing; document the correction', 'An impossible value is a recording error, not information'],
      ['Value is plausible but extreme in one variable', 'Keep it; report robust and non-robust summaries side by side', 'Deleting a genuine extreme event biases the analysis and hides the tail'],
      ['Point is a multivariate outlier but not influential', 'Investigate; keep unless it is an error', 'It may represent a distinct subpopulation worth modelling separately'],
      ['Point is influential in a regression (high Cook D)', 'Report the fit with and without it; consider robust regression', 'The conclusion may depend on a single observation'],
      ['Point is masked by others (robust methods needed)', 'Use robust covariance or iterative reweighting', 'Classical distances fail when several contaminants inflate the covariance'],
      ['Outlier suggests a different mechanism (MNAR)', 'Model the process or run a sensitivity analysis', 'The value may be missing for a reason related to its size'],
    ]),
    eq('Trimmed mean and winsorised mean', r`\bar x_{\alpha} = \frac{1}{n - 2\lfloor \alpha n \rfloor}\sum_{i = \lfloor \alpha n \rfloor + 1}^{n - \lfloor \alpha n \rfloor} x_{(i)},\qquad x^{\text{win}}_i = \min\big\{\max\{x_{(i)}, x_{(k+1)}\}, x_{(n-k)}\big\},\;\; k = \lfloor \alpha n \rfloor`),
    p(r`Two simple robust alternatives to the mean are the trimmed mean and the winsorised mean. The trimmed mean drops the $k$ smallest and $k$ largest observations and averages the rest. The winsorised mean replaces those $k$ extreme observations in each tail by the nearest remaining order statistic and then averages all $n$ values. Both reduce the influence of a few extreme values while using more information than the median, which discards everything except the middle.`),
    example('Trimmed and winsorised means on the ten-value sample',
      'For 10, 11, 12, 12, 13, 14, 15, 15, 16 and 100, compute the 10% trimmed mean and the 10% winsorised mean and compare them with the mean and the median.',
      ['n = 10, so k = floor(0.1 × 10) = 1', 'sorted values: 10, 11, 12, 12, 13, 14, 15, 15, 16, 100', 'drop or replace the smallest (10) and the largest (100)'],
      r`\bar x_{0.1} = \frac{1}{8}\sum_{i=2}^{9} x_{(i)} = \frac{108}{8} = ${f(trimmedMean, 1)},\qquad \bar x^{\text{win}} = \frac{135}{10} = ${f(winsorMean, 1)}`,
      [r`Trimmed mean: $(11 + 12 + 12 + 13 + 14 + 15 + 15 + 16)/8 = 108/8 = ${f(trimmedMean, 1)}$.`, r`Winsorised values: $11, 11, 12, 12, 13, 14, 15, 15, 16, 16$; their sum is $135$, so the mean is $${f(winsorMean, 1)}$.`, r`Ordinary mean: $${f(sv.mean, 1)}$; median: $${f(sv.median, 1)}$.`, r`Moving the largest value from 16 to 100 changes neither the trimmed nor the winsorised mean, because both ignore or cap the tail.`],
      r`Trimmed mean ${f(trimmedMean, 1)}, winsorised mean ${f(winsorMean, 1)}, median ${f(sv.median, 1)} against the ordinary mean ${f(sv.mean, 1)}.`,
      r`Both robust summaries agree with the median on this sample because the nine ordinary values are nearly symmetric. With a larger sample they would differ, and the trimmed mean would use more of the data than the median.`),
    robustChart,
    p(r`For regression, robust methods such as Huber regression or least trimmed squares downweight or discard influential points instead of deleting them by hand. Huber regression uses squared loss for small residuals and absolute loss for large ones, so an extreme response has bounded influence on the fit. Least trimmed squares fits the model to the subset of points with the smallest squared residuals. Both are available in standard libraries and are preferable to deleting points one by one when several may be influential.`),
    h3('Pitfalls when handling outliers'),
    list([
      'Deleting every point beyond a threshold without inspecting it: the threshold is a screening rule, not proof of error, and mechanical deletion biases the sample and hides the tail.',
      'Using a rule that assumes normality on data that are clearly skewed or heavy-tailed: on a log-normal variable, the largest values are expected, not anomalous.',
      'Computing the threshold from the full dataset and then evaluating models on a test split drawn from the same data: the removal decision has already seen the test points.',
      'Forgetting that an outlier in the test set is not an error to be removed after the fact: the model should be robust to it, or the decision rule should be part of the training pipeline.',
      'Removing outliers only from the target and not from the predictors, or the reverse: influence depends on the joint distribution.',
      'Using classical Mahalanobis distance with many variables and a small sample: the covariance estimate is unstable and masking is likely.',
      'Treating a flagged point as missing and then imputing it with the mean: that turns a possibly genuine extreme value into an ordinary one.',
      'Reporting the fit after removing a point without reporting the fit before removal: the reader cannot judge how much the conclusion depends on that decision.',
    ], true),
    note('warn', 'Outlier removal and data leakage', r`If outliers are removed using statistics of the full dataset, including the test set, the evaluation is no longer on unseen data. Fit any outlier rule, robust covariance or threshold on the training split only, then apply it unchanged to the test split. A test point that falls outside the training threshold is an honest surprise; deleting it after seeing the test score is leakage.`),
    details('Checklist for an outlier investigation', [
      list([
        'State the rule and the reference population before looking at which points it flags.',
        'Check the flagged values against the source: units, ranges, decimal points and duplicates.',
        'Look at univariate and multivariate views; a point ordinary in each column can still be a multivariate outlier.',
        'Use a robust covariance or density method when more than one contaminant is plausible.',
        'For regression, compute leverage and Cook\'s distance and refit without the influential points to see how much the conclusion depends on them.',
        'Prefer robust estimators or transformations to deleting genuine extreme values.',
        'Report results with and without the flagged points when the conclusion changes.',
        'Keep the detection rule in the pipeline code so the same rule is applied to new data.',
      ], true),
    ]),
    p(r`Limitations. This planet covers tabular outliers in continuous variables. Time series need temporal context, because a value that is ordinary in isolation can be a spike relative to the previous hour, and methods based on seasonal residuals or forecasting errors are more appropriate. High-dimensional data, such as images or text embeddings, break distance concentration: in hundreds of dimensions all pairs of points are nearly equidistant, and methods that rely on Euclidean distance lose power. Categorical data need different notions of rarity, and count data with many zeros need models that expect zeros rather than treating them as anomalies.`),
  ] },
  { id: 'lab', title: 'Outlier Detection Laboratory', kind: 'lab' as const, blocks: [
    lab(),
    p(r`The laboratory generates a reproducible two-dimensional cloud with a selectable contamination pattern and runs five detectors on it: z-score, modified z-score, Tukey fences, Mahalanobis distance with a chi-square threshold, LOF and an isolation forest. The scatterplot colours flagged points, the table lists the most suspicious points with each method's score, and the statistic grid reports how many points each method flags.`),
    list([
      'Start with the clean cloud: the methods flag only a few points, which are the false alarms expected from any 97.5% threshold.',
      'Switch to the contaminated cloud: the four added points are flagged by Mahalanobis distance, LOF and the isolation forest, while univariate z-scores on x or y miss some of them.',
      'Switch to the masking preset: the two contaminants inflate the covariance, so classical Mahalanobis distance flags neither; robust methods still find them.',
      'Change k for LOF from 3 to 15 and watch the scores of the added points change.',
      'Lower the Mahalanobis threshold and see how many clean points are flagged as the threshold falls.',
      'Compare the methods in the table: a point flagged by one method and not another is a prompt to inspect it rather than a contradiction.',
    ]),
    note('info', 'What the lab computes', r`The cloud is generated from seeded normal draws with a fixed correlation, and the added points are fixed offsets. zScores, modifiedZ, tukeyFlags, mahalanobis, lof and isolationScores are called on the selected dataset on every control change, and the scatter, table and counts are derived from their output. The chi-square threshold uses the 97.5% quantile for two dimensions.`),
  ] },
  { id: 'practice', title: 'Practice and References', kind: 'practice' as const, blocks: [
    quiz([
      { q: 'Why does the z-score of 100 in the ten-value sample fail to exceed 3?', options: ['Because 100 is not really an outlier', 'Because the outlier itself inflates the standard deviation used in the denominator', 'Because the mean is larger than 100', 'Because z-scores cannot exceed 3'], correct: 1, why: 'The standard deviation includes the outlier, so it is 27.54 instead of about 2.2, and 78.2 / 27.54 = 2.84.' },
      { q: 'Which summary has a breakdown point of 50%?', options: ['The sample mean', 'The sample standard deviation', 'The median', 'The range'], correct: 2, why: 'The median depends only on order and resists up to half the data being arbitrarily corrupted; the mean, standard deviation and range have breakdown zero.' },
      { q: 'Under a bivariate normal distribution, what is the 97.5% threshold for the Mahalanobis distance?', options: ['1.96', '2.716', '3.058', '7.378'], correct: 1, why: 'D² follows chi-square with 2 degrees of freedom; the 0.975 quantile is 7.378 and its square root is 2.716.' },
      { q: 'Two opposite outliers are added to a correlated cloud and classical Mahalanobis distance flags neither. What is this called?', options: ['Swamping', 'Masking', 'Leverage', 'Winsorising'], correct: 1, why: 'Masking occurs when outliers inflate the covariance so that their own distances fall below the threshold; removing one reveals the other.' },
      { q: 'What does an LOF value much larger than 1 indicate?', options: ['The point is at the global centre of the data', 'The point has a much lower local density than its neighbours', 'The point has a large residual in a regression', 'The point is perfectly isolated from the data'], correct: 1, why: 'LOF compares the local density of a point with the densities of its neighbours; values well above 1 mean the point sits in a sparser region.' },
      { q: 'In the isolation forest, what does an anomaly score close to 1 mean?', options: ['The point is very ordinary', 'The point is isolated after few splits and is a strong anomaly candidate', 'The tree has only one leaf', 'The point has zero leverage'], correct: 1, why: 'The score is 2 raised to the negative normalised path length; short average path length gives a score close to 1.' },
      { q: 'A regression point has high leverage but a small residual. What is its Cook\'s distance likely to be?', options: ['Very large, because leverage is high', 'Small, because Cook\'s distance also depends on the squared residual', 'Exactly zero', 'Equal to the leverage'], correct: 1, why: 'Cook\'s distance is proportional to e² × h/(1 − h)²; a small residual keeps it small even when leverage is high.' },
      { q: 'In the ten-value sample, which rule does NOT flag the value 100?', options: ['Modified z-score', 'Tukey fences', 'Grubbs test', 'z-score with threshold 3'], correct: 3, why: 'The z-score is 2.84, below 3; modified z is 38.9, the upper fence is 19.5 and Grubbs G is 2.839 above 2.290.' },
      { q: 'What is the 10% trimmed mean of 10, 11, 12, 12, 13, 14, 15, 15, 16 and 100?', options: ['21.8', '13.5', '14.0', '11.5'], correct: 1, why: 'With k = 1 the smallest and largest values are removed, leaving eight values summing to 108; 108/8 = 13.5.' },
      { q: 'Why should an outlier threshold never be computed on the full dataset before a train/test split?', options: ['It makes the computation slower', 'It leaks test-set information into the training pipeline', 'It changes the missingness mechanism', 'It always removes too few points'], correct: 1, why: 'The threshold and any removed points would depend on the test data, so the evaluation would no longer be on unseen data.' },
    ]),
    exercises([
      { level: 'basic', q: 'A sample has mean 20 and standard deviation 4. What is the z-score of the value 32, and is it flagged by the |z| > 3 rule?', hint: 'Subtract the mean and divide by the standard deviation.', answer: 'z = (32 − 20)/4 = 3.0, which is at the threshold; a strict |z| > 3 rule does not flag it, and the value sits exactly on the boundary.' },
      { level: 'basic', q: 'A sample has Q1 = 12, Q3 = 15. Give the Tukey fences with k = 1.5 and with k = 3.', hint: 'Fences are Q1 − k·IQR and Q3 + k·IQR.', answer: 'IQR = 3. With k = 1.5: 12 − 4.5 = 7.5 and 15 + 4.5 = 19.5. With k = 3: 12 − 9 = 3 and 15 + 9 = 24.' },
      { level: 'intermediate', q: 'For a sample of n = 15, what t quantile and critical value does Grubbs\' test use at alpha = 0.05?', hint: 't is the 1 − α/(2n) quantile on n − 2 degrees of freedom; the critical value is (n − 1)/√n × √(t²/(n − 2 + t²)).', answer: 't is the 0.998333 quantile on 13 degrees of freedom, about 3.15. Critical value = (14/√15) × √(9.92/(13 + 9.92)) = 3.615 × 0.658 = 2.38 (approximately).' },
      { level: 'intermediate', q: 'A point has Mahalanobis distance 2.5 in p = 2 dimensions. Is it flagged at the 97.5% threshold? What if p = 3?', hint: 'Compare with the square roots of the chi-square 0.975 quantiles: 7.378 for p = 2 and 9.348 for p = 3.', answer: 'For p = 2 the threshold is 2.716, so 2.5 is not flagged. For p = 3 the threshold is 3.058, so 2.5 is even further below it and is not flagged.' },
      { level: 'challenge', q: 'A dataset of 10 points has a regression with one predictor. Cook\'s distances are 0.02, 0.05, 0.08, 0.11, 0.04, 0.07, 0.10, 0.09, 0.12 and 0.80. Which points exceed the 4/n threshold and what would you do next?', hint: '4/n = 0.4; inspect points above it and refit without them.', answer: 'Only the tenth point (0.80) exceeds 4/n = 0.4. Refit the regression without it and compare the slope and R²; check the point against the source for a recording error, and report the fit with and without it if the conclusion changes.' },
      { level: 'challenge', q: 'An analyst applies a |z| > 3 rule to a log-normal income variable with 5,000 observations. Several of the highest incomes are flagged and deleted. Explain what is wrong and suggest a better approach.', hint: 'Think about the shape of the distribution and the purpose of the analysis.', answer: 'A log-normal variable is right-skewed by construction, so extreme high values are expected and the normal-theory z-rule is inappropriate. Deleting the largest incomes truncates the tail and biases the mean downward. Better: transform the variable (log or Box-Cox) and screen on the transformed scale, use robust summaries or a rule designed for skew data, and keep genuine extreme values unless they are verified errors.' },
    ]),
    refs([
      "Grubbs, F. E. (1950). Sample criteria for testing outlying observations. Annals of Mathematical Statistics, 21(1), 27–58. https://doi.org/10.1214/aoms/1177729885",
      'Tukey, J. W. (1977). Exploratory Data Analysis. Addison-Wesley.',
      'Iglewicz, B., & Hoaglin, D. C. (1993). How to Detect and Handle Outliers. ASQC Quality Press.',
      'Rousseeuw, P. J., & Leroy, A. M. (1987). Robust Regression and Outlier Detection. Wiley.',
      'Rousseeuw, P. J., & Van Driessen, K. (1999). A fast algorithm for the minimum covariance determinant estimator. Technometrics, 41(3), 212–223. https://doi.org/10.1080/00401706.1999.10485670',
      'Breunig, M. M., Kriegel, H.-P., Ng, R. T., & Sander, J. (2000). LOF: identifying density-based local outliers. Proceedings of the 2000 ACM SIGMOD International Conference on Management of Data, 93–104. https://doi.org/10.1145/342009.335388',
      'Liu, F. T., Ting, K. M., & Zhou, Z.-H. (2008). Isolation forest. Proceedings of the 8th IEEE International Conference on Data Mining, 413–422. https://doi.org/10.1109/ICDM.2008.17',
      'Cook, R. D. (1977). Detection of influential observation in linear regression. Technometrics, 19(1), 15–18. https://doi.org/10.1080/00401706.1977.10489493',
      'Hoaglin, D. C., & Welsch, R. E. (1978). The hat matrix in regression and ANOVA. The American Statistician, 32(1), 17–22. https://doi.org/10.1080/00031305.1978.10479237',
      'Chandola, V., Banerjee, A., & Kumar, V. (2009). Anomaly detection: a survey. ACM Computing Surveys, 41(3), 1–58. https://doi.org/10.1145/1541880.1541882',
      'Hampel, F. R. (1974). The influence curve and its role in robust estimation. Journal of the American Statistical Association, 69(346), 383–393. https://doi.org/10.1080/01621459.1974.10482962',
      'scikit-learn developers. Outlier and novelty detection. scikit-learn User Guide. https://scikit-learn.org/stable/modules/outlier_detection.html',
    ]),
  ] },
]

const content: PlanetContent = planet({
  id: 'outliers',
  title: 'Outlier Detection',
  subtitle: 'Univariate rules, multivariate distance, density and ensemble methods — and what to do with a flagged point',
  intro: r`An outlier is an observation that is unusual relative to a stated model of the data, and finding one is only the start: the analyst must also decide whether it is an error, a genuine extreme value or evidence of a different mechanism. This planet develops univariate screening rules (z-score, modified z-score, Tukey fences, Grubbs test), multivariate distance and the masking effect, local density and isolation-based detectors, and regression diagnostics for leverage and influence. Every rule is derived, its breakdown point discussed, and its behaviour demonstrated on small reproducible datasets whose numbers are recomputed in the interactive laboratory.`,
}, chapters)

export default content

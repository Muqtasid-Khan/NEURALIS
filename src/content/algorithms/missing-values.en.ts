import { p, h3, eq, def, note, list, table, example, code, quiz, exercises, refs, lab, chart, details, r, planet } from './helpers'
import {
  syntheticSurvey, missingPatterns, columnMissing, completeCaseRate, imputeColumn, linRegImpute, knnImpute, emGaussian, rubinCombine, rmse,
  type NumCell,
} from '../../ml/dataprep'
import type { PlanetContent } from '../types'

const f = (x: number, d = 2) => (Number.isFinite(x) ? x.toFixed(d) : '—')
const mean = (v: number[]): number => v.reduce((a, b) => a + b, 0) / v.length
const sd = (v: number[]): number => { const m = mean(v); return Math.sqrt(v.reduce((s, x) => s + (x - m) ** 2, 0) / (v.length - 1)) }

// Reproducible surveys with one incomplete column (income). All quoted numbers come from these calls.
type Mech = 'MCAR' | 'MAR' | 'MNAR'
const surveys = { MCAR: syntheticSurvey('MCAR'), MAR: syntheticSurvey('MAR'), MNAR: syntheticSurvey('MNAR') } as const
const summariseMech = (mech: Mech) => {
  const s = surveys[mech]
  const X: NumCell[][] = s.incomeMissing.map((v, i) => [v, s.age[i], s.spend[i]])
  const observed = s.income.filter((_, i) => !s.missingIdx.includes(i))
  const missingTruth = s.missingIdx.map(i => s.income[i])
  const meanI = imputeColumn(s.incomeMissing, 'mean')
  const medI = imputeColumn(s.incomeMissing, 'median')
  const reg = linRegImpute(X, 0)
  const knn = knnImpute(X, 0, 5)
  const em = emGaussian(X, 200)
  const truth = s.income
  const rmseOf = (vals: number[]) => rmse(missingTruth, s.missingIdx.map(i => vals[i]))
  return {
    s, observed, missingTruth, meanI, medI, reg, knn, em, truth,
    trueMean: mean(truth), obsMean: mean(observed), missMean: mean(missingTruth), bias: mean(observed) - mean(truth),
    obsSd: sd(observed), meanSd: sd(meanI.values), medSd: sd(medI.values), regSd: sd(reg.values), emSd: sd(em.imputed.map(row => row[0])),
    regMean: mean(reg.values), knnMean: mean(knn.values), emMean: mean(em.imputed.map(row => row[0])),
    meanRmse: rmseOf(meanI.values), medRmse: rmseOf(medI.values), regRmse: rmseOf(reg.values), knnRmse: rmseOf(knn.values), emRmse: rmseOf(em.imputed.map(row => row[0])),
  }
}
const R = { MCAR: summariseMech('MCAR'), MAR: summariseMech('MAR'), MNAR: summariseMech('MNAR') }
const mar = R.MAR
const emAgeOnly = emGaussian(mar.s.incomeMissing.map((v, i) => [v, mar.s.age[i]]), 200)
const emAgeRmse = rmse(mar.missingTruth, mar.s.missingIdx.map(i => emAgeOnly.imputed[i][0]))
const firstMissing = mar.s.missingIdx[0]

// Small illustrative matrix with several missingness patterns.
const M: NumCell[][] = [[1, 2, null, 4], [3, null, 5, 6], [null, null, 7, 8], [9, 10, 11, 12], [13, null, 15, 16], [17, 18, null, 20]]
const patterns = missingPatterns(M)
const colMiss = columnMissing(M)
const ccRateM = completeCaseRate(M)

// Tiny vector for the moment-deflation worked example.
const TINY: NumCell[] = [10, 12, null, 14, 18]
const tinyObs = TINY.filter((v): v is number => v !== null)
const tinyMean = mean(tinyObs), tinyObsSd = sd(tinyObs)
const tinyImp = imputeColumn(TINY, 'mean')
const tinyImpSd = sd(tinyImp.values)

// Multiple-imputation combination example.
const rubin = rubinCombine([10.2, 10.8, 11.1, 10.5, 10.9], [1.2, 1.4, 1.1, 1.3, 1.5])

const mechRows = (['MCAR', 'MAR', 'MNAR'] as Mech[]).map(m => [
  m,
  m === 'MCAR' ? 'Depends on nothing; a random subset of records is missing' : m === 'MAR' ? 'Depends on observed variables (age)' : 'Depends on the missing value itself (income)',
  'Yes',
  f(R[m].trueMean, 2), f(R[m].obsMean, 2), f(R[m].bias, 2), f(R[m].missMean, 2),
])
const patternRows = patterns.map(pt => [pt.pattern.replace(/\./g, 'o').replace(/M/g, '?'), String(pt.count), `${f(pt.count / M.length * 100, 1)}%`, pt.columns.length ? pt.columns.map(c => `col ${c + 1}`).join(', ') : 'none'])
const colRows = colMiss.map((c, j) => [`column ${j + 1}`, String(c.count), f(c.rate * 100, 1) + '%'])

const missChart = chart({
  title: 'Missing rate per column in the six-row illustrative table',
  xLabel: 'column', yLabel: 'missing rate (%)', xCats: colRows.map(row => row[0]),
  caption: `Missing rates of the four columns: ${colRows.map(row => `${row[0]} ${row[2]}`).join(', ')}. Only ${f(ccRateM * 100, 1)}% of rows (${Math.round(ccRateM * M.length)} of ${M.length}) are complete, even though no single column is mostly missing.`,
  series: [{ name: 'missing rate (%)', kind: 'bar' as const, pts: colMiss.map((c, i) => [i, +(c.rate * 100).toFixed(1)] as [number, number]) }],
})
const biasChart = chart({
  title: 'Bias of the complete-case mean by missingness mechanism',
  xLabel: 'mechanism', yLabel: 'complete-case mean minus true mean', xCats: ['MCAR', 'MAR', 'MNAR'],
  caption: `True mean income ${f(R.MAR.trueMean, 2)} in all three surveys. Complete-case bias: MCAR ${f(R.MCAR.bias, 2)}, MAR ${f(R.MAR.bias, 2)}, MNAR ${f(R.MNAR.bias, 2)}. Only MCAR leaves the complete-case mean approximately unbiased.`,
  series: [{ name: 'bias', kind: 'bar' as const, pts: (['MCAR', 'MAR', 'MNAR'] as Mech[]).map((m, i) => [i, +R[m].bias.toFixed(2)] as [number, number]) }],
})
const sdRows = (['MCAR', 'MAR', 'MNAR'] as Mech[]).map(m => [m, f(R[m].obsSd, 3), f(R[m].meanSd, 3), f(R[m].medSd, 3), f(R[m].regSd, 3), f(R[m].emSd, 3)])
const sdChart = chart({
  title: 'Standard deviation after imputation of the MAR survey',
  xLabel: 'method', yLabel: 'standard deviation of income', xCats: ['observed', 'mean', 'median', 'regression', 'EM'],
  caption: `Observed complete-case sd ${f(mar.obsSd, 3)}. Mean imputation gives ${f(mar.meanSd, 3)} and median imputation ${f(mar.medSd, 3)}: both shrink the spread because every imputed value sits at a single point. Regression and EM give ${f(mar.regSd, 3)}, close to the observed spread because their imputed values vary from row to row.`,
  series: [{ name: 'sd', kind: 'bar' as const, pts: [mar.obsSd, mar.meanSd, mar.medSd, mar.regSd, mar.emSd].map((v, i) => [i, +v.toFixed(3)] as [number, number]) }],
})
const emChart = chart({
  title: 'EM log-likelihood by iteration on the MAR survey (income, age, spend)',
  xLabel: 'iteration', yLabel: 'observed-data log-likelihood',
  caption: `The log-likelihood rises from ${f(mar.em.loglik[0], 2)} at the initial parameter values to ${f(mar.em.loglik[mar.em.loglik.length - 1], 2)} after ${mar.em.loglik.length} iterations. Each EM iteration is guaranteed not to decrease the observed-data log-likelihood, and the run stops when the increase falls below the tolerance.`,
  series: [{ name: 'log-likelihood', kind: 'line' as const, pts: mar.em.loglik.map((v, i) => [i, v] as [number, number]) }],
})
const methodRows = (mech: Mech) => {
  const r = R[mech]
  return [
    ['Complete case', f(r.obsMean, 2), f(r.bias, 2), '—', 'Drops every row with a missing value'],
    ['Mean imputation', f(mean(r.meanI.values), 2), f(mean(r.meanI.values) - r.trueMean, 2), f(r.meanRmse, 2), 'One constant replaces every missing value'],
    ['Median imputation', f(mean(r.medI.values), 2), f(mean(r.medI.values) - r.trueMean, 2), f(r.medRmse, 2), 'Robust constant but still one value'],
    ['Regression on age, spend', f(r.regMean, 2), f(r.regMean - r.trueMean, 2), f(r.regRmse, 2), 'Conditional mean given the other columns'],
    ['kNN (k = 5)', f(r.knnMean, 2), f(r.knnMean - r.trueMean, 2), f(r.knnRmse, 2), 'Average of five nearest complete rows'],
    ['EM, Gaussian (3 columns)', f(r.emMean, 2), f(r.emMean - r.trueMean, 2), f(r.emRmse, 2), 'Maximum-likelihood fit, conditional expectation'],
  ]
}
const rmseChart = chart({
  title: 'Imputation error on the MAR survey by method',
  xLabel: 'method', yLabel: 'RMSE against the true missing incomes', xCats: ['mean', 'median', 'regression', 'kNN', 'EM'],
  caption: `RMSE over the 50 held-out true incomes: mean ${f(mar.meanRmse, 2)}, median ${f(mar.medRmse, 2)}, regression ${f(mar.regRmse, 2)}, kNN ${f(mar.knnRmse, 2)}, EM ${f(mar.emRmse, 2)}. Single-value imputation is far worse than conditional imputation because it ignores age and spending, which predict income.`,
  series: [{ name: 'RMSE', kind: 'bar' as const, pts: [mar.meanRmse, mar.medRmse, mar.regRmse, mar.knnRmse, mar.emRmse].map((v, i) => [i, +v.toFixed(2)] as [number, number]) }],
})

const chapters = [
  { id: 'foundations', title: 'Why Missing Data Matters', kind: 'fundamentals' as const, blocks: [
    p(r`Missing data is not zero. A blank income cell does not mean the person earns nothing, and a missing temperature reading does not mean the temperature was zero degrees. Treating a missing value as a number changes the mean, the spread and every model fitted to the column. The first task of any analysis with incomplete data is therefore to record which entries are missing, to understand why they are missing, and to choose a strategy whose assumptions match the mechanism.`),
    def('Missing value', r`An entry whose true value exists but was not recorded, or is unusable as recorded. Missing values are distinguished from structural zeros, which are genuine recorded values, and from sentinel codes such as -1 or 999 that stand in for a missing entry but are stored as numbers.`),
    p(r`It helps to write the missingness down as a matrix. For a data matrix $X$ with $n$ rows and $p$ columns, let $R_{ij}=1$ if entry $X_{ij}$ is observed and $R_{ij}=0$ if it is missing. The observed data are the entries where $R_{ij}=1$; the missing data are the entries where $R_{ij}=0$. Every method in this planet is a rule for estimating the missing entries or for analysing the observed ones without bias. Which rule is valid depends on the relationship between $R$ and $X$.`),
    eq('Missingness indicator and missing rate', r`R_{ij} = \mathbf{1}\{X_{ij} \text{ observed}\},\qquad m_j = \frac{1}{n}\sum_{i=1}^{n}(1 - R_{ij}),\qquad R_i = \text{the row vector }(R_{i1},\dots,R_{ip})`),
    p(r`Three mechanisms are distinguished by what the probability of missingness depends on. Data are missing completely at random, MCAR, when missingness is independent of both the observed and the missing values. Data are missing at random, MAR, when missingness may depend on observed variables but not on the missing values themselves once those observed variables are taken into account. Data are missing not at random, MNAR, when missingness depends on the unobserved value itself, as when high earners decline to report income. The names are traditional and slightly misleading: missing at random does not mean the missingness is unrelated to everything, only that it is explainable by what we did observe.`),
    eq('Missingness mechanisms', r`\text{MCAR: } P(R_i \mid X_{\text{obs}}, X_{\text{mis}}) = P(R_i),\qquad \text{MAR: } P(R_i \mid X_{\text{obs}}, X_{\text{mis}}) = P(R_i \mid X_{\text{obs}})`),
    eq('Missing not at random', r`\text{MNAR: } P(R_i \mid X_{\text{obs}}, X_{\text{mis}}) \text{ depends on } X_{\text{mis}}`),
    table('The three missingness mechanisms', ['Mechanism', 'What missingness depends on', 'Complete-case unbiased?', 'True mean', 'Complete-case mean', 'Bias', 'Mean of missing'], mechRows),
    p(r`The table is computed from three reproducible surveys of 200 respondents each, identical in their true incomes and differing only in which 50 incomes are deleted. In the MCAR survey the deletions are random, and the complete-case mean ${f(R.MCAR.obsMean, 2)} is close to the true mean ${f(R.MCAR.trueMean, 2)}. In the MAR survey older respondents are more likely to have missing income; because income rises with age, the observed incomes are systematically lower than the missing ones (${f(R.MAR.missMean, 2)} against ${f(R.MAR.obsMean, 2)}) and the complete-case mean falls to ${f(R.MAR.obsMean, 2)}, a bias of ${f(R.MAR.bias, 2)}. In the MNAR survey high earners are the ones who do not report, so the observed mean falls further to ${f(R.MNAR.obsMean, 2)}.`),
    eq('Bias of the complete-case mean', r`\mathbb{E}[\bar x_{\text{cc}}] - \mu = (1 - p)\big(\mu_{\text{obs}} - \mu_{\text{mis}}\big),\qquad p = \frac{n_{\text{obs}}}{n}`),
    p(r`The bias formula is exact when the observed and missing groups have fixed means. The complete-case mean is the mean of the observed group only, while the full mean is the weighted average $\mu = p\,\mu_{\text{obs}} + (1-p)\,\mu_{\text{mis}}$. Subtracting gives $\mu_{\text{obs}} - \mu = (1-p)(\mu_{\text{obs}} - \mu_{\text{mis}})$. For the MAR survey, $p = 150/200 = 0.75$, $\mu_{\text{obs}} = 46.24$ and $\mu_{\text{mis}} = 58.28$, so the bias is $0.25 \times (46.24 - 58.28) = -3.01$, exactly the gap between the complete-case and true means. The formula also shows the only case in which complete-case analysis is unbiased: the observed and missing groups must have the same mean, which is what MCAR makes plausible.`),
    example('Complete-case bias on the MAR survey',
      'The MAR survey has 200 respondents, of whom 150 report income and 50 do not. The observed incomes average 46.24 and the missing incomes average 58.28. Compute the true mean, the complete-case mean and the bias, and check the bias formula.',
      [`n = 200, n_obs = 150, n_mis = 50`, `mean of observed = ${f(mar.obsMean, 2)}, mean of missing = ${f(mar.missMean, 2)}`, `true mean of all 200 = ${f(mar.trueMean, 4)}`],
      r`\mu = p\,\mu_{\text{obs}} + (1-p)\,\mu_{\text{mis}},\qquad \mathbb{E}[\bar x_{\text{cc}}] - \mu = (1-p)(\mu_{\text{obs}} - \mu_{\text{mis}})`,
      [r`Observed fraction $p = 150/200 = 0.75$.`, r`True mean: $0.75 \times ${f(mar.obsMean, 2)} + 0.25 \times ${f(mar.missMean, 2)} = ${f(mar.trueMean, 2)}$.`, r`Complete-case mean: $${f(mar.obsMean, 2)}$; bias $${f(mar.obsMean, 2)} - ${f(mar.trueMean, 2)} = ${f(mar.bias, 2)}$.`, r`Formula check: $0.25 \times (${f(mar.obsMean, 2)} - ${f(mar.missMean, 2)}) = ${f(0.25 * (mar.obsMean - mar.missMean), 2)}$.`],
      r`True mean ${f(mar.trueMean, 2)}; complete-case mean ${f(mar.obsMean, 2)}; bias ${f(mar.bias, 2)} income units.`,
      r`Dropping incomplete rows loses the high-income respondents who were less likely to report, so the remaining sample understates average income by about ${f(Math.abs(mar.bias), 1)} units. The mechanism, not the amount of missingness, determines whether this happens.`),
    note('info', 'Synthetic surveys', r`The three surveys are synthetic and generated by the shared numeric core from a fixed seed. Every respondent has a true age, income and spending value drawn from a simple model in which income rises with age and spending rises with income. Missingness is then imposed according to the mechanism named in the table. Because the true incomes are known, the guide and the lab can measure both the bias of each strategy and the actual error of each imputed value.`),
  ] },
  { id: 'concepts', title: 'Describing Missingness and Simple Remedies', kind: 'concepts' as const, blocks: [
    p(r`Before choosing a strategy it pays to describe the missingness. How much is there in each column, which columns are missing together, and how many rows are complete? These three summaries take seconds to compute and often reveal structure: a block of rows missing the same columns usually points to a form that was skipped or a sensor that failed together, while missingness concentrated in one column suggests a question respondents avoided.`),
    def('Missingness pattern', r`The set of columns that are missing in a given row, usually written as a string with one symbol per column. Rows sharing the same pattern are grouped, and the counts of each pattern describe how the missingness is structured across columns.`),
    p(r`A six-row table with four columns illustrates the vocabulary. Its patterns are shown in the table below, with o marking an observed entry and ? a missing one. Two rows are missing only column 3, two are missing only column 2, one row is complete and one row is missing both columns 1 and 2. The column missing rates are 1/6, 3/6, 2/6 and 0, yet only one row of six is complete: a complete-case analysis would keep just 16.7% of the data even though the worst column is missing half its values.`),
    table('Missingness patterns of the six-row illustrative table', ['Pattern (o observed, ? missing)', 'Rows', 'Share', 'Columns missing'], patternRows),
    table('Missing rate per column of the six-row table', ['Column', 'Missing entries', 'Missing rate'], colRows),
    missChart,
    eq('Complete-case rate and expected complete rows', r`r_{\text{cc}} = \frac{1}{n}\sum_{i=1}^{n}\prod_{j=1}^{p} R_{ij},\qquad \mathbb{E}[n_{\text{cc}}] = n \prod_{j=1}^{p}(1 - m_j)\;\text{ when columns are missing independently}`),
    p(r`The complete-case rate is the fraction of rows whose indicator row is all ones. Under independent missingness with column rates $m_j$, the probability that a row is complete is the product of the observed probabilities $(1-m_j)$, so the expected number of complete rows falls exponentially with the number of columns. With ten columns each missing 5% of values, the expected complete-case rate is $0.95^{10} = ${f(0.95 ** 10 * 100, 1)}$%; with twenty columns each missing 10%, it is $0.9^{20} = ${f(0.9 ** 20 * 100, 1)}$%. Listwise deletion can therefore discard most of a dataset even when every individual column looks nearly complete.`),
    table('Deletion strategies and when they are defensible', ['Strategy', 'What it does', 'Valid when', 'Main cost'], [
      ['Listwise deletion (complete case)', 'Drops every row with any missing value', 'Missingness is MCAR, or MAR with the missingness modelled separately', 'Loses rows, reduces power, biased under MAR and MNAR'],
      ['Pairwise deletion (available case)', 'Uses all rows where the two variables of interest are observed', 'MCAR for descriptive correlations', 'Different subsets per statistic, covariance matrix may not be positive definite'],
      ['Column deletion', 'Drops a variable with very high missingness', 'The variable is not needed or is largely uninformative', 'Discards information; may introduce bias if missingness is related to the target'],
      ['Model-based imputation', 'Fills missing entries using other variables or a model', 'MAR given the variables used in the model', 'Assumes the imputation model is correct; single imputation understates uncertainty'],
      ['Multiple imputation', 'Creates several completed datasets and combines the results', 'MAR given the imputation model', 'More computation and care in specifying and combining the models'],
    ]),
    biasChart,
    p(r`The bias chart shows why deletion cannot be chosen by amount alone. All three surveys have exactly the same amount of missingness, 25% of one column, yet the complete-case mean is approximately unbiased under MCAR, understates income by ${f(Math.abs(R.MAR.bias), 2)} under MAR and by ${f(Math.abs(R.MNAR.bias), 2)} under MNAR. In practice the mechanism cannot be proved from the observed data alone, because it involves the values that are missing. It can be made plausible by reasoning about the data-generating process and by checking whether missingness is associated with observed variables.`),
    example('Describing a table with missing entries',
      'For the six-row table, list the missingness patterns with their counts, compute the missing rate of each column and the complete-case rate, and explain why complete-case analysis would be wasteful here.',
      [`patterns: ${patterns.map(pt => `${pt.pattern} × ${pt.count}`).join(', ')}`, 'rows = 6, columns = 4'],
      r`m_j = \frac{\#\{i : R_{ij} = 0\}}{n},\qquad r_{\text{cc}} = \frac{\#\{i : R_i = (1,1,1,1)\}}{n}`,
      [r`Patterns: ${patterns.map(pt => `${pt.pattern} occurs ${pt.count} time(s)`).join('; ')}.`, r`Column missing rates: ${colRows.map(row => `${row[0]} ${row[2]}`).join(', ')}.`, r`Complete rows: ${Math.round(ccRateM * M.length)} of ${M.length}, so $r_{\text{cc}} = ${f(ccRateM, 3)}$.`, r`Complete-case analysis would discard ${M.length - Math.round(ccRateM * M.length)} of ${M.length} rows, or ${f((1 - ccRateM) * 100, 1)}% of the data, although no single column is missing more than half its entries.`],
      r`Four patterns; column rates ${colRows.map(row => row[2]).join(', ')}; complete-case rate ${f(ccRateM * 100, 1)}%.`,
      r`The missingness is spread across columns, so the chance that a row is complete multiplies. This is the situation in which listwise deletion silently shrinks a dataset far more than the per-column rates suggest.`),
    p(r`Simple remedies replace each missing entry with one value: the column mean, the median, the mode for categorical variables, or a fixed constant such as zero or a code meaning unknown. They are fast and need no model, and for a small number of missing values in a column that is not central to the analysis they can be adequate. Their statistical effect, however, is systematic: they shrink the variance and distort correlations, which the next chapter quantifies.`),
    table('Common single-imputation methods', ['Method', 'Fill value', 'Preserves the mean?', 'Preserves the spread?', 'Uses other columns?'], [
      ['Mean', 'Average of observed values', 'Yes', 'No, shrinks the variance', 'No'],
      ['Median', 'Middle observed value', 'Approximately for symmetric data', 'No, shrinks the variance', 'No'],
      ['Mode', 'Most frequent observed value', 'Not generally', 'No', 'No'],
      ['Constant', 'Fixed value such as 0 or unknown', 'Only if the constant equals the observed mean', 'No', 'No'],
      ['Regression', 'Predicted value from other columns', 'Approximately under MAR', 'Partly, but understates residual variance', 'Yes'],
      ['kNN', 'Average of nearest complete rows', 'Approximately under MAR', 'Partly', 'Yes'],
      ['EM / MICE', 'Conditional expectation under a model', 'Approximately under MAR', 'Yes when uncertainty is propagated', 'Yes'],
    ]),
  ] },
  { id: 'math', title: 'Simple Imputation and Its Effect on Moments', kind: 'math' as const, blocks: [
    p(r`Replacing every missing entry of a column by the observed mean leaves the mean exactly unchanged and shrinks the variance by a predictable factor. The calculation is short and worth doing once, because it explains why mean imputation makes a column look more precise than it is. Let the column have $n$ entries, of which $n_{\text{obs}}$ are observed and $n_{\text{mis}}$ are missing. Write $\bar x_{\text{obs}}$ for the mean of the observed entries and $s^2_{\text{obs}}$ for their sample variance. Mean imputation sets every missing entry equal to $\bar x_{\text{obs}}$.`),
    eq('Mean imputation preserves the mean', r`\bar x_{\text{imp}} = \frac{1}{n}\Big(\sum_{i \in \text{obs}} x_i + n_{\text{mis}}\,\bar x_{\text{obs}}\Big) = \frac{n_{\text{obs}}\bar x_{\text{obs}} + n_{\text{mis}}\bar x_{\text{obs}}}{n} = \bar x_{\text{obs}}`),
    eq('Mean imputation shrinks the variance', r`s^2_{\text{imp}} = \frac{1}{n-1}\sum_{i \in \text{obs}}(x_i - \bar x_{\text{obs}})^2 = \frac{n_{\text{obs}} - 1}{n - 1}\,s^2_{\text{obs}},\qquad s_{\text{imp}} = \sqrt{\frac{n_{\text{obs}} - 1}{n - 1}}\;s_{\text{obs}}`),
    p(r`The imputed entries contribute nothing to the sum of squared deviations because each equals the mean. The only remaining variation is the variation among the observed entries, and its sum of squares is $(n_{\text{obs}}-1)s^2_{\text{obs}}$. Dividing by $n-1$ rather than $n_{\text{obs}}-1$ gives the factor $(n_{\text{obs}}-1)/(n-1)$. With 25% of a column missing, $n_{\text{obs}}/n = 0.75$, and the factor is $(149)/(199) = 0.749$: the variance is reduced by about 25% and the standard deviation by about 13.5%. The column appears more tightly concentrated than the data justify, and any standard error computed from it is too small.`),
    example('Mean imputation on a five-entry column',
      'A column has five entries 10, 12, missing, 14, 18. Compute the observed mean and standard deviation, impute the missing entry with the mean, and compute the standard deviation of the imputed column. Compare with the deflation factor.',
      ['observed values: 10, 12, 14, 18 (n_obs = 4)', 'n = 5, one missing entry'],
      r`s_{\text{imp}} = \sqrt{\frac{n_{\text{obs}} - 1}{n - 1}}\;s_{\text{obs}} = \sqrt{\frac{3}{4}}\;s_{\text{obs}}`,
      [r`Observed mean: $(10 + 12 + 14 + 18)/4 = ${f(tinyMean, 2)}$.`, r`Observed sample sd: $s_{\text{obs}} = ${f(tinyObsSd, 4)}$.`, r`Imputed column: ${tinyImp.values.join(', ')}; its mean is still ${f(tinyMean, 2)} and its sd is $${f(tinyImpSd, 4)}$.`, r`Check: $\sqrt{3/4} \times ${f(tinyObsSd, 4)} = ${f(Math.sqrt(0.75) * tinyObsSd, 4)}$.`],
      r`Imputed value ${f(tinyImp.fill, 1)}; mean stays ${f(tinyMean, 2)}; sd falls from ${f(tinyObsSd, 4)} to ${f(tinyImpSd, 4)}.`,
      r`The mean is preserved by construction, but the sd falls by a quarter of its square, from ${f(tinyObsSd, 2)} to ${f(tinyImpSd, 2)}. A single imputed value carries no information about how uncertain it is.`),
    table('Standard deviation before and after imputation, by mechanism', ['Mechanism', 'Observed sd', 'Mean imputation', 'Median imputation', 'Regression', 'EM'], sdRows),
    sdChart,
    p(r`The table extends the calculation to the three surveys. In each one the observed standard deviation is computed from the 150 complete cases only; mean and median imputation then pull the spread down, by about 13% to 15% in every survey, close to the factor predicted for a quarter of the column missing. Regression and EM imputation keep the spread close to the observed one because their imputed values vary from row to row, following the age and spending of each respondent. Whether that variation is real or an artefact of the model is a separate question, which is why single model-based imputation is still known to understate uncertainty.`),
    p(r`A useful compromise for a single incomplete predictor is the indicator method: impute the missing entries with a constant, for example the observed mean, and add a binary column that is one when the original value was missing. The model can then estimate a separate intercept shift for the imputed group, so the imputed rows are not forced to lie on the same regression surface as the observed ones.`),
    eq('Indicator method', r`y_i = \beta_0 + \beta_1 x^{\text{imp}}_i + \beta_2\,\mathbf{1}\{x_i \text{ missing}\} + \varepsilon_i`),
    p(r`The indicator method is simple and transparent, but it is not a general solution. It works best when missingness is related to the outcome rather than to the predictor, and the coefficient on the indicator is only interpretable when the imputed value is meaningful. For multiple incomplete columns the indicators multiply and the model becomes hard to interpret, which is the point at which multiple imputation becomes preferable.`),
    h3('Median imputation and categorical variables'),
    p(r`Median imputation replaces missing entries with the middle observed value. It is more resistant to skew and outliers than the mean, so the imputed value is often a more typical observation, but the variance still shrinks: every imputed entry sits at the median, which is a single point. For categorical variables there is no mean or median, and the mode (the most frequent category) or a separate category labelled missing is used. Adding a missing category is often the better choice for a categorical predictor, because it preserves the information that the value was not recorded and lets the model estimate its own effect.`),
    note('warn', 'Mean imputation before scaling or regression', r`Mean imputation changes the variance of a column, so any later step that standardises by the standard deviation, tests a correlation or computes a standard error will use a distorted value. If imputation must be simple, compute summary statistics and fit transformations on the observed data or use multiple imputation; do not treat a mean-imputed column as if it were fully observed.`),
  ] },
  { id: 'advanced', title: 'Model-Based Imputation: Regression, kNN, EM and Multiple Imputation', kind: 'advanced' as const, blocks: [
    p(r`Model-based methods fill a missing entry with a prediction from the other variables. Regression imputation fits a linear model to the rows where the target is observed and predicts the missing entries from their observed predictors. k-nearest-neighbour imputation predicts each missing entry from the average of the most similar complete rows. Expectation-maximisation fits a joint distribution to all columns at once and replaces missing entries with their conditional expectation. Multiple imputation repeats the filling several times with different draws and combines the results so that the uncertainty of the missing values is reflected in the final estimate.`),
    eq('Regression imputation', r`\hat x_{ij} = \hat\beta_0 + \sum_{k \neq j} \hat\beta_k\, x_{ik},\qquad \hat\beta = \arg\min_{\beta} \sum_{i \in \text{obs}_j}\Big(x_{ij} - \beta_0 - \sum_{k \neq j}\beta_k x_{ik}\Big)^2`),
    p(r`Regression imputation uses the conditional mean of the target given the predictors, so under MAR it targets the right quantity and keeps the relationships between columns. Its weakness is that every imputed value lies exactly on the fitted regression surface: the imputed entries carry no residual variation, so the correlation between the imputed column and the predictors is overstated and the residual variance of any later model is understated. Adding a random draw from the residual distribution corrects the spread but is still a single completed dataset.`),
    eq('k-nearest-neighbour imputation', r`\hat x_{ij} = \frac{1}{k}\sum_{l \in \mathcal{N}_k(i)} x_{lj},\qquad \mathcal{N}_k(i) = \text{the } k \text{ rows with observed } x_{\cdot j} \text{ closest to row } i \text{ on the standardised predictors}`),
    p(r`kNN imputation is non-parametric: it assumes that similar rows have similar values rather than that the relationship is linear. Predictors are standardised first, otherwise a column measured in large units would dominate the distance. Small $k$ follows local structure closely but is noisy; large $k$ smooths more but blurs local relationships. The method needs a distance to be meaningful, which fails when most predictors are categorical or when there are many irrelevant columns.`),
    h3('Expectation-maximisation for a multivariate normal'),
    p(r`EM treats the incomplete data as a likelihood problem. Under a multivariate normal model with mean $\mu$ and covariance $\Sigma$, the E-step computes, for each row, the conditional expectation of the missing entries given the observed ones and the current parameters, together with the conditional covariance that captures how uncertain those entries are. The M-step then updates $\mu$ and $\Sigma$ from those expected sufficient statistics as if the completed data were observed. Iterating the two steps increases the observed-data log-likelihood at every step and converges to a local maximum.`),
    eq('EM: E-step for one row', r`\mathbb{E}[x_{i,M} \mid x_{i,O}, \theta] = \mu_M + \Sigma_{MO}\,\Sigma_{OO}^{-1}\,(x_{i,O} - \mu_O),\qquad \mathrm{Cov}[x_{i,M} \mid x_{i,O}, \theta] = \Sigma_{MM} - \Sigma_{MO}\,\Sigma_{OO}^{-1}\,\Sigma_{OM}`),
    eq('EM: M-step', r`\mu^{\text{new}} = \frac{1}{n}\sum_{i=1}^{n}\hat x_i,\qquad \Sigma^{\text{new}} = \frac{1}{n}\sum_{i=1}^{n}\Big(\hat x_i \hat x_i^{\top} + C_i\Big)`),
    p(r`In the formulas, $O$ and $M$ index the observed and missing columns of row $i$, $\hat x_i$ is the row with its missing entries replaced by their conditional expectations, and $C_i$ is the conditional covariance placed in the missing block and zero elsewhere. The covariance term is what separates EM from plain regression imputation: it adds back the uncertainty of each imputed value to the parameter estimates. On the MAR survey with income, age and spending as the three columns, EM starts from column means and a pairwise covariance, raises the log-likelihood from ${f(mar.em.loglik[0], 2)} to ${f(mar.em.loglik[mar.em.loglik.length - 1], 2)} in ${mar.em.loglik.length} iterations, and ends with an income mean of ${f(mar.em.mu[0], 2)}.`),
    emChart,
    p(r`The completed values from EM are the conditional expectations at convergence. On the MAR survey they give an income mean of ${f(mar.emMean, 2)} against the true ${f(mar.trueMean, 2)} and an RMSE of ${f(mar.emRmse, 2)} against the true missing incomes, essentially the same as regression imputation on the same predictors (${f(mar.regRmse, 2)}). That agreement is not a coincidence: for a multivariate normal model the conditional expectation of the missing entry given the others is a linear function of the observed entries, so EM with all predictors is regression imputation with maximum-likelihood coefficients. Using only age as a predictor for EM raises the RMSE to ${f(emAgeRmse, 2)}, because spending also predicts income and was left out of the model.`),
    table('Imputation results on the MAR survey (50 missing incomes)', ['Method', 'Mean estimate', 'Bias vs true mean', 'RMSE on missing values', 'How it fills'], methodRows('MAR')),
    rmseChart,
    table('Imputation results on the MNAR survey (50 missing incomes)', ['Method', 'Mean estimate', 'Bias vs true mean', 'RMSE on missing values', 'How it fills'], methodRows('MNAR')),
    p(r`The MNAR table shows the limit of every method that assumes MAR. Because the highest incomes are the ones deleted, even regression and EM on age and spending recover a mean of ${f(R.MNAR.regMean, 2)}, still ${f(Math.abs(R.MNAR.regMean - R.MNAR.trueMean), 2)} below the truth, and their RMSE on the missing values rises to ${f(R.MNAR.regRmse, 2)}. They do better than complete cases (${f(R.MNAR.obsMean, 2)}) because age and spending carry information about income, but no method that ignores the mechanism can undo selection on the unobserved value itself. MNAR needs a sensitivity analysis or a model of the missingness process, not a better imputation algorithm.`),
    example('Regression imputation for one respondent',
      'The MAR survey regression of income on age and spending has coefficients −5.809, 0.2514 and 5.6994. Predict the income of a respondent aged 50 who spends 9.5, and interpret the coefficients.',
      [`intercept = ${f(mar.reg.beta[0], 4)}`, `age coefficient = ${f(mar.reg.beta[1], 4)}`, `spending coefficient = ${f(mar.reg.beta[2], 4)}`, 'respondent: age 50, spending 9.5'],
      r`\hat x = \hat\beta_0 + \hat\beta_1\,\text{age} + \hat\beta_2\,\text{spend} = ${f(mar.reg.beta[0], 4)} + ${f(mar.reg.beta[1], 4)} \times 50 + ${f(mar.reg.beta[2], 4)} \times 9.5`,
      [r`Age term: $${f(mar.reg.beta[1], 4)} \times 50 = ${f(mar.reg.beta[1] * 50, 3)}$.`, r`Spending term: $${f(mar.reg.beta[2], 4)} \times 9.5 = ${f(mar.reg.beta[2] * 9.5, 3)}$.`, r`Sum: $${f(mar.reg.beta[0], 4)} + ${f(mar.reg.beta[1] * 50, 3)} + ${f(mar.reg.beta[2] * 9.5, 3)} = ${f(mar.reg.beta[0] + mar.reg.beta[1] * 50 + mar.reg.beta[2] * 9.5, 3)}$.`, r`Each extra year of age is associated with about ${f(mar.reg.beta[1], 2)} more income units and each extra unit of spending with about ${f(mar.reg.beta[2], 2)}, holding the other variable fixed.`],
      r`Predicted income ${f(mar.reg.beta[0] + mar.reg.beta[1] * 50 + mar.reg.beta[2] * 9.5, 2)} income units.`,
      r`The prediction is a conditional mean for a respondent with these observed values. It is far more plausible than the overall observed mean ${f(mar.obsMean, 1)} because age and spending carry real information about income, but it is still a single point with no indication of its uncertainty.`),
    example('Comparing methods on the first missing respondent',
      'The first respondent with a missing income in the MAR survey is aged 52.5 and spends 9.2; their true income is 55.2. Compare the values imputed by the mean, regression, kNN and EM.',
      [`age = ${mar.s.age[firstMissing]}`, `spending = ${mar.s.spend[firstMissing]}`, `true income = ${mar.s.income[firstMissing]}`, `observed mean = ${f(mar.obsMean, 2)}`],
      r`\hat x_{\text{reg}} = ${f(mar.reg.beta[0], 3)} + ${f(mar.reg.beta[1], 4)} \times ${mar.s.age[firstMissing]} + ${f(mar.reg.beta[2], 4)} \times ${mar.s.spend[firstMissing]} = ${f(mar.reg.values[firstMissing], 2)}`,
      [r`Mean imputation: $${f(mar.meanI.fill, 2)}$.`, r`Regression: $${f(mar.reg.values[firstMissing], 2)}$.`, r`kNN with $k = 5$: $${f(mar.knn.values[firstMissing], 2)}$.`, r`EM: $${f(mar.em.imputed[firstMissing][0], 2)}$.`, r`True value: $${f(mar.s.income[firstMissing], 2)}$.`],
      r`Mean ${f(mar.meanI.fill, 1)}, regression ${f(mar.reg.values[firstMissing], 1)}, kNN ${f(mar.knn.values[firstMissing], 1)}, EM ${f(mar.em.imputed[firstMissing][0], 1)}; true value ${f(mar.s.income[firstMissing], 1)}.`,
      r`This respondent is older than average and the observed sample under-represents older respondents, so the observed mean is too low. The conditional methods move the prediction up toward the true value; none of them is exact, which is why a single imputed value should not be treated as known.`),
    h3('Multiple imputation and Rubin rules'),
    p(r`Single imputation pretends the imputed value is known. Multiple imputation acknowledges the uncertainty by creating $m$ completed datasets, each with different plausible values for the missing entries, analysing each dataset separately and combining the $m$ estimates. The variation between the estimates across the $m$ datasets measures how much the missing data affect the answer. Rubin rules combine the estimates and their variances into one estimate, a standard error and the fraction of missing information.`),
    eq("Rubin's rules", r`\bar Q = \frac{1}{m}\sum_{l=1}^{m} Q_l,\qquad \bar U = \frac{1}{m}\sum_{l=1}^{m} U_l,\qquad B = \frac{1}{m-1}\sum_{l=1}^{m}(Q_l - \bar Q)^2,\qquad T = \bar U + \Big(1 + \frac{1}{m}\Big) B`),
    eq('Relative increase in variance and fraction of missing information', r`\mathrm{RIV} = \frac{(1 + 1/m)B}{\bar U},\qquad \lambda = \frac{(1 + 1/m)B}{T},\qquad \mathrm{SE} = \sqrt{T}`),
    p(r`$\bar Q$ is the average of the $m$ point estimates and $\bar U$ is the average of their within-dataset variances. $B$ is the between-dataset variance, and the factor $1 + 1/m$ adjusts for the fact that the $m$ estimates are themselves an average. $T$ is the total variance, the sum of the within and adjusted between components, and its square root is the standard error. When the imputations agree, $B$ is small, $T$ is close to $\bar U$ and the missing information is small; when imputations disagree, $B$ grows and the standard error widens to reflect the uncertainty.`),
    example("Combining five imputations with Rubin's rules",
      'Five imputations of a regression coefficient give estimates 10.2, 10.8, 11.1, 10.5 and 10.9 with variances 1.2, 1.4, 1.1, 1.3 and 1.5. Combine them with Rubin rules and interpret the fraction of missing information.',
      ['m = 5 estimates', 'estimates: 10.2, 10.8, 11.1, 10.5, 10.9', 'variances: 1.2, 1.4, 1.1, 1.3, 1.5'],
      r`\bar Q = ${f(rubin.qbar, 2)},\quad \bar U = ${f(rubin.ubar, 2)},\quad B = ${f(rubin.b, 4)},\quad T = ${f(rubin.t, 4)},\quad \mathrm{SE} = ${f(rubin.se, 4)}`,
      [r`$\bar Q = (10.2 + 10.8 + 11.1 + 10.5 + 10.9)/5 = ${f(rubin.qbar, 2)}$.`, r`$\bar U = (1.2 + 1.4 + 1.1 + 1.3 + 1.5)/5 = ${f(rubin.ubar, 2)}$.`, r`$B = \sum(Q_l - \bar Q)^2/(m-1) = ${f(rubin.b, 4)}$.`, r`$T = ${f(rubin.ubar, 2)} + (1 + 1/5) \times ${f(rubin.b, 4)} = ${f(rubin.t, 4)}$ and $\mathrm{SE} = \sqrt{${f(rubin.t, 4)}} = ${f(rubin.se, 4)}$.`, r`$\mathrm{RIV} = (1.2 \times ${f(rubin.b, 4)})/${f(rubin.ubar, 2)} = ${f(rubin.riv, 4)}$ and $\lambda = 0.15/${f(rubin.t, 4)} = ${f(rubin.lambda, 4)}$.`],
      r`Estimate ${f(rubin.qbar, 2)}, standard error ${f(rubin.se, 3)}, fraction of missing information ${f(rubin.lambda * 100, 1)}%.`,
      r`The between-imputation variance adds about ${f(rubin.lambda * 100, 1)}% to the total variance, so the standard error is about ${f((rubin.se / Math.sqrt(rubin.ubar) - 1) * 100, 1)}% larger than a single completed dataset would suggest. That extra width is the price of not knowing the missing values.`),
    code('python', `import numpy as np
from sklearn.experimental import enable_iterative_imputer  # noqa: F401
from sklearn.impute import SimpleImputer, IterativeImputer

X = np.array([[49.6, 37.3, 7.97],
              [np.nan, 52.5, 9.2],
              [44.0, 34.0, 7.3]])

# simple strategies: mean, median, most frequent, constant
simple = SimpleImputer(strategy="median").fit_transform(X)

# chained equations: each column regressed on the others in turn
iterative = IterativeImputer(max_iter=20, random_state=0).fit_transform(X)

# In a real pipeline fit the imputer on the training split only, then transform test rows.
print(simple.round(2), iterative.round(2), sep="\\n")
`, 'Imputation with scikit-learn. IterativeImputer implements a regression-switching scheme similar in spirit to MICE; the experimental flag is required to import it.'),
    note('proof', 'Why the EM log-likelihood never decreases', r`Let $Q(\theta \mid \theta^{(t)}) = \mathbb{E}[\log p(X_{\text{obs}}, X_{\text{mis}} \mid \theta) \mid X_{\text{obs}}, \theta^{(t)}]$ be the expected complete-data log-likelihood. The E-step computes this expectation using the conditional distribution of the missing data at $\theta^{(t)}$, and the M-step maximises it over $\theta$. Jensen's inequality shows that the observed-data log-likelihood $\ell(\theta) = \log p(X_{\text{obs}} \mid \theta)$ satisfies $\ell(\theta) - \ell(\theta^{(t)}) \ge Q(\theta \mid \theta^{(t)}) - Q(\theta^{(t)} \mid \theta^{(t)})$. Because the M-step makes the right-hand side non-negative, $\ell(\theta^{(t+1)}) \ge \ell(\theta^{(t)})$ at every iteration. The chart in this chapter shows the resulting monotone increase.`),
  ] },
  { id: 'applications', title: 'Choosing a Strategy and Avoiding Traps', kind: 'applications' as const, blocks: [
    p(r`The right strategy depends on the mechanism, the amount of missingness, which columns are affected and what the analysis needs to estimate. A descriptive report of one column with 1% missing values and no sign of association between missingness and other variables can use mean imputation with a note. A regression whose main predictor is missing for a quarter of the sample needs a model-based approach, multiple imputation and a sensitivity check. The decision should be written down and defended, not left to a library default.`),
    table('Choosing a strategy by mechanism and role of the variable', ['Situation', 'Reasonable strategy', 'Avoid'], [
      ['MCAR, small amount, descriptive analysis', 'Complete-case analysis with the row count reported', 'Silently dropping rows without reporting how many'],
      ['MCAR or MAR, incomplete predictor in a regression', 'Multiple imputation or the indicator method', 'Mean imputation followed by standard errors that ignore it'],
      ['MAR, many columns with mixed patterns', 'MICE with all relevant variables, then Rubin rules', 'Imputing each column independently from its own mean'],
      ['High-cardinality categorical predictor', 'A separate missing category or a missing indicator', 'Replacing with the mode and hiding the missingness'],
      ['MNAR suspected (income, sensitive questions)', 'Sensitivity analysis, selection models, better data collection', 'Claiming a MAR-based imputation is unbiased'],
      ['Target itself is missing', 'Restrict to rows with the target observed and report the exclusion', 'Imputing the target from its predictors and scoring on it'],
      ['Column mostly missing (for example over 60%)', 'Drop the column or model missingness explicitly', 'Mean-imputing the column and treating it as informative'],
    ]),
    p(r`Two simple calculations guide the choice before any model is fitted. The expected complete-case rate tells us how many rows listwise deletion would keep when missingness is spread across columns, and the missingness association check tells us whether missingness in one column is related to observed variables. If older respondents are more likely to skip the income question, missingness in income is associated with age, the data are at best MAR, and complete-case analysis is biased.`),
    eq('Expected complete-case rate under independent missingness', r`\mathbb{E}\Big[\frac{n_{\text{cc}}}{n}\Big] = \prod_{j=1}^{p}(1 - m_j)`),
    example('How many rows listwise deletion would keep',
      'A table has 10 columns, each missing 5% of entries independently. A second table has 20 columns each missing 10%, and a third has 5 columns each missing 20%. What fraction of rows is expected to be complete in each case?',
      ['table 1: p = 10, m = 0.05', 'table 2: p = 20, m = 0.10', 'table 3: p = 5, m = 0.20'],
      r`\mathbb{E}[n_{\text{cc}}/n] = (1 - m)^p`,
      [r`Table 1: $0.95^{10} = ${f(0.95 ** 10, 4)}$, so about ${f(0.95 ** 10 * 100, 1)}% of rows survive and ${f((1 - 0.95 ** 10) * 100, 1)}% are lost.`, r`Table 2: $0.9^{20} = ${f(0.9 ** 20, 4)}$, so only ${f(0.9 ** 20 * 100, 1)}% of rows survive.`, r`Table 3: $0.8^{5} = ${f(0.8 ** 5, 4)}$, so ${f(0.8 ** 5 * 100, 1)}% of rows survive.`],
      r`Expected complete-case rates: ${f(0.95 ** 10 * 100, 1)}%, ${f(0.9 ** 20 * 100, 1)}% and ${f(0.8 ** 5 * 100, 1)}%.`,
      r`Listwise deletion destroys most of the data in the second and third tables even though no single column is more than 20% missing. When missingness is spread across many columns, even modest per-column rates can make complete-case analysis untenable.`),
    h3('Traps that create leakage or false confidence'),
    list([
      'Imputing before splitting into training and test sets: the imputation values are computed from test rows and leak information into training. Fit the imputer on the training split and apply it to the test split.',
      'Using the target to impute a predictor: the imputed values encode the outcome, so training scores look excellent and test scores collapse. Impute predictors from predictors only, or inside cross-validation.',
      'Mean-imputing a predictor and then computing standard errors or p-values as if the column were observed: the variance is too small and significance is overstated.',
      'Treating sentinel codes such as -1 or 999 as real numbers: the mean and variance are distorted before any imputation runs. Convert sentinels to missing at ingestion.',
      'Dropping rows with missing values without reporting how many were dropped or comparing the dropped and kept groups.',
      'Using a single imputation and ignoring the uncertainty: multiple imputation with Rubin rules is the standard remedy when inference is the goal.',
      'Assuming MAR without argument: if missingness plausibly depends on the missing value itself, report a sensitivity analysis under plausible MNAR scenarios.',
    ], true),
    note('warn', 'Missingness can itself be informative', r`A missing value is sometimes the most useful signal in the table. A blank income field on a loan application is not a random omission; it may be the strongest predictor of default. Deleting rows or mean-imputing the column erases that signal. Adding a missing-indicator column and keeping it in the model is often better than any attempt to guess the missing value, provided the indicator is not used to leak the target.`),
    details('Practical checklist for incomplete data', [
      list([
        'Record missing values as a single explicit marker at ingestion; convert sentinels such as -1, 999, unknown and empty strings to it.',
        'Count missing values per column and per row, and tabulate the missingness patterns before doing anything else.',
        'Check whether missingness in each column is associated with observed variables; report the comparison.',
        'Decide the mechanism you are willing to assume and write down the reasoning.',
        'Split into training and test sets before fitting any imputation model.',
        'Prefer conditional imputation or multiple imputation to single-value filling for predictors that matter.',
        'Report how many rows were dropped or imputed and compare the distributions before and after.',
        'Propagate uncertainty: use multiple imputation with Rubin rules for estimates and standard errors.',
        'If MNAR is plausible, present a sensitivity analysis rather than a single answer.',
        'Keep the imputation model and its version under version control so the analysis can be reproduced.',
      ], true),
    ]),
    p(r`Limitations. This planet assumes missingness is a property of the data matrix and that the columns are the variables of interest. It does not cover missing data in time series (where interpolation and state-space models are used), in survival analysis (where censoring is a different and informative form of missingness), or in structured data such as graphs and images. The mechanisms MCAR, MAR and MNAR and the trade-offs between deletion, single imputation, model-based imputation and multiple imputation apply throughout; the estimators differ by domain.`),
  ] },
  { id: 'lab', title: 'Missing Values Laboratory', kind: 'lab' as const, blocks: [
    lab(),
    p(r`The laboratory generates the same three synthetic surveys used in this guide, with a missingness mechanism selector and a choice of strategy. The statistic grid shows the true mean, the complete-case mean, the estimate produced by the chosen strategy and the RMSE of the imputed values against the true missing incomes. The bar chart compares the true mean with the complete-case estimate and the strategy estimate; the scatterplot shows observed and imputed incomes against age; and the table lists the first rows with imputed entries marked.`),
    list([
      'Start with mechanism MCAR and strategy complete case: the complete-case mean is close to the true mean and the bias is small.',
      'Switch the mechanism to MAR while keeping complete case: the complete-case mean drops and the bias becomes clearly negative because older, higher-earning respondents are missing.',
      'Change the strategy to mean or median: the estimate barely moves, because the imputed values equal the observed summary.',
      'Choose regression, kNN or EM under MAR: the estimated mean moves back toward the true mean and the RMSE of the imputed values falls.',
      'Increase k for kNN from 1 to 15 and watch the RMSE change: small k is noisy, large k oversmooths.',
      'Switch the mechanism to MNAR: every method remains below the true mean, and the gap is largest for complete case and smallest for the conditional methods.',
    ]),
    note('info', 'What the lab computes', r`The lab calls syntheticSurvey for the selected mechanism, then imputeColumn, linRegImpute, knnImpute or emGaussian for the selected strategy, and compares the imputed values with the known true incomes. The mechanism selector changes which rows are deleted, not the underlying incomes, so the true mean and the missing values stay fixed while the bias of each strategy changes.`),
  ] },
  { id: 'practice', title: 'Practice and References', kind: 'practice' as const, blocks: [
    quiz([
      { q: 'Which mechanism makes complete-case analysis unbiased?', options: ['MCAR only', 'MAR only', 'MNAR only', 'All three mechanisms'], correct: 0, why: 'Complete-case analysis is unbiased when the observed and missing groups have the same distribution, which MCAR guarantees; MAR and MNAR can bias it.' },
      { q: 'Data are missing at random (MAR) when the probability of missingness depends on:', options: ['Nothing at all', 'The unobserved values themselves', 'Observed variables only, not the missing values given those observed variables', 'The sample size'], correct: 2, why: 'MAR allows missingness to depend on observed variables; conditional on them, it does not depend on the missing values.' },
      { q: 'A column has 100 entries, 60 observed and 40 missing. Mean imputation is applied. What happens to the mean and the sample variance?', options: ['Both are unchanged', 'The mean is unchanged and the variance shrinks by a factor near (59/99)', 'The mean increases and the variance is unchanged', 'Both increase'], correct: 1, why: 'Mean imputation preserves the mean exactly; the variance becomes (n_obs − 1)/(n − 1) times the observed variance, about 59/99.' },
      { q: 'Which imputation method produces values that all lie exactly on a fitted regression surface?', options: ['kNN imputation', 'Mean imputation', 'Regression imputation', 'Multiple imputation with random draws'], correct: 2, why: 'Regression imputation fills each missing value with the predicted conditional mean, so imputed values lie on the fitted surface and carry no residual variation.' },
      { q: 'In the MAR survey, the complete-case mean is 46.24 and the true mean is 49.25. What is the bias?', options: ['+3.01', '−3.01', '−0.25', '−6.25'], correct: 1, why: 'Bias = complete-case mean − true mean = 46.24 − 49.25 = −3.01; complete-case analysis understates income.' },
      { q: 'What does the EM algorithm guarantee at every iteration?', options: ['The parameter estimates reach the global maximum in one step', 'The observed-data log-likelihood does not decrease', 'The missing values are recovered exactly', 'The covariance matrix becomes diagonal'], correct: 1, why: 'Each EM iteration increases or leaves unchanged the observed-data log-likelihood; convergence is to a local maximum and missing values are not recovered exactly.' },
      { q: 'Five imputations give estimates with average 10.7, average within-imputation variance 1.3 and between-imputation variance 0.125. What is the total variance T with m = 5?', options: ['1.30', '1.45', '1.425', '0.15'], correct: 1, why: 'T = U-bar + (1 + 1/m)B = 1.3 + 1.2 × 0.125 = 1.45.' },
      { q: 'Ten columns each have 5% of entries missing independently. What fraction of rows is expected to be complete?', options: ['95%', '50%', 'About 60%', 'About 40%'], correct: 2, why: '0.95^10 ≈ 0.599, so about 60% of rows are complete and 40% are lost to listwise deletion.' },
      { q: 'Why is imputing the test set with a model fitted on the full dataset a problem?', options: ['It is slower than fitting on the training set', 'It leaks information from the test rows into the imputation, making evaluation optimistic', 'It changes the missingness mechanism to MNAR', 'It makes the imputer converge to a local maximum'], correct: 1, why: 'The imputation model would use test-set information, so the evaluation no longer measures performance on unseen data.' },
      { q: 'Which is the most defensible response when missingness is plausibly MNAR?', options: ['Mean-impute and proceed', 'Use complete cases and report no limitation', 'Present a sensitivity analysis under plausible MNAR scenarios alongside the MAR-based estimate', 'Delete the column'], correct: 2, why: 'When missingness may depend on the unobserved value, MAR-based methods can be biased; a sensitivity analysis shows how conclusions change under plausible mechanisms.' },
    ]),
    exercises([
      { level: 'basic', q: 'A column has 50 entries, 40 observed with sample standard deviation 10, and 10 missing. Mean imputation is applied. What is the standard deviation after imputation?', hint: 'Multiply by the square root of (n_obs − 1)/(n − 1).', answer: 'sd_imp = sqrt(39/49) × 10 = sqrt(0.7959) × 10 ≈ 8.92.' },
      { level: 'basic', q: 'A table has 5 columns each missing 20% of entries independently. What is the expected fraction of complete rows?', hint: 'Raise the per-column observed probability to the number of columns.', answer: '0.8^5 = 0.3277, so about 32.8% of rows are expected to be complete.' },
      { level: 'intermediate', q: 'In the MNAR survey the observed mean is 44.61 and the true mean is 49.25, with 150 observed and 50 missing. Compute the mean of the missing incomes and verify the bias formula.', hint: 'Use the weighted-average relation and (1 − p)(μ_obs − μ_mis).', answer: '0.75 × 44.61 + 0.25 × μ_mis = 49.25 gives μ_mis = (49.25 − 33.46)/0.25 = 63.16. Bias formula: 0.25 × (44.61 − 63.16) = −4.64, matching 44.61 − 49.25 = −4.64.' },
      { level: 'intermediate', q: 'A regression imputation model for income on age and spending has coefficients −5.809, 0.2514 and 5.6994. Predict income for a respondent aged 40 who spends 8.0.', hint: 'Substitute into the regression equation.', answer: '−5.809 + 0.2514 × 40 + 5.6994 × 8.0 = −5.809 + 10.056 + 45.595 = 49.84.' },
      { level: 'challenge', q: 'Four imputations of a mean difference give estimates 2.1, 2.5, 2.3 and 2.7 with variances 0.36, 0.40, 0.38 and 0.42. Combine them with Rubin rules: compute Q-bar, U-bar, B, T, the standard error and the fraction of missing information.', hint: 'B uses m − 1 = 3 in the denominator; T = U-bar + (1 + 1/m)B.', answer: 'Q-bar = 2.4; U-bar = 0.39; B = [(0.3)^2 + (0.1)^2 + (0.1)^2 + (0.3)^2]/3 = 0.20/3 = 0.0667; T = 0.39 + 1.25 × 0.0667 = 0.4733; SE = sqrt(0.4733) = 0.688; λ = (1.25 × 0.0667)/0.4733 = 0.176, about 17.6% missing information.' },
      { level: 'challenge', q: 'A dataset has 300 rows and four columns with missing rates 10%, 20%, 5% and 15%. Missingness is independent across columns. Estimate the number of complete rows and explain what would happen if missingness in the 20% column were instead concentrated in the same 60 rows.', hint: 'Compare the independent-missingness product with the worst-case overlap.', answer: 'Expected complete rows = 300 × 0.9 × 0.8 × 0.95 × 0.85 = 300 × 0.5814 ≈ 174. If the missingness in the second column were concentrated in 60 rows that also miss other columns, complete cases would fall to at most 240 rows minus those overlapping; the complete-case count depends on the overlap of patterns, not just the per-column rates, so the pattern table should be inspected.' },
    ]),
    refs([
      'Rubin, D. B. (1976). Inference and missing data. Biometrika, 63(3), 581–592. https://doi.org/10.1093/biomet/63.3.581',
      'Dempster, A. P., Laird, N. M., & Rubin, D. B. (1977). Maximum likelihood from incomplete data via the EM algorithm. Journal of the Royal Statistical Society: Series B, 39(1), 1–38. https://doi.org/10.1111/j.2517-6161.1977.tb01600.x',
      'Little, R. J. A., & Rubin, D. B. (2019). Statistical Analysis with Missing Data (3rd ed.). Wiley.',
      'Rubin, D. B. (1987). Multiple Imputation for Nonresponse in Surveys. Wiley.',
      'Schafer, J. L., & Graham, J. W. (2002). Missing data: our view of the state of the art. Psychological Methods, 7(2), 147–177. https://doi.org/10.1037/1082-989X.7.2.147',
      'van Buuren, S., & Groothuis-Oudshoorn, K. (2011). mice: multivariate imputation by chained equations in R. Journal of Statistical Software, 45(3), 1–67. https://doi.org/10.18637/jss.v045.i03',
      'van Buuren, S. (2018). Flexible Imputation of Missing Data (2nd ed.). CRC Press. https://amices.org/mice/',
      'Enders, C. K. (2010). Applied Missing Data Analysis. Guilford Press.',
      'scikit-learn developers. Imputation of missing values. scikit-learn User Guide. https://scikit-learn.org/stable/modules/impute.html',
    ]),
  ] },
]

const content: PlanetContent = planet({
  id: 'missing-values',
  title: 'Missing Values',
  subtitle: 'Mechanisms, consequences and principled imputation',
  intro: r`Missing entries are a normal feature of real data, and how they are handled decides whether an analysis is trustworthy. This planet separates the three missingness mechanisms — missing completely at random, missing at random and missing not at random — and derives how each one biases complete-case analysis. It then works through simple imputation and its effect on the mean and variance, model-based imputation by regression, k-nearest neighbours and expectation-maximisation, and multiple imputation with Rubin rules. Every claim is demonstrated on reproducible synthetic surveys where the true values are known, so the bias of each strategy and the error of each imputed value can be measured in the interactive laboratory.`,
}, chapters)

export default content

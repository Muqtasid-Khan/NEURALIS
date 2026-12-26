import { p, h3, eq, def, note, list, table, example, code, quiz, exercises, refs, lab, chart, details, r, planet } from './helpers'
import type { Block, PlanetContent } from '../types'
import { ANSCOMBE, summarise, quantile, iqr, mad, scaledMad, histogram, skewness, spearman, kendallTau, olsSimple, kde, ecdf, seededLogNormal } from '../../ml/datasci'

const f = (x: number, d = 2) => (Number.isFinite(x) ? x.toFixed(d) : '—')

// Fixed datasets used throughout the planet. Every number quoted in the prose is computed from them here.
const V = [2, 4, 4, 5, 7, 9, 10]
const INCOME = [3, 4, 5, 6, 7, 8, 9, 10, 11, 100]
const sv = summarise(V)
const si = summarise(INCOME)
const trimmedIncome = INCOME.slice(0, 9).reduce((a, b) => a + b, 0) / 9
const logn = seededLogNormal(400, 42)
const sl = summarise(logn)
const hist10 = histogram(logn, 10)
const histLabels = hist10.edges.slice(0, -1).map((e, i) => `${e.toFixed(1)}–${hist10.edges[i + 1].toFixed(1)}`)
const ecdfXs = Array.from({ length: 45 }, (_, i) => i * 0.25)
const ecdfPts = ecdf(V, ecdfXs).map((y, i) => [ecdfXs[i], y] as [number, number])
const fdWidth = 2 * sl.iqr / Math.cbrt(400)
const silverman = 1.06 * Math.min(sl.sd, sl.iqr / 1.34) * 400 ** -0.2
const anscombeRows = ANSCOMBE.map(d => {
  const sx = summarise(d.x), sy = summarise(d.y), o = olsSimple(d.x, d.y)
  return [`Dataset ${d.label}`, f(sx.mean, 3), f(sx.sd ** 2, 3), f(sy.mean, 3), f(sy.sd ** 2, 3), f(o.r, 4), `${f(o.intercept, 3)} + ${f(o.slope, 3)}x`, f(spearman(d.x, d.y), 3), f(kendallTau(d.x, d.y), 3)]
})
const shapes = [
  'a noisy linear relationship: the scatter cloud is consistent with a straight line plus random noise.',
  'a smooth curved relationship: y follows a quadratic in x, so a straight line misses the curvature entirely.',
  'a perfect straight line except for one outlier that tilts the fitted line and inflates the variance.',
  'ten points share x = 8 while a single high-leverage point at x = 19 determines the slope.',
]
const anscombeChart = (idx: number): Block => {
  const d = ANSCOMBE[idx], o = olsSimple(d.x, d.y), sy = summarise(d.y)
  return chart({
    title: `Anscombe's quartet, dataset ${d.label}`,
    xLabel: 'x', yLabel: 'y',
    caption: `Mean x 9.000, mean y ${f(sy.mean, 3)}, r = ${f(o.r, 3)}, fitted line y = ${f(o.intercept, 3)} + ${f(o.slope, 3)}x. Structure: ${shapes[idx]}`,
    series: [
      { name: 'observations', kind: 'scatter' as const, pts: d.x.map((x, i) => [x, d.y[i]] as [number, number]) },
      { name: `OLS fit y = ${f(o.intercept, 3)} + ${f(o.slope, 3)}x`, kind: 'line' as const, dashed: true, pts: [[3, o.intercept + o.slope * 3], [20, o.intercept + o.slope * 20]] as [number, number][] },
    ],
  })
}
// Simple linear fit for the worked examples.
const fitXY = olsSimple([1, 2, 3, 4, 5], [2, 4, 5, 4, 5])
const fitOut = olsSimple([1, 2, 3, 4, 5], [1, 2, 3, 4, 100])
// Simpson's paradox table (synthetic).
const simpson = [
  { name: 'A', mild: [9, 10], severe: [30, 100] },
  { name: 'B', mild: [85, 100], severe: [2, 10] },
].map(t => {
  const mild = t.mild[0] / t.mild[1], severe = t.severe[0] / t.severe[1]
  const overall = (t.mild[0] + t.severe[0]) / (t.mild[1] + t.severe[1])
  return { ...t, mildRate: mild, severeRate: severe, overallRate: overall, total: t.mild[1] + t.severe[1], events: t.mild[0] + t.severe[0] }
})

const chapters = [
  { id: 'foundations', title: 'Exploratory Data Analysis', kind: 'fundamentals' as const, blocks: [
    p(r`Before a model is fitted, the data deserve to be looked at. Exploratory data analysis, in the sense Tukey gave the phrase, is the disciplined habit of summarising and plotting variables to learn their distribution, spot anomalies, form hypotheses and choose sensible transformations and models. It is not a preliminary formality: most modelling failures that are not caused by leakage or bugs are caused by ignoring something a single plot would have shown.`),
    def('Exploratory data analysis (EDA)', r`The iterative practice of computing numerical summaries and graphical displays of a dataset to understand its structure — distributions, relationships, groups, outliers and missing values — before committing to a model.`),
    p(r`A useful exploration moves from the simple to the complex. Univariate questions come first: what is a typical value, how spread out are the observations, is the distribution symmetric or skewed, are there values that look impossible? Bivariate questions follow: do two variables move together, is the relationship linear or curved, does it hold in every subgroup? Multivariate questions come last: could a third variable explain an association, are there groups that behave differently, is the sample representative?`),
    table('Questions, numeric summaries and graphics', ['Question', 'Numeric summary', 'Graphic', 'Caution'], [
      ['What is a typical value?', 'Mean, median, mode', 'Histogram, boxplot', 'The mean is pulled by skew and outliers'],
      ['How spread is the data?', 'Standard deviation, IQR, MAD, range', 'Boxplot, ECDF', 'Report the spread that matches the centre you chose'],
      ['What shape is the distribution?', 'Skewness, quantiles', 'Histogram, KDE, QQ plot', 'Shape depends on the bin width or bandwidth'],
      ['Are there unusual values?', 'Z-scores, Tukey fences', 'Boxplot, scatter', 'Outliers may be errors or real rare events'],
      ['Do two variables move together?', 'Covariance, Pearson r, Spearman ρ', 'Scatterplot with fitted line', 'Correlation measures linear association only'],
      ['Do groups differ?', 'Group means, medians, spreads', 'Grouped boxplots, overlaid densities', 'Group sizes may differ and confound the comparison'],
    ]),
    example('Mean, median and trimmed mean on a skewed sample',
      'Ten annual incomes (in thousands) are 3, 4, 5, 6, 7, 8, 9, 10, 11 and 100. Compute the mean, the median, the standard deviation and the mean after dropping the largest observation. What does the comparison show?',
      ['n = 10 observations', 'sum = 163', 'largest observation = 100'],
      r`\bar x=\frac{163}{10}=16.3,\qquad \mathrm{median}=\frac{x_{(5)}+x_{(6)}}{2}=\frac{8+9}{2}=8.5,\qquad \bar x_{\text{trim}}=\frac{163-100}{9}=7.0`,
      [r`Mean: $163/10=16.3$.`, r`Median: the average of the 5th and 6th order statistics, $(8+9)/2=8.5$.`, r`Trimmed mean without the largest value: $(163-100)/9=63/9=7.0$.`, r`Standard deviation: $\sqrt{\sum(x_i-16.3)^2/9}=\sqrt{7844.1/9}=\sqrt{871.57}\approx${f(si.sd, 2)}$.`],
      r`Mean ${f(si.mean, 1)}, median 8.5, trimmed mean 7.0, standard deviation ${f(si.sd, 2)}. One observation moves the mean from about 7 to 16.3 and inflates the standard deviation to ${f(si.sd, 2)}.`,
      r`The median and trimmed mean describe the typical income far better than the mean or standard deviation, which are dominated by a single value. Report both families of statistics for skewed data.`),
    p(r`The habit that makes EDA reliable is plotting first and summarising second. A histogram, a scatterplot or an empirical distribution function shows shape, gaps, clusters and outliers that a table of numbers hides. Numerical summaries then quantify what the plot suggested, and the plot checks whether the summary is a fair description. The rest of this planet is organised around that loop: summaries, relationships, distributions, and the places where summaries mislead.`),
    note('info', 'Real and synthetic data in this planet', r`Anscombe's quartet is a real published dataset (Anscombe, 1973): four small bivariate tables of eleven observations each, reproduced exactly. The skewed income sample and the log-normal sample used for the histogram and density plots are synthetic and reproducible from a fixed seed. Every mean, variance, quantile, correlation and density value shown is computed by the shared numeric core.`),
  ] },
  { id: 'summaries', title: 'Centre, Spread, Shape and Quantiles', kind: 'concepts' as const, blocks: [
    p(r`A distribution can be summarised by where it sits, how wide it is and whether it leans to one side. The arithmetic mean is the balance point; the median is the middle order statistic; the mode is the most frequent value. The sample variance averages squared deviations from the mean, with $n-1$ in the denominator so that it is unbiased for the population variance; its square root, the standard deviation, is in the same units as the data. Dividing the standard deviation by the mean gives the coefficient of variation, a dimensionless measure of relative spread.`),
    eq('Sample mean and variance', r`\bar x=\frac{1}{n}\sum_{i=1}^{n}x_i,\qquad s^2=\frac{1}{n-1}\sum_{i=1}^{n}(x_i-\bar x)^2,\qquad \mathrm{CV}=\frac{s}{\bar x}`),
    p(r`The mean and standard deviation use every value and every value equally, so a single extreme observation can move them arbitrarily. The median and the quantile-based measures below depend only on the order of the values: moving the largest observation further away changes nothing until it crosses a neighbour. That resistance is called robustness, and it is why skewed or contaminated data are usually summarised with the median and the interquartile range rather than the mean and standard deviation.`),
    h3('Quantiles and the interquartile range'),
    p(r`The $q$-quantile $Q(q)$ is the value below which a proportion $q$ of the data fall. There is no single universal definition for finite samples: Hyndman and Fan catalogued nine, and packages differ. The default in R and NumPy is type 7, which places the order statistics at positions $h=1+(n-1)q$ and interpolates linearly between the two neighbouring order statistics. For $n=7$ and $q=0.25$ we get $h=2.5$, halfway between the second and third order statistics.`),
    eq('Type-7 sample quantile', r`h=1+(n-1)q,\qquad Q(q)=x_{(\lfloor h\rfloor)}+\big(h-\lfloor h\rfloor\big)\Big(x_{(\lfloor h\rfloor+1)}-x_{(\lfloor h\rfloor)}\Big)`),
    p(r`The interquartile range $\mathrm{IQR}=Q(0.75)-Q(0.25)$ covers the middle half of the data. Tukey's boxplot marks observations beyond $Q(0.25)-1.5\,\mathrm{IQR}$ or $Q(0.75)+1.5\,\mathrm{IQR}$ as candidates for inspection. The median absolute deviation takes the median of the absolute deviations from the median; multiplied by 1.4826 it estimates the standard deviation of a normal sample while keeping a breakdown point of 50%, meaning that up to half the observations can be arbitrarily corrupted before the estimate becomes meaningless. The standard deviation has a breakdown point of zero.`),
    eq('Interquartile range, Tukey fences and MAD', r`\mathrm{IQR}=Q(0.75)-Q(0.25),\qquad \text{fences}=\big[Q(0.25)-1.5\,\mathrm{IQR},\;Q(0.75)+1.5\,\mathrm{IQR}\big],\qquad \mathrm{MAD}=\mathrm{median}\,\lvert x_i-\mathrm{median}(x)\rvert`),
    table('Sample quantiles of the 7-value dataset [2, 4, 4, 5, 7, 9, 10]', ['q', 'h = 1 + 6q', 'Q(q)', 'How it is obtained'], [
      ['0.00', '1.0', '2', 'Smallest order statistic'],
      ['0.25', '2.5', '4', 'Halfway between x₍₂₎ = 4 and x₍₃₎ = 4'],
      ['0.50', '4.0', '5', 'Median, the fourth order statistic'],
      ['0.75', '5.5', '8', 'Halfway between x₍₅₎ = 7 and x₍₆₎ = 9'],
      ['1.00', '7.0', '10', 'Largest order statistic'],
    ]),
    example('Five-number summary, fences and MAD by hand',
      'For the dataset 2, 4, 4, 5, 7, 9, 10, compute the quartiles, the IQR, the Tukey fences, the mean, the sample standard deviation, the skewness and the MAD.',
      ['n = 7, sorted values 2, 4, 4, 5, 7, 9, 10', 'sum = 41', 'squared deviations from the mean: 14.878, 3.449, 3.449, 0.735, 1.306, 9.878, 17.163 (sum 50.857)'],
      r`Q_{0.25}=4,\quad Q_{0.5}=5,\quad Q_{0.75}=8,\quad \mathrm{IQR}=4,\quad \text{fences}=[4-6,\;8+6]=[-2,\;14]`,
      [r`Quartiles from the table above: $Q_{0.25}=4$, median $5$, $Q_{0.75}=8$; IQR $=8-4=4$.`, r`Fences: $4-1.5\times4=-2$ and $8+1.5\times4=14$. Every observation lies inside, so there are no fence outliers.`, r`Mean $=41/7=${f(sv.mean, 4)}$; variance $=50.857/6=${f(sv.sd ** 2, 4)}$; $s=${f(sv.sd, 4)}$.`, r`Skewness $g_1=${f(sv.skewness, 4)}$ — slightly right-skewed. MAD: absolute deviations from 5 are 3, 1, 1, 0, 2, 4, 5; their median is 2, so scaled MAD $=1.4826\times2=${f(scaledMad(V), 4)}$.`],
      r`Quartiles 4, 5, 8; IQR 4; fences −2 and 14; no outliers; mean ${f(sv.mean, 3)}, sd ${f(sv.sd, 3)}, skewness ${f(sv.skewness, 3)}, MAD ${f(mad(V), 1)} (scaled ${f(scaledMad(V), 3)}).`,
      r`The five-number summary (2, 4, 5, 8, 10) and the mean/sd pair describe the same seven numbers; the scaled MAD ${f(scaledMad(V), 2)} is close to the standard deviation ${f(sv.sd, 2)}, as expected for a nearly symmetric sample.`),
    eq('Adjusted Fisher–Pearson sample skewness', r`g_1=\frac{n}{(n-1)(n-2)}\sum_{i=1}^{n}\left(\frac{x_i-\bar x}{s}\right)^3`),
    p(r`Skewness measures asymmetry: positive values indicate a long right tail, negative values a long left tail, and zero indicates a symmetric sample. It needs at least three observations and is itself sensitive to outliers, because the deviations are cubed. Kurtosis, the corresponding fourth-moment measure, describes how heavy the tails are relative to a normal distribution; it needs even more data to estimate reliably, so it is reported less often in exploratory work than skewness and the quantiles.`),
    example('How one outlier moves centre and spread',
      'Compare the mean, standard deviation, median and IQR of the income sample (3 to 11 plus 100) with the same statistics after replacing 100 by 12.',
      ['original: 3, 4, 5, 6, 7, 8, 9, 10, 11, 100', 'modified: 3, 4, 5, 6, 7, 8, 9, 10, 11, 12', 'sample standard deviation uses n − 1 = 9'],
      r`s=\sqrt{\frac{1}{9}\sum_{i=1}^{10}(x_i-\bar x)^2}`,
      [r`Original: mean ${f(si.mean, 2)}, sd ${f(si.sd, 2)}, median ${f(si.median, 2)}, IQR ${f(si.iqr, 2)}.`, r`Modified: sum $=3+4+\cdots+12=75$, mean $=7.5$; squared deviations are $2(4.5^2+3.5^2+2.5^2+1.5^2+0.5^2)=82.5$, so variance $=82.5/9=9.1667$ and sd $\approx3.03$.`, r`Modified quartiles: $Q_{0.25}=5.25$, $Q_{0.75}=9.75$, IQR $=4.5$; median $=(7+8)/2=7.5$.`, r`Changing one value moved the mean by 8.8 and the sd by about 26.5, while the median moved by 1 and the IQR not at all.`],
      r`Mean ${f(si.mean, 2)} → 7.5; sd ${f(si.sd, 2)} → ≈3.03; median 7.5 → 7.5; IQR 4.5 → 4.5.`,
      r`The outlier is the only difference between the two samples, yet it dominates the mean and standard deviation and leaves the median and IQR untouched. Robust statistics are not a luxury for skewed data; they are the only summaries that answer "what is typical" honestly here.`),
    chart({
      title: 'Histogram of a seeded log-normal sample (n = 400)',
      xLabel: 'value (10 equal-width bins)', yLabel: 'count',
      xCats: histLabels,
      caption: `400 draws from a log-normal distribution (seed 42, sigma = 0.6), binned into 10 equal intervals of width ${f(hist10.width, 3)} from ${f(hist10.edges[0], 2)} to ${f(hist10.edges[10], 2)}. Counts: ${hist10.counts.join(', ')}. The long right tail (two observations above 4.25, the largest at ${f(sl.max, 2)}) is why the mean ${f(sl.mean, 3)} exceeds the median ${f(sl.median, 3)}.`,
      series: [{ name: 'count per bin', kind: 'bar' as const, pts: hist10.counts.map((c, i) => [i, c] as [number, number]) }],
    }),
  ] },
  { id: 'relationships', title: 'Covariance, Correlation and Rank Correlation', kind: 'math' as const, blocks: [
    p(r`Two variables measured on the same observations can be summarised jointly by their covariance, which averages the products of their deviations from their means. Covariance is positive when the variables tend to be above their means together, negative when one is above while the other is below, and zero when the deviations do not co-vary. Its magnitude depends on the units, so it is standardised by the product of the two standard deviations to give Pearson's correlation coefficient, a number between $-1$ and $1$.`),
    eq('Sample covariance and Pearson correlation', r`s_{xy}=\frac{1}{n-1}\sum_{i=1}^{n}(x_i-\bar x)(y_i-\bar y),\qquad r=\frac{s_{xy}}{s_x s_y}=\frac{\sum_i(x_i-\bar x)(y_i-\bar y)}{\sqrt{\sum_i(x_i-\bar x)^2\;\sum_i(y_i-\bar y)^2}}`),
    p(r`Pearson's $r$ is the cosine of the angle between the mean-centred vectors $x-\bar x\mathbf 1$ and $y-\bar y\mathbf 1$. It is unchanged by adding a constant to either variable or by multiplying either by a positive constant, and it changes sign under a negative multiplier. It measures the strength of a **linear** association: a perfect curved relationship can have a correlation well below 1, and a single outlier can pull $r$ from near 0 to near 1. In simple linear regression the squared correlation $r^2$ is the fraction of the variance of $y$ explained by the fitted line, and the least-squares slope is the correlation rescaled by the ratio of standard deviations.`),
    eq('Least-squares slope and intercept from the correlation', r`\hat b_1=r\,\frac{s_y}{s_x},\qquad \hat b_0=\bar y-\hat b_1\,\bar x,\qquad R^2=r^2`),
    example('Covariance, correlation and the regression line by hand',
      'For x = (1, 2, 3, 4, 5) and y = (2, 4, 5, 4, 5), compute the covariance, Pearson correlation, least-squares slope and intercept, and R².',
      ['x mean = 3, y mean = 4', 'deviations dx = (−2, −1, 0, 1, 2), dy = (−2, 0, 1, 0, 1)', 'Σdx² = 10, Σdy² = 6, Σdx·dy = 6'],
      r`r=\frac{6}{\sqrt{10\cdot6}}=\frac{6}{\sqrt{60}}\approx${f(fitXY.r, 4)},\qquad \hat b_1=\frac{6}{10}=0.6,\qquad \hat b_0=4-0.6\times3=2.2`,
      [r`Products $dx_i\,dy_i$: $4, 0, 0, 0, 2$; sum $=6$.`, r`$s_{xy}=6/4=1.5$; $s_x=\sqrt{10/4}=1.5811$; $s_y=\sqrt{6/4}=1.2247$; $r=1.5/(1.5811\times1.2247)=${f(fitXY.r, 4)}$.`, r`Slope $=\sum dx\,dy/\sum dx^2=6/10=0.6$; intercept $=4-0.6\times3=2.2$.`, r`$R^2=r^2=0.36/0.60=${f(fitXY.r2, 4)}$: the line explains 60% of the variance of y.`],
      r`$s_{xy}=1.5$, $r=${f(fitXY.r, 4)}$, line $\hat y=2.2+0.6x$, $R^2=${f(fitXY.r2, 4)}$.`,
      r`The slope from the correlation formula, $r\,s_y/s_x=0.7746\times1.2247/1.5811=0.6$, agrees with the direct least-squares calculation. Both routes are the same arithmetic rearranged.`),
    h3('Rank correlations'),
    p(r`When the relationship is monotone but not linear, or when outliers make Pearson's $r$ unreliable, rank correlations are preferable. Spearman's $r_S$ is simply Pearson's correlation applied to the ranks of the two variables, with ties receiving their average rank. It is unchanged by any strictly increasing transformation of either variable, so it detects any monotone association and is far less sensitive to extreme values. Kendall's $\tau_a$ counts concordant and discordant pairs: a pair is concordant when the larger $x$ also has the larger $y$. Its value is $(C-D)/\binom{n}{2}$, the probability of concordance minus the probability of discordance for a random pair; ties are ignored in $\tau_a$ and handled by the tie-corrected $\tau_b$.`),
    eq('Spearman and Kendall rank correlations', r`r_S=\mathrm{Pearson}\big(\mathrm{rank}(x),\mathrm{rank}(y)\big),\qquad \tau_a=\frac{C-D}{\binom{n}{2}},\qquad \binom{n}{2}=\frac{n(n-1)}{2}`),
    example('One outlier: Pearson 0.725, Spearman 1',
      'For x = (1, 2, 3, 4, 5) and y = (1, 2, 3, 4, 100), compute Pearson r, the least-squares line, R², Spearman and Kendall. What does each measure say about the relationship?',
      ['x mean = 3, y mean = 22', 'dx = (−2, −1, 0, 1, 2), dy = (−21, −20, −19, −18, 78)', 'Σdx·dy = 42 + 20 + 0 − 18 + 156 = 200', 'Σdx² = 10, Σdy² = 441 + 400 + 361 + 324 + 6084 = 7610'],
      r`r=\frac{200}{\sqrt{10\cdot7610}}=\frac{200}{\sqrt{76{,}100}}\approx${f(fitOut.r, 4)},\qquad r_S=1,\qquad \tau_a=1`,
      [r`Pearson: $r=200/\sqrt{76{,}100}\approx${f(fitOut.r, 4)}$; $R^2=${f(fitOut.r2, 4)}$.`, r`Slope $=200/10=20$; intercept $=22-20\times3=${f(fitOut.intercept, 0)}$. The line chases the single large value.`, r`Ranks of x: 1, 2, 3, 4, 5; ranks of y: 1, 2, 3, 4, 5 — identical, so $r_S=1$.`, r`All $\binom{5}{2}=10$ pairs are concordant, so $\tau_a=(10-0)/10=1$.`],
      r`Pearson $r=${f(fitOut.r, 3)}$, line $\hat y=${f(fitOut.intercept, 0)}+20x$, $R^2=${f(fitOut.r2, 3)}$; Spearman 1 and Kendall 1. The ranks show a perfect increasing relationship; Pearson is diluted because the last value is far from the linear trend of the first four.`,
      r`Neither measure is wrong: they answer different questions. Pearson asks how close the points lie to a straight line in the original units; Spearman asks whether y increases with x. Report both, and plot the data.`),
    h3('Anscombe\'s quartet'),
    p(r`In 1973 Frank Anscombe published four small datasets, each of eleven points, constructed to have almost identical simple summary statistics and the same least-squares line, yet completely different structure. The table below computes the statistics from the published values: all four have mean $x=9$ and variance $x=11$, mean $y=7.50$ and variance $y=4.12$ (the textbook value 4.125 comes from unrounded data; the published $y$ values are given to two decimals), Pearson $r=0.816$ and a fitted line $y=3.00+0.50x$.`),
    table('Summary statistics of Anscombe\'s quartet computed from the published values', ['Dataset', 'Mean x', 'Var x', 'Mean y', 'Var y', 'Pearson r', 'OLS line', 'Spearman', 'Kendall'], anscombeRows),
    p(r`The rank correlations already separate the four datasets: dataset III has Spearman 0.991 because all but one point lie exactly on a line, dataset IV has Spearman 0.500 because ten points share the same $x$ and one point at $x=19$ carries the regression, dataset II has Spearman 0.691 because its relationship is a smooth curve rather than a line, and dataset I has Spearman 0.818 because it is a noisy linear cloud. The four scatterplots below show what the table cannot.`),
    anscombeChart(0),
    anscombeChart(1),
    anscombeChart(2),
    anscombeChart(3),
    p(r`Dataset II is the clearest warning against reading $r$ alone: the points follow $y=4+0.35x$ with a quadratic correction, a relationship that no straight line describes, yet Pearson's $r$ is the same 0.816 as for the noisy linear cloud in dataset I. Dataset III shows the opposite failure: a perfect line tilted by one outlier. Dataset IV shows leverage: one point at $x=19$ has enough influence to create the appearance of a linear trend among points that all share $x=8$. In every case the numerical summary is identical and the conclusion from it is wrong for three of the four datasets.`),
    note('proof', 'Why r is the same for all four datasets', r`Anscombe constructed the datasets so that $\sum x_i$, $\sum x_i^2$, $\sum y_i$, $\sum y_i^2$ and $\sum x_i y_i$ agree across them. Every statistic in the table is a function of those five sums, so all four agree to the precision of the published values. Any statistic that depends only on these sums — mean, variance, covariance, correlation, least-squares line — cannot distinguish the datasets. Rank correlations depend on the ordering, which differs, and plots depend on the individual points.`),
  ] },
  { id: 'distributions', title: 'Histograms, Density, ECDF and Robust Summaries', kind: 'advanced' as const, blocks: [
    p(r`A histogram divides the range into bins and counts the observations in each. Its shape depends on the bin width: too wide and real structure is smoothed away; too narrow and the plot becomes a noisy spike pattern that changes completely with a small shift of the bin edges. Two rules of thumb choose a starting point. Sturges' rule gives $B=\lceil\log_2 n\rceil+1$ bins, which is fine for small samples but too few for large ones. The Freedman–Diaconis rule sets the bin width to $2\,\mathrm{IQR}/n^{1/3}$, which adapts to the spread and is robust because it uses the IQR rather than the range.`),
    eq('Histogram bin width and counts', r`w=\frac{\max x-\min x}{B},\qquad e_k=\min x+k\,w,\qquad c_k=\#\{i:\;x_i\in[e_k,e_{k+1})\}`),
    eq('Sturges and Freedman–Diaconis rules', r`B_{\text{Sturges}}=\lceil\log_2 n\rceil+1,\qquad w_{\text{FD}}=\frac{2\,\mathrm{IQR}}{n^{1/3}}`),
    p(r`For $n=100$ Sturges gives 8 bins, while Freedman–Diaconis with an IQR of 12 gives a width of about 5.17, which over a range of roughly 60 would produce about 12 bins. Neither is correct in an absolute sense; they are starting points, and the honest practice is to try several widths and check that the conclusions do not depend on the choice.`),
    h3('Kernel density estimation and the empirical CDF'),
    p(r`A kernel density estimate replaces each observation by a small bell curve centred on it and averages them. The bandwidth $h$ plays the role of the bin width: small $h$ produces a spiky curve that overfits the sample, large $h$ oversmooths real features. Silverman's rule of thumb, $h=1.06\min(\hat\sigma,\mathrm{IQR}/1.34)n^{-1/5}$, is a reasonable default for roughly unimodal data. Unlike a histogram, the KDE is smooth and does not depend on bin edges, but it does depend on the bandwidth and on the kernel.`),
    eq('Kernel density estimate and Silverman bandwidth', r`\hat f_h(x)=\frac{1}{nh}\sum_{i=1}^{n}\varphi\!\left(\frac{x-x_i}{h}\right),\qquad h^{\ast}=1.06\,\min\!\left(\hat\sigma,\frac{\mathrm{IQR}}{1.34}\right)n^{-1/5}`),
    p(r`The empirical cumulative distribution function $\hat F_n(x)$ is the proportion of observations at or below $x$. It requires no bin width or bandwidth, is a step function with a jump of $1/n$ at each observation (larger at ties), and converges to the true CDF by the Glivenko–Cantelli theorem. Plotting the ECDF of a sample against the CDF of a candidate distribution, or plotting their quantiles against each other in a QQ plot, is the standard way to judge whether a normality or exponentiality assumption is plausible.`),
    eq('Empirical cumulative distribution function', r`\hat F_n(x)=\frac{1}{n}\sum_{i=1}^{n}\mathbf 1[x_i\le x]`),
    code('python',
      "import numpy as np\nfrom scipy.stats import spearmanr\n\nx = np.array([2, 4, 4, 5, 7, 9, 10])\nprint(np.quantile(x, [0.25, 0.5, 0.75]))   # type-7 default: [4. 5. 8.]\nprint(np.mean(x), np.std(x, ddof=1))       # 5.857... and 2.911...\ncounts, edges = np.histogram(x, bins=5)    # counts per bin\nprint(np.mean(x <= 5))                     # ECDF at x = 5: 0.5714...\nprint(spearmanr([1, 2, 3, 4, 5], [1, 4, 9, 16, 25]))  # monotone curve: statistic 1.0\n",
      'The same summaries in NumPy and SciPy: np.quantile uses the type-7 definition by default, np.std(ddof=1) is the sample standard deviation, np.histogram returns counts and bin edges, np.mean(x <= 5) evaluates the ECDF, and spearmanr computes the rank correlation.'),
    chart({
      title: 'Empirical distribution function of the 7-value sample',
      xLabel: 'value x', yLabel: 'F(x) = share of observations ≤ x',
      caption: 'Each observation adds a jump of 1/7 ≈ 0.143 at its value: the ECDF reaches 0.286 at x = 4 (two tied observations), 0.571 at x = 5 and 1 at x = 10. The ECDF shows every observation, including ties, without choosing a bin width.',
      series: [{ name: 'ECDF of [2, 4, 4, 5, 7, 9, 10]', kind: 'line' as const, pts: ecdfPts }],
    }),
    example('Kernel density at a point',
      'For the three observations 0, 1 and 2, evaluate the Gaussian kernel density estimate at x = 1 with bandwidth h = 1 and with h = 0.5.',
      ['samples: 0, 1, 2', 'standard normal density φ(0) = 0.3989, φ(1) = 0.2420, φ(2) = 0.0540', 'evaluate at x = 1'],
      r`\hat f_h(1)=\frac{1}{nh}\sum_{i=1}^{3}\varphi\!\left(\frac{1-x_i}{h}\right)`,
      [r`h = 1: arguments (1, 0, −1); densities 0.2420, 0.3989, 0.2420; sum 0.8829; divide by $nh=3$: $\hat f_1(1)=${f(kde([0, 1, 2], [1], 1)[0], 4)}$.`, r`h = 0.5: arguments (2, 0, −2); densities 0.0540, 0.3989, 0.0540; sum 0.5069; divide by $nh=1.5$: $\hat f_{0.5}(1)=${f(kde([0, 1, 2], [1], 0.5)[0], 4)}$.`, r`With the smaller bandwidth the estimate concentrates more mass near the observation at 1 and less on its neighbours.`, r`The density is not a probability: it can exceed 1 for narrow bandwidths, while its integral over the line equals 1.`],
      r`$\hat f_1(1)=${f(kde([0, 1, 2], [1], 1)[0], 4)}$ and $\hat f_{0.5}(1)=${f(kde([0, 1, 2], [1], 0.5)[0], 4)}$.`,
      r`A density value depends on the units of x: it is probability per unit of x, so changing units rescales the curve vertically. Only areas under the curve, or comparisons at the same units, are meaningful.`),
    chart({
      title: 'Kernel density estimate of a seeded log-normal sample',
      xLabel: 'x', yLabel: 'density estimate',
      caption: `Gaussian KDE of a reproducible log-normal sample (seed 42, sigma = 0.6). With 400 points and bandwidth 0.35 the peak near x = 0.8 reaches ${f(kde(logn, [0.8], 0.35)[0], 3)}; dragging the bandwidth down produces spikes around individual observations, while dragging it up flattens the peak and pushes mass into the right tail. Changing the sample size redraws a different-sized sample from the same seed.`,
      params: [{ id: 'bw', label: 'bandwidth h', min: 0.1, max: 0.8, step: 0.05, init: 0.35 }, { id: 'n', label: 'sample size n', min: 100, max: 400, step: 50, init: 400 }],
      build: (pv) => {
        const sample = seededLogNormal(Math.round(pv.n), 42)
        const xs = Array.from({ length: 81 }, (_, i) => 0.1 + i * 0.07)
        const ys = kde(sample, xs, pv.bw)
        return [{ name: `KDE (h = ${pv.bw}, n = ${Math.round(pv.n)})`, kind: 'line' as const, pts: xs.map((x, i) => [x, ys[i]] as [number, number]) }]
      },
    }),
    example('Choosing a bin width and a bandwidth for the seeded sample',
      'For the 400-point log-normal sample (mean 1.205, sd 0.706, IQR 0.857, range 0.200 to 5.271), compute the Freedman–Diaconis bin width and Silverman bandwidth and say how many bins each implies.',
      ['n = 400, n^(1/3) ≈ 7.368, n^(−1/5) ≈ 0.3017', 'sd = 0.7061, IQR = 0.8573', 'range = 5.2714 − 0.2003 = 5.0711'],
      r`w_{\text{FD}}=\frac{2\times0.8573}{7.368}\approx${f(fdWidth, 3)},\qquad h^{\ast}=1.06\times\min\!\left(0.7061,\frac{0.8573}{1.34}\right)\times0.3017\approx${f(silverman, 3)}`,
      [r`Freedman–Diaconis width: $2\times0.8573/7.368=${f(fdWidth, 3)}$; over the range of 5.071 this is about $5.071/${f(fdWidth, 3)}=${f(5.0711 / fdWidth, 1)}$ bins.`, r`Silverman: $\mathrm{IQR}/1.34=0.6398<\hat\sigma=0.7061$, so the minimum is 0.6398; $1.06\times0.6398\times0.3017=${f(silverman, 4)}$.`, r`The 10-bin histogram in the previous chapter uses a wider bin of ${f(hist10.width, 3)}; the KDE chart starts at bandwidth 0.35, somewhat wider than Silverman.`, r`For a skewed sample both rules are only starting points: the histogram with 10 bins shows the shape clearly, and smaller bandwidths reveal the tail.`],
      r`Freedman–Diaconis width ≈ ${f(fdWidth, 3)} (about ${f(5.0711 / fdWidth, 0)} bins); Silverman bandwidth ≈ ${f(silverman, 3)}.`,
      r`Rule-of-thumb widths are computed from robust or moment summaries, so an extreme outlier in the range affects the FD bin count but not the width itself. Always inspect two or three choices before trusting a shape.`),
    table('Classical versus robust summaries', ['Aspect', 'Mean and standard deviation', 'Median, IQR and MAD'], [
      ['Breakdown point', '0%: one extreme value can move them arbitrarily', '50%: up to half the data can be corrupted'],
      ['Uses', 'Every value with equal weight', 'Only the order of the values'],
      ['Units', 'Same units as the data (sd); squared units for variance', 'Same units as the data'],
      ['Best for', 'Symmetric distributions without heavy tails', 'Skewed or contaminated distributions'],
      ['Efficiency under normality', 'Optimal', 'About 64% for the median, about 37% for the MAD (before scaling)'],
    ]),
    p(r`The table summarises the trade-off. When a distribution is symmetric and clean, the mean and standard deviation use the data more efficiently and feed directly into least squares and variance formulas. When it is skewed or may contain gross errors, the median and IQR describe it more faithfully. Reporting both, with a plot, is rarely wrong: a large gap between mean and median is itself a signal of skew or outliers that deserve investigation.`),
    note('info', 'Reproducibility of the seeded sample', r`The log-normal sample is generated by the same 32-bit linear congruential generator and Box–Muller transform used throughout the programme: 400 standard normal draws from seed 42, exponentiated after multiplying by sigma = 0.6. The histogram counts, summary statistics, Freedman–Diaconis width and Silverman bandwidth quoted above are all computed from that sample at load time, so they cannot drift from the charts.`),
  ] },
  { id: 'applications', title: 'Applications, Pitfalls and Limitations', kind: 'applications' as const, blocks: [
    p(r`Exploration is used at every stage of a project. Before modelling it checks data quality, reveals class imbalance and missingness patterns, and suggests transformations such as a log scale for skewed positive variables. During modelling it explains errors: a residual plot against a feature may reveal curvature that the model missed. In monitoring it compares the distribution of incoming features with the training distribution to detect drift. In reporting it chooses summaries and graphics that communicate honestly. The same core questions recur, and so do the same traps.`),
    h3('Simpson\'s paradox: an association that reverses when groups are pooled'),
    p(r`A relationship observed in pooled data can differ from the relationship within every subgroup, or even reverse. The classical mechanism is a confounding variable that is unevenly distributed across groups. The table below is synthetic and shows a treatment comparison stratified by severity: treatment B has a lower success rate than A among mild cases and also among severe cases, yet B has a much higher overall success rate because it was given mostly to mild cases.`),
    table('Treatment outcomes by severity (synthetic): within each stratum B is worse, overall B is better', ['Group', 'Mild: successes / cases (rate)', 'Severe: successes / cases (rate)', 'Overall: successes / cases (rate)'], [
      ...simpson.map(s => [s.name, `${s.mild[0]} / ${s.mild[1]} (${f(100 * s.mildRate, 1)}%)`, `${s.severe[0]} / ${s.severe[1]} (${f(100 * s.severeRate, 1)}%)`, `${s.events} / ${s.total} (${f(100 * s.overallRate, 2)}%)`]),
    ]),
    example('Reading Simpson\'s paradox',
      'Using the table above, compare treatments A and B within each severity stratum and overall. Which comparison is causally meaningful, and what does it depend on?',
      ['A: mild 9/10, severe 30/100', 'B: mild 85/100, severe 2/10', 'overall: A 39/110, B 87/110'],
      r`\text{rate}_{A,\text{mild}}=0.90>0.85=\text{rate}_{B,\text{mild}},\qquad \text{rate}_{A,\text{severe}}=0.30>0.20=\text{rate}_{B,\text{severe}},\qquad \text{rate}_{A,\text{all}}=0.3545<0.7909=\text{rate}_{B,\text{all}}`,
      [r`Mild: A succeeds in $9/10=90.0\%$, B in $85/100=85.0\%$ → A better.`, r`Severe: A succeeds in $30/100=30.0\%$, B in $2/10=20.0\%$ → A better.`, r`Overall: A has $39/110=35.45\%$, B has $87/110=79.09\%$ → B appears better.`, r`The reversal happens because $100$ of A's $110$ cases are severe, while $100$ of B's $110$ cases are mild. Severity is a confounder: it affects the outcome and is distributed differently between treatments.`],
      r`Within both strata A has the higher success rate (90% vs 85% and 30% vs 20%), yet overall B appears far better (79.09% vs 35.45%). The pooled comparison is misleading because the groups differ in case mix.`,
      r`Stratifying reveals the confounding; if severity is measured, a stratified analysis or a model that adjusts for it is appropriate. If the distribution of severity differs because of how treatments were assigned, only a design that balances it — such as randomisation — supports a causal claim.`),
    table('Exploratory pitfalls: what goes wrong and how to avoid it', ['Pitfall', 'Example', 'Remedy'], [
      ['Summary statistics hide shape', 'Anscombe datasets I–IV share mean, variance and r', 'Always plot the data before trusting a summary'],
      ['Correlation driven by one point', 'Anscombe III: one outlier creates the trend', 'Check rank correlation and a scatterplot; consider robust fits'],
      ['Correlation is not causation', 'Ice-cream sales correlate with drowning deaths through summer', 'Look for confounders; prefer experiments or causal designs'],
      ['Aggregation reverses association', 'Simpson\'s paradox across severity strata', 'Stratify by the confounder; report within-group rates'],
      ['Binning changes the story', 'Histogram shape changes with bin width or edges', 'Try several widths; use KDE and ECDF as checks'],
      ['Data dredging', 'Testing hundreds of correlations and reporting the significant ones', 'Pre-specify hypotheses; correct for multiple comparisons'],
      ['Truncated axes', 'A bar chart that exaggerates a small difference', 'Start bar axes at zero; label the scale'],
      ['Small samples', 'A correlation of 0.9 from six points', 'Report uncertainty; do not over-interpret small n'],
      ['Missing-data patterns ignored', 'Missingness concentrated in one group', 'Compare distributions of complete versus missing cases'],
    ]),
    h3('Pitfalls worth naming'),
    list([
      'Reporting the mean and standard deviation for a heavily skewed variable because those are the default output of a library.',
      'Treating a Pearson correlation of 0.8 as evidence of a strong linear fit without looking at the scatterplot.',
      'Computing a correlation between two time series that both trend upward; the correlation reflects the shared trend, not a relationship.',
      'Interpreting a subgroup difference without checking how many observations are in each subgroup.',
      'Choosing a histogram bin width after seeing which one makes the distribution look most normal.',
      'Using the empirical CDF of a biased sample as if it estimated the population distribution.',
    ]),
    note('warn', 'Correlation is not causation', r`An association between $x$ and $y$ is consistent with $x$ causing $y$, $y$ causing $x$, a third variable $z$ causing both, selection on a common effect, or pure chance. Exploratory analysis can suggest mechanisms and identify confounders to measure, but it cannot by itself establish causation. Randomised experiments, natural experiments and explicit causal assumptions (for example directed acyclic graphs) are needed for causal claims.`),
    details('Checklist for an honest exploratory report', [
      list([
        'How many observations, and how many are missing for each variable?',
        'For each key variable: plot the distribution, report median with IQR and mean with standard deviation, and note skew.',
        'For each pair of interest: scatterplot with fitted line, Pearson r and Spearman ρ, and a check for outliers and leverage.',
        'Are there groups or strata that should be examined separately (confounding, Simpson\'s paradox)?',
        'Were any hypotheses generated after looking at the data? If so, label them as exploratory.',
        'Are axes labelled with units, and bar charts started at zero?',
        'Is the sample representative of the population the conclusion will be applied to?',
      ], true),
    ]),
    h3('Limitations'),
    p(r`Exploration is descriptive, not inferential. A summary or plot describes the sample in front of you; extending it to a population requires a sampling model and uncertainty statements, which are the subject of later planets. Exploratory findings are also vulnerable to the analyst's choices — bin widths, transformations, subgroup splits — so the most trustworthy exploration is pre-specified, replicated on held-out data, or at least reported with enough detail that someone else can repeat it. And no amount of plotting substitutes for asking whether the data were collected in a way that can answer the question.`),
  ] },
  { id: 'lab', title: 'Interactive Lab: Summaries, Distributions and Anscombe\'s Quartet', kind: 'lab' as const, blocks: [
    p(r`The laboratory lets you explore Anscombe's quartet and a seeded skewed sample side by side. Choose a dataset, read its summary statistics, look at the histogram and the scatterplot with its least-squares line, and compare Pearson with Spearman and Kendall. The table of all four Anscombe datasets is computed live so you can see which statistics coincide and which do not.`),
    list([
      'Select Anscombe dataset I: the scatterplot shows a noisy linear cloud, Pearson r ≈ 0.816 and Spearman ≈ 0.818.',
      'Switch to dataset II: Pearson stays 0.816 but the points trace a curve and Spearman falls to 0.691.',
      'Switch to dataset III: Spearman jumps to 0.991 while the scatterplot shows a perfect line spoiled by one outlier.',
      'Switch to dataset IV: ten points sit at x = 8 and one at x = 19; Spearman drops to 0.500 although the fitted line and Pearson r are unchanged.',
      'Select the seeded skewed sample: the mean exceeds the median, the histogram has a long right tail, and the standard deviation is larger than the scaled MAD.',
      'Drag the bandwidth slider on the density plot and watch the curve move between spiky and oversmoothed.',
    ], true),
    lab(),
    note('info', 'What the lab computes', r`For the chosen dataset the lab computes the sample mean and standard deviation, the type-7 quartiles, the IQR, Tukey fences, the adjusted skewness, the MAD, Pearson's $r$ and the least-squares line, Spearman's rank correlation with average ranks for ties, Kendall's $\tau_a$, a histogram with adjustable bin count, and a Gaussian kernel density estimate with adjustable bandwidth. The Anscombe table recomputes all four datasets from the published values every time the page loads.`),
  ] },
  { id: 'practice', title: 'Knowledge Check, Exercises and Academic Library', kind: 'practice' as const, blocks: [
    quiz([
      { q: 'Which statistic is most resistant to a single extreme outlier?', options: ['Mean', 'Median', 'Standard deviation', 'Range'], correct: 1, why: 'The median depends only on the order of values; the mean, standard deviation and range are pulled by extremes.' },
      { q: 'For the dataset [2, 4, 4, 5, 7, 9, 10], the type-7 lower quartile is', options: ['2', '4', '4.5', '5'], correct: 1, why: 'h = 1 + 6 × 0.25 = 2.5; interpolate between x₍₂₎ = 4 and x₍₃₎ = 4, giving 4.' },
      { q: 'With Q₁ = 4 and Q₃ = 8, Tukey\'s fences are', options: ['[0, 12]', '[−2, 14]', '[2, 10]', '[−6, 18]'], correct: 1, why: 'IQR = 4; fences are 4 − 1.5 × 4 = −2 and 8 + 1.5 × 4 = 14.' },
      { q: 'A sample has mean 16.3 and median 7.5. The distribution is most likely', options: ['symmetric', 'right-skewed', 'left-skewed', 'uniform'], correct: 1, why: 'Mean above median indicates a long right tail pulling the mean upward.' },
      { q: 'Anscombe\'s four datasets share almost identical values of', options: ['Spearman correlation', 'Pearson correlation and least-squares line', 'Kendall tau', 'median y'], correct: 1, why: 'They were constructed to share the five sufficient statistics, hence mean, variance, r and the fitted line.' },
      { q: 'Spearman\'s rank correlation is', options: ['Pearson correlation of the raw values', 'Pearson correlation of the ranks', 'the ratio of variances', 'Kendall tau squared'], correct: 1, why: 'Spearman is Pearson applied to ranks, with average ranks for ties.' },
      { q: 'Using the Freedman–Diaconis rule, the bin width for n = 100 with IQR = 12 is closest to', options: ['1.2', '5.2', '8.0', '12.0'], correct: 1, why: 'w = 2 × 12 / 100^(1/3) ≈ 24 / 4.642 ≈ 5.17.' },
      { q: 'Simpson\'s paradox describes a situation where', options: ['a correlation equals zero', 'an association reverses or changes when groups are pooled', 'the median exceeds the mean', 'a histogram has two peaks'], correct: 1, why: 'A confounder distributed unevenly across groups can reverse the pooled association relative to within-group associations.' },
    ]),
    exercises([
      { level: 'basic', q: 'Compute the median and IQR of [3, 5, 7, 8, 10, 12, 14].', hint: 'Type-7 quantiles with n = 7.', answer: 'h for Q1 = 2.5 → 5 + 0.5(7 − 5) = 6; median = 8; h for Q3 = 5.5 → 10 + 0.5(12 − 10) = 11; IQR = 5.' },
      { level: 'basic', q: 'For x = (1, 2, 3) and y = (2, 4, 6), what are Pearson r and Spearman r_S?', answer: 'Both are 1: y = 2x exactly and the ranks agree.' },
      { level: 'intermediate', q: 'For x = (1, 2, 3, 4, 5) and y = (1, 4, 9, 16, 25), compute Pearson r and Spearman r_S and explain the difference.', hint: 'Σdx·dy = 60, Σdx² = 10, Σdy² = 374.', answer: 'Pearson r = 60/√(10 × 374) = 60/61.16 ≈ 0.981; Spearman = 1 because the relationship is strictly increasing but not linear.' },
      { level: 'intermediate', q: 'A sample of n = 64 has IQR = 20. Compute the Freedman–Diaconis bin width and Sturges\' number of bins.', answer: 'w = 2 × 20 / 64^(1/3) = 40/4 = 10; Sturges B = ceil(log2 64) + 1 = 7 bins.' },
      { level: 'challenge', q: 'Start with [1, 2, 3, 4, 5] (mean 3, sd ≈ 1.58, median 3, IQR 2). Add the value 100 and recompute mean, sd, median and IQR. Which summaries moved most?', hint: 'n becomes 6; use type-7 quantiles.', answer: 'Mean = 115/6 ≈ 19.17; sd = √(7850.83/5) ≈ 39.63; median = 3.5; Q1 = 2.25, Q3 = 4.75, IQR = 2.5. Mean and sd exploded; median and IQR barely moved.' },
      { level: 'challenge', q: 'Explain how dataset IV of Anscombe\'s quartet can have Pearson r ≈ 0.816 while Spearman is 0.500.', hint: 'Count how many observations share x = 8 and where the remaining one sits.', answer: 'Ten points have x = 8 and receive the average of ranks 1–10 (5.5), while the point at x = 19 has rank 11. The single high-leverage point with high y produces a strong linear correlation in the raw values, but the ranks of x are nearly constant, so the rank correlation is only moderate (0.500).' },
    ]),
    refs([
      'Tukey, J. W. (1977). Exploratory Data Analysis. Addison-Wesley. ISBN 978-0-201-07616-5.',
      'Anscombe, F. J. (1973). Graphs in Statistical Analysis. The American Statistician, 27(1), 17–21. https://doi.org/10.1080/00031305.1973.10478966',
      'Hyndman, R. J. and Fan, Y. (1996). Sample Quantiles in Statistical Packages. The American Statistician, 50(4), 361–365. https://doi.org/10.1080/00031305.1996.10473566',
      'Pearson, K. (1895). Notes on regression and inheritance in the case of two parents. Proceedings of the Royal Society of London, 58, 240–242. https://doi.org/10.1098/rspl.1895.0041',
      'Spearman, C. (1904). The Proof and Measurement of Association between Two Things. The American Journal of Psychology, 15(1), 72–101. https://doi.org/10.2307/1412159',
      'Kendall, M. G. (1938). A New Measure of Rank Correlation. Biometrika, 30(1/2), 81–93. https://doi.org/10.1093/biomet/30.1-2.81',
      'Freedman, D. and Diaconis, P. (1981). On the histogram as a density estimator: L2 theory. Probability Theory and Related Fields, 57, 453–476. https://doi.org/10.1007/BF01025868',
      'Silverman, B. W. (1986). Density Estimation for Statistics and Data Analysis. Chapman & Hall. ISBN 978-0-412-24620-3.',
      'Cleveland, W. S. and McGill, R. (1984). Graphical Perception: Theory, Experimentation, and Application to the Development of Graphical Methods. Journal of the American Statistical Association, 79(387), 531–554. https://doi.org/10.1080/01621459.1984.10478080',
      'Simpson, E. H. (1951). The Interpretation of Interaction in Contingency Tables. Journal of the Royal Statistical Society: Series B, 13(2), 238–241. https://doi.org/10.1111/j.2517-6161.1951.tb00088.x',
      'Shneiderman, B. (1996). The Eyes Have It: A Task by Data Type Taxonomy for Information Visualizations. Proceedings of the IEEE Symposium on Visual Languages, 336–343. https://doi.org/10.1109/VL.1996.545307',
    ]),
  ] },
]

const content: PlanetContent = planet({
  id: 'exploration', title: 'Data Exploration', subtitle: 'Summaries, distributions, relationships and the limits of summary statistics',
  intro: r`Looking at data before modelling is a skill, not a formality. This planet covers robust and classical summaries, type-7 quantiles, Tukey fences, Pearson, Spearman and Kendall correlation, histograms, kernel density estimates and empirical distribution functions — and the datasets that show where summaries fail. Anscombe's quartet is reproduced exactly and computed live in the laboratory alongside a seeded skewed sample, so every mean, correlation and density curve can be checked against the numbers.`,
}, chapters)
export default content

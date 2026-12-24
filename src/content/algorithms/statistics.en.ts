import type { PlanetContent, Block } from '../types'
const r = String.raw
const p = (text: string): Block => ({ t: 'p', text })
const e = (label: string, tex: string): Block => ({ t: 'eq', label, tex })
const content: PlanetContent = { id: 'statistics', language: 'en', title: 'Statistics', subtitle: 'Estimation, sampling variation and confidence', intro: 'Learn about a population from a sample. This planet has worked examples and a chart, but no laboratory.', chapters: [
 { id: 'idea', title: 'Samples and estimators', kind: 'fundamentals', blocks: [
  p('Objectives: estimate a mean and variance and interpret an interval. Prerequisites: expectation and variance.'),
  p('A parameter describes the population; an estimator is a rule applied to a random sample. Its bias is $E[\\hat\\theta]-\\theta$. Sampling design matters: a large biased sample stays biased.') ] },
 { id: 'math', title: 'Mean, variance and intervals', kind: 'math', blocks: [
  p('For independent draws with mean μ and variance σ², the sample mean is unbiased with variance σ²/n.'),
  e('Sum of squares identity', r`\sum(x_i-\mu)^2=\sum(x_i-\bar x)^2+n(\bar x-\mu)^2`),
  p('Taking expectations gives $n\\sigma^2=E[\\sum(x_i-\\bar x)^2]+\\sigma^2$, so dividing by $n-1$ makes the variance estimator unbiased.'),
  e('Sample variance and t interval', r`s^2=\frac{1}{n-1}\sum(x_i-\bar x)^2,\qquad\bar x\pm t_{n-1,\,0.975}\frac{s}{\sqrt n}`),
  p('The t interval assumes independent, roughly normal data, or a large sample with well-behaved tails. A 95% procedure covers the true mean in 95% of repeated samples; it does not give one computed interval a 95% probability.') ] },
 { id: 'examples', title: 'Worked example', kind: 'concepts', blocks: [
  { t: 'example', title: 'Eight measurements', problem: 'Summarise 2,4,4,4,5,5,7,9 (illustrative data).', given: ['n = 8', 't with 7 degrees of freedom = 2.364624'], formula: r`\bar x\pm t\,s/\sqrt n`, steps: ['Mean = 40/8 = 5', 'Sum of squared deviations = 32', 's² = 32/7 = 4.571429, so s = 2.138090', 'Standard error = 0.755929', 'Half-width = 1.787488'], answer: '95% interval 3.212512 to 6.787488', interpretation: 'Dividing by 8 would give variance 4, which underestimates on average.' },
  { t: 'chart', chart: { title: 'Frequency of each value', xLabel: 'value', yLabel: 'count', caption: 'The eight observations.', yMin: 0, series: [{ name: 'count', kind: 'bar', pts: [[2, 1], [4, 3], [5, 2], [7, 1], [9, 1]] }] } } ] },
 { id: 'practice', title: 'Practice and references', kind: 'practice', blocks: [
  { t: 'quiz', items: [{ q: 'Quadrupling n changes the standard error by', options: ['one quarter', 'one half', 'no change'], correct: 1, why: 'It is proportional to 1 over the square root of n.' }] },
  { t: 'exercises', items: [{ level: 'intermediate', q: 'A p-value is 0.03. Is that the probability the null is true?', answer: 'No. It is computed assuming the null: the chance of a result at least as extreme.' }] },
  { t: 'refs', items: ['Wasserman, L. (2004). All of Statistics. Springer. https://doi.org/10.1007/978-0-387-21736-9', 'NIST/SEMATECH e-Handbook of Statistical Methods. https://www.itl.nist.gov/div898/handbook/'] } ] } ] }
export default content

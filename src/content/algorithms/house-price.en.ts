import type { PlanetContent, Block } from '../types'
const r = String.raw
const p = (text: string): Block => ({ t: 'p', text })
const e = (label: string, tex: string): Block => ({ t: 'eq', label, tex })
const lab = (text: string): PlanetContent['chapters'][number] => ({ id: 'lab', title: 'Laboratory (synthetic demonstration)', kind: 'lab', blocks: [p(text), { t: 'lab' }] })
const practice = (q: string, options: string[], correct: number, why: string, ex: string, answer: string, refs: string[]): PlanetContent['chapters'][number] => ({ id: 'practice', title: 'Practice and references', kind: 'practice', blocks: [{ t: 'quiz', items: [{ q, options, correct, why }] }, { t: 'exercises', items: [{ level: 'basic', q: ex, answer }] }, { t: 'refs', items: refs }] })
const content: PlanetContent = { id: 'house-price', language: 'en', title: 'House Price / Demand Estimator', subtitle: 'Regression for a continuous target', intro: 'Estimate a price from area, bedrooms and age. Demand forecasting over time is not covered.', chapters: [
 { id: 'idea', title: 'Intuition', kind: 'fundamentals', blocks: [
  p('Objectives: build and judge a price regression. Prerequisites: linear algebra and derivatives.'),
  p('Each feature adds to or subtracts from a baseline price, much as a buyer weighs size against age.') ] },
 { id: 'math', title: 'Model and assumptions', kind: 'math', blocks: [
  e('Model', r`y=w_0+w_1x_1+w_2x_2+w_3x_3+\varepsilon`),
  e('Least squares', r`\hat w=\arg\min_w\lVert y-Xw\rVert^2,\qquad X^{\top}X\hat w=X^{\top}y`),
  p('Assumptions: the mean is linear in the features, errors have mean zero and are independent, and feature columns are not collinear. Constant error variance and normality matter for the usual intervals.') ] },
 { id: 'examples', title: 'Worked example and visual', kind: 'concepts', blocks: [
  { t: 'example', title: 'One house', problem: 'w = (40, 1.2, 15, -0.8); area 100, 3 bedrooms, age 10.', given: ['prices in thousands'], formula: r`\hat y=w^{\top}x`, steps: ['40 + 1.2 × 100 = 160', '160 + 15 × 3 = 205', '205 - 0.8 × 10 = 197'], answer: '197 thousand', interpretation: 'These are the lab’s generating weights, without noise.' },
  { t: 'chart', chart: { title: 'Price against area', xLabel: 'area', yLabel: 'price', caption: 'Three bedrooms, age 10.', series: [{ name: 'model', pts: [[50, 137], [250, 377]] }] } } ] },
 { id: 'limits', title: 'Limitations and applications', kind: 'applications', blocks: [
  p('Location, condition and market shifts are missing. Extrapolation is risky, and a coefficient is not a causal effect. Past prices can encode unfair patterns. Regression supports screening, budgeting and demand studies with human review.') ] },
 lab('Change the house and the noise level. The data follow a linear rule, so results are optimistic.'),
 practice('Raising noise usually', ['lowers test RMSE', 'raises test RMSE', 'removes the intercept'], 1, 'Unpredictable variation cannot be fitted.', 'Add one bedroom: how much does the estimate change with w2 = 15?', '15 thousand, other features fixed.', ['James, G., Witten, D., Hastie, T. and Tibshirani, R. (2021). An Introduction to Statistical Learning, 2nd ed. https://www.statlearning.com', 'Rosen, S. (1974). Hedonic prices and implicit markets. Journal of Political Economy, 82(1), 34–55. https://doi.org/10.1086/260169']) ] }
export default content

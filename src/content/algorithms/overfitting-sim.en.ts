import { p, eq, def, list, example, quiz, exercises, refs, chart, r, planet } from './helpers'

export default planet({ id: 'overfitting-sim', title: 'Overfitting and Underfitting Simulator', subtitle: 'Balance bias against variance', intro: 'Balance bias against variance.' }, [
 { id: 'theory', title: 'Theory and mathematics', kind: 'math', blocks: [
  p(r`Objectives: separate bias, variance and noise and find the best shrinkage. Prerequisites: expectation and variance.`),
  def('Overfitting', r`Fitting sample noise, so that error on new data is worse although training fit is good. Underfitting misses real structure.`),
  p(r`Let $y=f+\varepsilon$ with mean-zero noise of variance $\sigma^2$, independent of the fitted $\hat f$. Add and subtract $E\hat f$ inside $E(y-\hat f)^2$; the cross terms vanish, leaving:`),
  eq('Bias-variance decomposition', r`E(y-\hat f)^2=(E\hat f-f)^2+\mathrm{Var}(\hat f)+\sigma^2`),
  p(r`The example shrinks a sample mean by $c$. Small $c$ underfits; large $c$ keeps more variance. In practice $f$ is unknown, so use validation data. Application: choosing model complexity.`),
 ] },
 { id: 'practice', title: 'Worked example and practice', kind: 'practice', blocks: [
  example('Shrunken mean', 'True mean 2, noise variance 4, n = 4, prediction c times the sample mean. Compare c = 1 and c = 0.8.', ['Var of sample mean = 1'], r`MSE=4(1-c)^2+c^2+4`, [r`$c=1$: $0+1+4=5$`, r`$c=0.8$: $0.16+0.64+4=4.8$`, r`Derivative $-8(1-c)+2c=0$ gives $c=0.8$`], 'c = 0.8 is best, MSE 4.8', 'A little bias lowers total error. The best c depends on the unknown mean.'),
  chart({ title: 'Error against shrinkage', xLabel: 'c', yLabel: 'expected squared error', caption: 'The minimum moves towards 1 as n grows.', params: [{ id: 'n', label: 'sample size', min: 1, max: 16, step: 1, init: 4 }], build: v => [{ name: 'MSE', pts: Array.from({ length: 11 }, (_, i): [number, number] => [i / 10, 4 * (1 - i / 10) ** 2 + (i / 10) ** 2 * 4 / v.n + 4]) }] }),
  quiz([{ q: 'Low training error with high validation error indicates what?', options: ['Overfitting', 'Underfitting', 'No noise', 'A perfect model'], correct: 0, why: 'The model does not generalise.' }, { q: 'Which term cannot be reduced by the model?', options: ['Noise variance', 'Bias', 'Estimator variance', 'All three'], correct: 0, why: 'Noise belongs to the data.' }]),
  exercises([{ level: 'intermediate', q: 'Find the expected error at c = 0.', answer: '4 + 4 = 8: all bias and noise, no estimator variance.' }]),
  refs(['James, G., Witten, D., Hastie, T., Tibshirani, R. and Taylor, J. (2023). An Introduction to Statistical Learning: with Applications in Python. Springer. https://www.statlearning.com/']),
 ] },
])

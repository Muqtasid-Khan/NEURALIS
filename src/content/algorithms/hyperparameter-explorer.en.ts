import { p, eq, def, list, example, quiz, exercises, refs, chart, r, planet } from './helpers'

export default planet({ id: 'hyperparameter-explorer', title: 'Hyperparameter Explorer', subtitle: 'See how the ridge penalty shrinks a weight', intro: 'See how the ridge penalty shrinks a weight.' }, [
 { id: 'theory', title: 'Theory and mathematics', kind: 'math', blocks: [
  p(r`Objectives: derive the one-weight ridge solution. Prerequisites: derivatives and Regularization.`),
  def('Ridge penalty', r`A term $\lambda w^2$ with $\lambda\ge0$, chosen before fitting.`),
  p(r`Minimise $J(w)=\sum(y_i-wx_i)^2+\lambda w^2$. Then $J'(w)=-2\sum x_iy_i+2w(\sum x_i^2+\lambda)=0$. The second derivative is positive if some $x_i$ is non-zero, so this is the minimum.`),
  eq('Ridge weight', r`w_\lambda=\frac{\sum x_iy_i}{\sum x_i^2+\lambda}`),
  p(r`Larger $\lambda$ lowers variance and adds bias. It has no universal best value; choose it by validation. Features should be on comparable scales.`),
 ] },
 { id: 'practice', title: 'Worked example and practice', kind: 'practice', blocks: [
  example('Three penalties', 'Given sum xy = 14 and sum x squared = 10.', ['lambda = 0, 4, 10'], r`w=14/(10+\lambda)`, [r`$14/10,\;14/14,\;14/20$`], '1.4, 1.0, 0.7', 'The weight shrinks towards zero without reaching it.'),
  chart({ title: 'Weight against penalty', xLabel: 'lambda', yLabel: 'w', caption: 'More informative data resists shrinkage.', params: [{ id: 's', label: 'sum of x squared', min: 5, max: 40, step: 5, init: 10 }], build: v => [{ name: 'w', pts: Array.from({ length: 11 }, (_, i): [number, number] => [2 * i, 1.4 * v.s / (v.s + 2 * i)]) }] }),
  quiz([{ q: 'What happens to the ridge weight as lambda grows?', options: ['It shrinks towards 0', 'It grows', 'It changes sign', 'It is unchanged'], correct: 0, why: 'The denominator grows.' }]),
  exercises([{ level: 'intermediate', q: 'Which lambda gives w = 0.5 here?', answer: '14/(10 + lambda) = 0.5, so lambda = 18.' }]),
  refs(['James, G., Witten, D., Hastie, T., Tibshirani, R. and Taylor, J. (2023). An Introduction to Statistical Learning: with Applications in Python. Springer. https://www.statlearning.com/']),
 ] },
])

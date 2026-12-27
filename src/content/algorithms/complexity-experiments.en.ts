import { p, eq, def, list, example, quiz, exercises, refs, chart, r, planet } from './helpers'

export default planet({ id: 'complexity-experiments', title: 'Model Complexity Experiments', subtitle: 'Watch training error fall as a model gains freedom', intro: 'Watch training error fall as a model gains freedom.' }, [
 { id: 'theory', title: 'Theory and mathematics', kind: 'math', blocks: [
  p(r`Objectives: fit nested polynomials and explain why training error cannot increase. Prerequisites: least squares.`),
  def('Nested models', r`A family where each larger model contains the smaller one, as with polynomial degree.`),
  p(r`Least squares takes the minimum over the allowed functions. A larger nested set includes every earlier candidate, so its minimum training error is no greater. This says nothing about error on new data.`),
  eq('Monotone training error', r`\mathcal H_0\subset\mathcal H_1\subset\mathcal H_2\Rightarrow SSE_0\ge SSE_1\ge SSE_2`),
  p(r`Choose the degree with validation data. Zero training error on three points with a quadratic is interpolation, not proof of a good model.`),
 ] },
 { id: 'practice', title: 'Worked example and practice', kind: 'practice', blocks: [
  example('Degrees 0, 1, 2', 'Fit (0,0), (1,1), (2,4).', ['three points'], r`SSE=\sum(y_i-\hat y_i)^2`, [r`Constant 5/3: $SSE=26/3$`, r`Line $-1/3+2x$: $SSE=2/3$`, r`$x^2$: $SSE=0$`], '8.67, 0.67, 0', 'Each added term lowers training error here.'),
  chart({ title: 'Choose the degree', xLabel: 'x', yLabel: 'y', caption: 'Degree 2 passes through all three points.', params: [{ id: 'd', label: 'degree', min: 0, max: 2, step: 1, init: 1 }], build: v => [{ name: 'data', kind: 'scatter', pts: [[0, 0], [1, 1], [2, 4]] }, { name: 'fit', pts: Array.from({ length: 9 }, (_, i): [number, number] => { const t = i / 4; return [t, v.d === 0 ? 5 / 3 : v.d === 1 ? 2 * t - 1 / 3 : t * t] }) }] }),
  quiz([{ q: 'Can training SSE rise when a nested model gets larger?', options: ['No, at the exact minimum', 'Yes, always', 'Only with noise', 'Only for lines'], correct: 0, why: 'The smaller solution is still available.' }]),
  exercises([{ level: 'intermediate', q: 'Predict at x = 3 with the line and the quadratic.', answer: '17/3 and 9: they diverge outside the data.' }]),
  refs(['James, G., Witten, D., Hastie, T., Tibshirani, R. and Taylor, J. (2023). An Introduction to Statistical Learning: with Applications in Python. Springer. https://www.statlearning.com/']),
 ] },
])

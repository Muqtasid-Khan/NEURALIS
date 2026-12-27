import { p, eq, def, example, quiz, exercises, refs, chart, r, planet } from './helpers'

export default planet({ id: 'sensitivity', title: 'Sensitivity Analysis', subtitle: 'Measure how much an output responds to each input', intro: 'Measure how much an output responds to each input.' }, [
 { id: 'theory', title: 'Theory and mathematics', kind: 'math', blocks: [
  def('Elasticity', r`The relative change in output per relative change in one input, for non-zero f.`),
  p(r`For differentiable f, a first-order Taylor expansion gives a linear approximation to output changes. Dividing by f puts inputs with different units on a common relative scale. Local sensitivity can miss interactions; sensitivity is not causation.`),
  eq('Elasticity', r`E_i=\frac{x_i}{f}\frac{\partial f}{\partial x_i}`),
 ] },
 { id: 'practice', title: 'Worked example and practice', kind: 'practice', blocks: [
  example('A product model', 'Analyse f = x²y at (2, 3).', ['f = 12'], r`E_i=x_if_{x_i}/f`, [r`f_x=2xy=12, f_y=x^2=4`, r`E_x=2, E_y=1`, r`A 1% rise in x gives 1.01^2-1=2.01%`], 'x has twice the relative effect of y', 'The linear estimate of 2% is close to the exact 2.01%.'),
  chart({ title: 'Response of x^a', xLabel: 'input change %', yLabel: 'output change %', caption: 'The slope at zero is the elasticity a.', params: [{ id: 'a', label: 'exponent a', min: 0.5, max: 3, step: 0.5, init: 2 }], build: v => [{ name: 'change', pts: Array.from({ length: 11 }, (_, i): [number, number] => [10*i-50, ((1+(10*i-50)/100)**v.a-1)*100]) }] }),
  quiz([{ q: 'What is the elasticity of f = 5x³ with respect to x?', options: ['3','5','15','1'], correct: 0, why: 'For a power law it equals the exponent.' }]),
  exercises([{ level: 'basic', q: 'For f = 4x + y at (1, 6), find both elasticities.', answer: 'f = 10, so E_x = 0.4 and E_y = 0.6.' }]),
  refs(['Saltelli, A., Ratto, M., Andres, T., Campolongo, F., Cariboni, J., Gatelli, D., Saisana, M. and Tarantola, S. (2008). Global Sensitivity Analysis: The Primer. Wiley. https://doi.org/10.1002/9780470725184']),
 ] },
])

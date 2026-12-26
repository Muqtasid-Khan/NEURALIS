import type { PlanetContent, Block } from '../types'
const r = String.raw
const p = (text: string): Block => ({ t: 'p', text })
const e = (label: string, tex: string): Block => ({ t: 'eq', label, tex })
const xs = Array.from({ length: 41 }, (_, i) => -1 + i / 10)
const content: PlanetContent = { id: 'calculus', language: 'en', title: 'Differential Calculus', subtitle: 'Derivatives, gradients and Jacobians', intro: 'How outputs respond to small changes in inputs. This planet has worked examples and a chart, but no laboratory.', chapters: [
 { id: 'idea', title: 'The derivative', kind: 'fundamentals', blocks: [
  p('Objectives: differentiate, form gradients and apply the chain rule. Prerequisites: functions, limits and vectors.'),
  e('Definition', r`f'(a)=\lim_{h\to0}\frac{f(a+h)-f(a)}{h}`),
  p('It is the slope of the tangent, giving the approximation $f(a+h)\\approx f(a)+f\'(a)h$. For $f(x)=x^2$ the quotient is $2a+h$, so the limit is $2a$. A function such as the absolute value has no derivative at its corner.') ] },
 { id: 'math', title: 'Gradients, Jacobians and chain rule', kind: 'math', blocks: [
  p('For a differentiable function of several variables the gradient collects the partial derivatives. The directional derivative along a unit vector u is $\\nabla f^{\\top}u$. By Cauchy-Schwarz it is largest when u points along the gradient, so the negative gradient is the steepest descent direction.'),
  e('Gradient and Jacobian', r`\nabla f=\Big(\tfrac{\partial f}{\partial x_1},\dots,\tfrac{\partial f}{\partial x_n}\Big)^{\top},\qquad J_{ij}=\frac{\partial F_i}{\partial x_j}`),
  e('Chain rule', r`J_{g\circ F}(x)=J_g(F(x))\,J_F(x)`),
  p('Backpropagation applies this rule from the output backwards, reusing intermediate derivatives.') ] },
 { id: 'examples', title: 'Worked examples', kind: 'concepts', blocks: [
  { t: 'example', title: 'Gradient and direction', problem: 'For f = x² + 3xy at (1,2), find the rate along (3,4).', given: ['unit direction (0.6, 0.8)'], formula: r`D_uf=\nabla f^{\top}u`, steps: ['Gradient is (2x + 3y, 3x) = (8, 3)', '8 × 0.6 + 3 × 0.8 = 7.2'], answer: '7.2', interpretation: 'The direction must be a unit vector.' },
  { t: 'example', title: 'Chain rule on a loss', problem: 'Differentiate L = (wx - y)² at w = 1.', given: ['x = 2, y = 3'], formula: r`dL/dw=2(wx-y)x`, steps: ['Residual is -1', '2 × (-1) × 2 = -4'], answer: '-4', interpretation: 'Increasing w slightly lowers the loss.' },
  { t: 'chart', chart: { title: 'Function and tangent', xLabel: 'x', yLabel: 'y', caption: 'The tangent 2x - 1 touches x squared at x = 1.', series: [{ name: 'x squared', pts: xs.map((x): [number, number] => [x, x * x]) }, { name: 'tangent', pts: xs.map((x): [number, number] => [x, 2 * x - 1]), dashed: true }] } } ] },
 { id: 'practice', title: 'Practice and references', kind: 'practice', blocks: [
  { t: 'quiz', items: [{ q: 'The negative gradient gives', options: ['the global minimum', 'the local steepest descent direction', 'a level curve'], correct: 1, why: 'It is a local first-order statement.' }] },
  { t: 'exercises', items: [{ level: 'intermediate', q: 'Jacobian of (xy, x + y) at (2,3)?', answer: 'Rows (3, 2) and (1, 1).' }] },
  { t: 'refs', items: ['Deisenroth, M. P., Faisal, A. A. and Ong, C. S. (2020). Mathematics for Machine Learning, chapter 5. https://mml-book.github.io', 'Baydin, A. G., Pearlmutter, B. A., Radul, A. A. and Siskind, J. M. (2018). Automatic differentiation in machine learning: a survey. Journal of Machine Learning Research, 18(153), 1–43.'] } ] } ] }
export default content

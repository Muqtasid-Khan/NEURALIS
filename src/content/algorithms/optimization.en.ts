import type { PlanetContent, Block } from '../types'
const r = String.raw
const p = (text: string): Block => ({ t: 'p', text })
const e = (label: string, tex: string): Block => ({ t: 'eq', label, tex })
const path = (eta: number) => Array.from({ length: 11 }, (_, k): [number, number] => [k, 3 - 3 * (1 - 2 * eta) ** k])
const content: PlanetContent = { id: 'optimization', language: 'en', title: 'Optimization', subtitle: 'Objectives, constraints and convergence', intro: 'Find parameters that make an objective small. This planet has worked examples and a chart, but no laboratory.', chapters: [
 { id: 'idea', title: 'Minima and convexity', kind: 'fundamentals', blocks: [
  p('Objectives: run gradient descent, choose a step size and solve an equality-constrained problem. Prerequisite: gradients.'),
  p('A differentiable unconstrained local minimum has $\\nabla f=0$, but so can a maximum or saddle. For a convex function every local minimum is global.'),
  e('Convexity', r`f(tx+(1-t)y)\le tf(x)+(1-t)f(y),\quad 0\le t\le1`) ] },
 { id: 'math', title: 'Gradient descent and constraints', kind: 'math', blocks: [
  p('If the gradient is L-Lipschitz, a second-order upper bound at the point $x-\\eta\\nabla f(x)$ gives the descent inequality.'),
  e('Descent lemma step', r`f(x-\eta\nabla f(x))\le f(x)-\eta\left(1-\tfrac{L\eta}{2}\right)\lVert\nabla f(x)\rVert^2`),
  p('So $0<\\eta<2/L$ lowers f whenever the gradient is non-zero. If f is also convex, has a minimiser and $\\eta\\le1/L$, the error falls at least like 1/k. Stochastic gradients use a sample of the data and need not decrease at every step.'),
  e('Lagrange condition for h(x) = 0', r`\nabla f(x^*)=\lambda\nabla h(x^*),\qquad h(x^*)=0`),
  p('This is a necessary condition when the constraint gradient is non-zero. Inequality constraints lead to the KKT conditions.') ] },
 { id: 'examples', title: 'Worked examples', kind: 'concepts', blocks: [
  { t: 'example', title: 'Two descent steps', problem: 'Minimise (x - 3)² from x = 0.', given: ['step size 0.1'], formula: r`x_{k+1}=x_k-\eta\,2(x_k-3)`, steps: ['x1 = 0 - 0.1 × (-6) = 0.6', 'x2 = 0.6 - 0.1 × (-4.8) = 1.08', 'The error is multiplied by 0.8 each step'], answer: 'x2 = 1.08', interpretation: 'Here L = 2, so steps above 1 diverge.' },
  { t: 'chart', chart: { title: 'Effect of step size', xLabel: 'iteration', yLabel: 'x', caption: '0.1 approaches steadily; 0.9 oscillates and converges; 1.05 diverges.', series: [0.1, 0.9, 1.05].map(eta => ({ name: 'step ' + eta, pts: path(eta) })) } },
  { t: 'example', title: 'A constraint', problem: 'Minimise x² + y² subject to x + y = 2.', given: ['one equality constraint'], formula: r`(2x,2y)=\lambda(1,1)`, steps: ['So x = y', 'x + y = 2 gives x = y = 1 and λ = 2'], answer: '(1,1), value 2', interpretation: 'The convex objective makes this the global minimum.' } ] },
 { id: 'practice', title: 'Practice and references', kind: 'practice', blocks: [
  { t: 'quiz', items: [{ q: 'A zero gradient guarantees', options: ['a global minimum', 'a stationary point', 'convexity'], correct: 1, why: 'It may be a saddle or maximum.' }] },
  { t: 'exercises', items: [{ level: 'basic', q: 'With step 0.5, where is x1 in the example?', answer: '3, the minimiser.' }] },
  { t: 'refs', items: ['Boyd, S. and Vandenberghe, L. (2004). Convex Optimization. Cambridge University Press. https://web.stanford.edu/~boyd/cvxbook/', 'Nocedal, J. and Wright, S. J. (2006). Numerical Optimization, 2nd ed. Springer. https://doi.org/10.1007/978-0-387-40065-5'] } ] } ] }
export default content

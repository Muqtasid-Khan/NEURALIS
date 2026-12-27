import { p, eq, def, list, example, quiz, exercises, refs, chart, r, planet } from './helpers'

export default planet({ id: 'learning-rate', title: 'Learning Rate Experiments', subtitle: 'Stability and speed of gradient descent', intro: 'Why one step size converges, another oscillates and a third diverges.' }, [

 { id: 'theory', title: 'Theory and mathematics', kind: 'math', blocks: [
  p(r`Objectives: derive the stability condition for gradient descent and find the best constant step on a quadratic. Prerequisites: derivatives, eigenvalues and Gradient Descent.`),
  def('Learning rate', r`The factor $\eta>0$ in $w_{k+1}=w_k-\eta\nabla f(w_k)$.`),
  p(r`Derivation. For $f(w)=\tfrac12\lambda w^2$ with $\lambda>0$, $f'(w)=\lambda w$, so`),
  eq('Recursion', r`w_{k+1}=(1-\eta\lambda)w_k\;\Rightarrow\;w_k=(1-\eta\lambda)^k w_0`),
  p(r`It converges for every $w_0$ iff $|1-\eta\lambda|<1$, that is $0<\eta<2/\lambda$. The iterates keep one sign for $\eta<1/\lambda$ and alternate for $\eta>1/\lambda$. For a quadratic with Hessian eigenvalues in $[\mu,L]$, $\mu>0$, each eigendirection follows this rule, and minimising the worst factor gives`),
  eq('Best constant step', r`\eta^*=\frac{2}{\mu+L},\qquad \rho^*=\frac{\kappa-1}{\kappa+1},\quad \kappa=L/\mu`),
  p(r`These exact results are for quadratics. For non-convex losses they are only a local guide.`),
 ] },
 { id: 'practice', title: 'Worked example and practice', kind: 'practice', blocks: [
  example('Three steps', 'Minimise f(w) = 2w² from w0 = 1.', ['λ = 4', 'η = 0.1'], r`w_k=(1-\eta\lambda)^k w_0`, [r`Factor $=1-0.4=0.6$`, r`$w_1=0.6,\;w_2=0.36,\;w_3=0.216$`, r`$f(w_3)=2(0.216)^2=0.093312$`], 'w3 = 0.216', 'With η = 0.6 the factor is −1.4, so the same problem diverges.'),
  chart({ title: 'Iterates on f(w) = 2w²', xLabel: 'iteration k', yLabel: 'w_k', caption: 'Stable only below η = 0.5.', params: [{ id: 'eta', label: 'learning rate', min: 0.05, max: 0.55, step: 0.05, init: 0.1 }], build: v => [{ name: 'w_k', pts: Array.from({ length: 11 }, (_, k): [number, number] => [k, (1 - 4 * v.eta) ** k]) }] }),
  list(['Assuming a smaller step is always better: it can be far too slow.', 'Keeping the same step after rescaling features.', 'Blaming the model when the loss diverges because the step is too large.']),
  p(r`Revision: stable iff $0<\eta<2/L$ on a quadratic; poor conditioning slows descent. Next: Initialization Experiments.`),
  quiz([{ q: 'For f(w) = 2w², which step size diverges?', options: ['0.6', '0.1', '0.25', '0.4'], correct: 0, why: 'The bound is 2/4 = 0.5.' }, { q: 'What does η = 1/λ do on a one-dimensional quadratic?', options: ['Reaches the minimum in one step', 'Alternates for ever', 'Diverges', 'Stays at the start'], correct: 0, why: 'The factor 1 − ηλ is zero.' }]),
  exercises([{ level: 'intermediate', q: 'For μ = 1 and L = 4, find the best constant step and its contraction factor.', answer: 'η = 2/5 = 0.4 and ρ = 3/5 = 0.6.' }]),
  refs(['S. Boyd and L. Vandenberghe, Convex Optimization, Cambridge University Press, 2004, chapter 9.']),
 ] },
])

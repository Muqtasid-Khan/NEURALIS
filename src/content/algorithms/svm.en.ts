import type { PlanetContent, Block } from '../types'
const r = String.raw
const p = (text: string): Block => ({ t: 'p', text })
const h = (text: string): Block => ({ t: 'h3', text })
const e = (label: string, tex: string): Block => ({ t: 'eq', label, tex })
const l = (...items: string[]): Block => ({ t: 'list', items })
const content: PlanetContent = { id: 'svm', language: 'en', title: 'Support Vector Machines', subtitle: 'Maximum margins, duality and kernels', intro: 'Build a classifier from a geometric idea, derive its dual and connect it to the SMO solver in the laboratory.', chapters: [
 { id: 'geometry', title: 'Margins and soft margins', kind: 'fundamentals', blocks: [
  p('Objectives: state the primal and dual problems, interpret C and kernels, and compute a small solution. Prerequisites: vectors, inner products and constrained optimisation.'),
  p('Labels are $y_i\\in\\{-1,+1\\}$. The hyperplane $w^{\\top}x+b=0$ separates the classes. Scaling so that the closest points satisfy $y_i(w^{\\top}x_i+b)=1$ gives a margin width of $2/\\lVert w\\rVert$ for a linear kernel. A hard margin requires every point to satisfy this and fails on non-separable data.'),
  e('Soft-margin primal', r`\min_{w,b,\xi}\ \tfrac12\lVert w\rVert^2+C\sum_i\xi_i\quad\text{s.t.}\quad y_i(w^{\top}\phi(x_i)+b)\ge1-\xi_i,\ \ \xi_i\ge0`),
  p('A slack $\\xi_i$ between 0 and 1 is inside the margin but correct; above 1 is misclassified. Large C penalises violations heavily and may overfit; small C tolerates them and may underfit.') ] },
 { id: 'dual', title: 'Lagrangian, dual and KKT', kind: 'math', blocks: [
  e('Lagrangian with multipliers α and μ', r`\mathcal L=\tfrac12\lVert w\rVert^2+C\sum_i\xi_i-\sum_i\alpha_i\left[y_i(w^{\top}\phi(x_i)+b)-1+\xi_i\right]-\sum_i\mu_i\xi_i`),
  p('Setting derivatives to zero gives $w=\\sum_i\\alpha_iy_i\\phi(x_i)$, $\\sum_i\\alpha_iy_i=0$ and $\\alpha_i+\\mu_i=C$. Substituting these removes w, b and the slacks.'),
  e('Dual', r`\max_{\alpha}\ \sum_i\alpha_i-\tfrac12\sum_{i,j}\alpha_i\alpha_jy_iy_jK(x_i,x_j),\quad 0\le\alpha_i\le C,\ \sum_i\alpha_iy_i=0`),
  e('Decision function', r`f(x)=\sum_i\alpha_iy_iK(x_i,x)+b,\qquad \hat y=\operatorname{sign}f(x)`),
  l('KKT: $\\alpha_i=0$ implies $y_if(x_i)\\ge1$.', 'If $0<\\alpha_i<C$ then $y_if(x_i)=1$.', 'If $\\alpha_i=C$ then $y_if(x_i)\\le1$. Points with $\\alpha_i>0$ are the support vectors.') ] },
 { id: 'kernels', title: 'Kernels and SMO', kind: 'advanced', blocks: [
  p('A kernel computes $K(a,b)=\\phi(a)^{\\top}\\phi(b)$ without building $\\phi$. The margin $2/\\lVert w\\rVert$ is measured in feature space; a curved boundary has no equally simple constant-width band in input space.'),
  e('Kernels in this project', r`K_{lin}=a^{\top}b,\quad K_{poly}=(\gamma a^{\top}b+1)^2,\quad K_{rbf}=e^{-\gamma\lVert a-b\rVert^2}`),
  p('Large gamma makes RBF influence very local, which can overfit; small gamma gives smoother boundaries and can underfit.'),
  p('SMO changes two multipliers at a time, the smallest move that keeps $\\sum_i\\alpha_iy_i=0$. This code picks the maximal violating pair and stops when the KKT gap is below a tolerance or at the iteration limit.'),
  p('For model selection, fit each candidate kernel on training data only, choose the kernel with the highest validation accuracy (breaking ties in a fixed order), then report test metrics once for that selected kernel.'),
  { t: 'code', lang: 'text', code: 'alpha = 0\nrepeat:\n  choose the pair (i, j) that most violates KKT\n  if violation < tolerance: stop\n  optimise alpha_i, alpha_j and clip to [0, C]\ncompute b from free support vectors', caption: 'This implementation stores the full n by n kernel matrix, so memory grows as n².' } ] },
 { id: 'example', title: 'Worked example and use', kind: 'applications', blocks: [
  { t: 'example', title: 'Three points', problem: 'Find the linear hard-margin solution.', given: ['(1,1) and (2,2) have label +1', '(-1,-1) has label -1'], formula: r`w=\sum_i\alpha_iy_ix_i`, steps: ['The closest opposite points are (1,1) and (-1,-1), with equal multipliers a', 'w = 2a(1,1); the condition f(1,1) = 1 with b = 0 gives 4a = 1', 'a = 0.25 and w = (0.5, 0.5)', 'f(2,2) = 2 ≥ 1, so its multiplier is 0', 'Primal and dual values are both 0.25'], answer: 'w = (0.5, 0.5), b = 0, margin width 2.828427', interpretation: 'Only two of the three points determine the boundary.' },
  p('Scale features using training data only, and choose C, gamma and kernel by validation, not on the test set. SVMs suit medium-sized problems such as text or bioinformatics data; they train slowly on very large sets and do not give probabilities directly.') ] },
 { id: 'lab', title: 'Laboratory (synthetic data)', kind: 'lab', blocks: [ p('The lab uses seeded synthetic blobs or circles split 60/20/20 into training, validation and test sets. Each candidate kernel (linear, polynomial and RBF) is fitted on training data only and ranked by validation accuracy; ties keep the order linear, polynomial, RBF. Final test accuracy, precision, recall and confusion counts are reported only for the validation-selected kernel, so switching the viewed kernel changes the plotted boundary and support vectors but not the final test result. The lab does not scale features or cross-validate.'), { t: 'lab' } ] },
 { id: 'practice', title: 'Practice and references', kind: 'practice', blocks: [
  { t: 'quiz', items: [{ q: 'Which points define the fitted boundary?', options: ['All points equally', 'Points with positive alpha', 'Only misclassified points'], correct: 1, why: 'Only terms with positive alpha appear in f.' }] },
  { t: 'exercises', items: [{ level: 'basic', q: 'Evaluate f at (0.5, 1) in the example.', answer: '0.5×0.5 + 0.5×1 = 0.75, so the class is +1.' }, { level: 'intermediate', q: 'What does alpha = C indicate?', answer: 'The point is on or inside the margin, possibly misclassified.' }] },
  { t: 'refs', items: ['Cortes, C. and Vapnik, V. (1995). Support-vector networks. Machine Learning, 20, 273–297. https://doi.org/10.1007/BF00994018', 'Platt, J. (1998). Sequential Minimal Optimization. Microsoft Research Technical Report MSR-TR-98-14.'] } ] } ] }
export default content

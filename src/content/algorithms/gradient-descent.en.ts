import { p, h3, eq, def, note, list, table, example, code, quiz, exercises, refs, lab, chart, r, planet } from './helpers'
import type { PlanetContent } from '../types'

/** f(x) = 1/2 (x^T H x) + c^T x with H = [[1.02, 0.98], [0.98, 1.02]] (eigenvalues 2 and 0.04, condition number 50), c = (-2.82, -3.18); minimum (-3, 6), f* = -5.31. */
const H: [[number, number], [number, number]] = [[1.02, 0.98], [0.98, 1.02]]
const c = [-2.82, -3.18]
const F_STAR = -5.31
const f2 = (x: number, y: number) => 0.5 * (H[0][0] * x * x + 2 * H[0][1] * x * y + H[1][1] * y * y) + c[0] * x + c[1] * y
const g2 = (x: number, y: number): [number, number] => [H[0][0] * x + H[0][1] * y + c[0], H[0][1] * x + H[1][1] * y + c[1]]
/** constant-step gradient descent from (−4, 4), optimal eta = 2/(L+mu) = 0.9804 */
const etaOpt = 2 / (2 + 0.04)
function gdTrace(eta: number, steps: number, x0 = -4, y0 = 4): { x: number; y: number; f: number }[] {
  let x = x0, y = y0; const out = [{ x, y, f: f2(x, y) }]
  for (let k = 0; k < steps; k++) { const g = g2(x, y); x -= eta * g[0]; y -= eta * g[1]; out.push({ x, y, f: f2(x, y) }) }
  return out
}
const gdOpt = gdTrace(etaOpt, 60)
const gdFast = gdTrace(0.5, 60)
const gdDiverge = gdTrace(2.2, 12)
const momentum = (() => { let x = -4, y = 4, vx = 0, vy = 0; const out = [{ x, y, f: f2(x, y) }]; for (let k = 0; k < 60; k++) { const g = g2(x, y); vx = 0.5 * vx - etaOpt * g[0]; vy = 0.5 * vy - etaOpt * g[1]; x += vx; y += vy; out.push({ x, y, f: f2(x, y) }) } return out })()

const chapters = [
  { id: 'foundations', title: 'Descent on a Surface', kind: 'fundamentals' as const, blocks: [
    p(r`Gradient descent is the workhorse of machine-learning optimisation. It starts from an initial parameter vector $\theta_0$, computes the local gradient of the objective and moves a small step in the opposite direction, repeating until the gradient is small. The gradient points in the direction of steepest increase of the loss, so its negative is the direction of steepest decrease in a neighbourhood of the current point.`),
    def('Gradient and directional derivative', r`For a differentiable function $f:\mathbb R^d\to\mathbb R$ the gradient $\nabla f(\theta)$ is the vector of partial derivatives. The directional derivative along a unit vector $u$ is $\nabla f(\theta)^{\top}u$, and for $u=-\nabla f/\lVert\nabla f\rVert$ the rate of decrease is $\lVert\nabla f(\theta)\rVert$.`),
    p(r`The core iteration is a first-order method: it uses only function values and gradients, never the Hessian. Therefore a step is cheap even with millions of parameters, but the step size and conditioning determine how many iterations are needed.`),
    eq('Gradient descent update', r`\theta_{k+1}=\theta_k-\eta\,\nabla f(\theta_k),\qquad \eta>0\ \text{the learning rate or step size}`),
    p(r`For the squared-error risk of a linear model, $f(w)=\frac1n\lVert Xw-y\rVert^2$, the gradient is $\frac2nX^{\top}(Xw-y)$ and the update is explicit; the same update rule with the chain rule covers neural networks through backpropagation. Stochastic gradient descent (SGD) replaces the full gradient with an unbiased estimate from a mini-batch, trading exactness for many cheap steps.`),
    note('info', 'Two convergence questions', r`Does the method converge, and how fast? Both answers for smooth convex problems depend on two constants: the Lipschitz constant $L$ of the gradient (the largest curvature) which bounds the stable step size, and the strong convexity $\mu$ (the smallest curvature) which measures how steep the valley is. Their ratio is the condition number $\kappa=L/\mu$.`),
  ] },
  { id: 'convex', title: 'Constrained and Unconstrained Convexity: Convergence Theorems', kind: 'math' as const, blocks: [
    def('L-smooth and μ-strongly convex', r`A function $f$ is $L$-smooth if $\lVert\nabla f(x)-\nabla f(y)\rVert\le L\lVert x-y\rVert$ for all $x,y$; it is $\mu$-strongly convex if $f(y)\ge f(x)+\nabla f(x)^{\top}(y-x)+\frac\mu2\lVert y-x\rVert^2$. For a twice-differentiable function these mean $\mu I\preceq\nabla^2f(\theta)\preceq L I$.`),
    eq('Descent lemma and one-step progress', r`f(\theta_{k+1})\le f(\theta_k)-\eta\big(1-\tfrac{L\eta}{2}\big)\lVert\nabla f(\theta_k)\rVert^2\quad(0<\eta<2/L)`),
    note('proof', 'Descent lemma via Taylor', r`By the fundamental theorem of calculus, $f(\theta-\eta g)=f(\theta)-\eta g^{\top}\int_0^1\nabla f(\theta-t\eta g)\,dt$. Since $\lVert\nabla f(\theta-t\eta g)-\nabla f(\theta)\rVert\le L t\eta\lVert g\rVert$, Cauchy-Schwarz gives $f(\theta_{k+1})\le f(\theta_k)-\eta\lVert g\rVert^2+\frac{L\eta^2}2\lVert g\rVert^2$ with $g=\nabla f(\theta_k)$. This decreases whenever $0<\eta<2/L$; an excess step overshoots the valley.`),
    eq('Rates on quadratics and for strongly convex problems', r`\text{quadratic: } f(\theta_k)-f(\theta^*)\le\Big(\frac{\kappa-1}{\kappa+1}\Big)^{2k}\big(f(\theta_0)-f(\theta^*)\big),\qquad \text{gradient norm: } \lVert\nabla f(\theta_k)\rVert\le\Big(\frac{\kappa-1}{\kappa+1}\Big)^{k}\lVert\nabla f(\theta_0)\rVert`),
    p(r`The constant $\kappa=L/\mu$ is the condition number of the problem. For the quadratic $f(\theta)=\frac12\theta^{\top}H\theta+c^{\top}\theta$ with optimal constant step $\eta=2/(L+\mu)$, diagonalising $H$ separates the iteration into one-dimensional descents; each eigen-direction contracts by $|\frac{\kappa-1}{\kappa+1}|$ at worst, and the optimum is reached at $f'=H\theta+c=0$. For general smooth convex functions the rate is $O(1/k)$ in function value, and $O(\rho^k)$ with $\rho=(1-\mu/L)$ for strongly convex functions; the $O(1/k)$ bound cannot be improved by any first-order method.`),
    eq('Quadratic closed form', r`f(\theta)=\tfrac12\theta^{\top}H\theta+c^{\top}\theta,\qquad \theta^*=-H^{-1}c,\qquad \nabla f(\theta)=H\theta+c`),
    example('One gradient-descent step on a two-parameter quadratic',
      r`For $f(x,y)=\tfrac12(8x^2+6xy+8y^2)-( 2x+1y)$ compute the gradient at $(0,0)$, one step with $\eta=0.05$, the Hessian eigenvalues and the optimal step size.`,
      ['H = [[8, 3], [3, 8]], c = (−2, −1)'],
      r`\nabla f=\begin{pmatrix}8x+3y-2\\3x+8y-1\end{pmatrix},\qquad \lambda_{1,2}=8\pm3=11,\,5`,
      ['At (0,0): ∇f = (−2, −1).', 'Step: (0,0) − 0.05(−2,−1) = (0.1, 0.05).', r`Hessian eigenvalues $11$ and $5$: $L=11$, $\mu=5$.`, r`Optimal constant step $\eta=2/(L+\mu)=2/16=0.125$; the stability limit is $2/L=0.1818$.`, 'Minimum: θ* = −H⁻¹c = (8(2) − 3(1), −3(2)+8(1))/55 = (13/55, 2/55) ≈ (0.2364, 0.0364).'],
      r`One step gives $(0.1, 0.05)$; $L=11$, $\mu=5$, $\kappa=2.2$; the optimal constant step is 0.125 and the worst-case contraction per step is $(κ−1)/(κ+1)=0.375$.`,
      r`The optimum is at $(0.236, 0.036)$; the step of 0.05 is conservative (smaller than the optimal 0.125), so convergence is slower but guaranteed.`),
    table('Step-size regimes for an L-smooth convex objective', ['Step size η', 'Behaviour', 'Reason'], [
      ['$0<\\eta<1/L$', 'Monotone, conservative decrease', 'Contraction factor 1 − ηL positive'],
      ['$\\eta=1/L$', 'Descent lemma tight for smooth quadratics', 'Second-order term just balanced'],
      ['$1/L<\\eta<2/L$', 'Decrease continues, may oscillate in the valley', 'Inequality holds with negative 1 − ηL'],
      ['$\\eta=2/L$', 'Each-step decrease is zero in the worst direction', 'Overshoot to the mirror point'],
      ['$\\eta>2/L$', 'Can diverge', 'Growth factor exceeds 1 along the steepest eigenvalue'],
    ]),
  ] },
  { id: 'improvements', title: 'Accelerating Descent: Momentum, Line Search and Newton Steps', kind: 'concepts' as const, blocks: [
    h3('Momentum'),
    eq('Heavy-ball momentum', r`v_{k+1}=\beta v_k-\eta\nabla f(\theta_k),\qquad \theta_{k+1}=\theta_k+v_{k+1}`),
    p(r`Momentum accumulates a velocity in directions of consistent gradient and cancels oscillation across narrow valleys. For a quadratic with condition number $\kappa$ it reduces the iteration count from $O(\kappa\log(1/\varepsilon))$ toward $O(\sqrt{\kappa}\log(1/\varepsilon))$ when $\beta$ is tuned near $(\sqrt\kappa-1)/(\sqrt\kappa+1)$; this is the basis of Nesterov's accelerated gradient method, which attains the $O(1/k^2)$ rate that is optimal for first-order methods in function value.`),
    h3('Exact line search'),
    p(r`Instead of fixing $\eta$, choose the step that minimises $f$ along the current ray. For a quadratic, $\phi(\alpha)=f(\theta+\alpha d)$ is a parabola in $\alpha$ and its minimiser is available in closed form:`),
    eq('Exact line-search step', r`\alpha^*=-\frac{\nabla f(\theta)^{\top}d}{d^{\top}Hd},\qquad f(\theta+\alpha d)=f(\theta)+\alpha\nabla f(\theta)^{\top}d+\tfrac{\alpha^2}{2}d^{\top}Hd`),
    p(r`For $d=-\nabla f(\theta)$ and an isotropic Hessian $H=LI$, $\alpha^*=1/L$ and one step reaches the minimum. For the ill-conditioned valley the steepest-descent direction is not the direction to the minimum, so line search alone only removes the oscillation at each iteration; the zig-zag persists at a slower rate. In practice exact line search is expensive for non-quadratic objectives and inexact conditions (Armijo, Wolfe) are used.`),
    h3('Newton and quasi-Newton'),
    p(r`Newton's method uses the curvature: $\theta_{k+1}=\theta_k-H(\theta_k)^{-1}\nabla f(\theta_k)$. On a quadratic it reaches the exact minimiser in one step; near a minimum on smooth problems it converges quadratically. The price is assembling and inverting (or factorising) the $d\times d$ Hessian, $O(d^3)$ per iteration, so for large models quasi-Newton methods (L-BFGS) maintain a low-rank approximation of $H^{-1}$ from gradient differences.`),
    code('pseudo', 'function gradientDescent(grad, theta0, eta, maxIter, tol):\n  theta = theta0\n  for k in 1..maxIter:\n    g = grad(theta)\n    if ||g|| < tol: break\n    theta = theta - eta * g\n  return theta', 'The vanilla loop: one gradient evaluation per iteration.'),
    table('First- and second-order methods', ['Method', 'Per-iteration memory', 'Per-iteration cost', 'Convergence on quadratic'], [
      ['Gradient descent', 'O(d)', 'O(d)', 'Linear, factor (κ−1)/(κ+1)'],
      ['Momentum / Nesterov', 'O(d)', 'O(d)', 'Linear, factor ≈ 1 − 1/√κ'],
      ['Stochastic GD (batch b)', 'O(d)', 'O(bd) per batch', 'Linear + noise floor'],
      ['Newton (exact H)', 'O(d²)', 'O(d³)', 'One step'],
      ['L-BFGS (m pairs)', 'O(md)', 'O(md) + inner solves', 'Superlinear'],
    ]),
  ] },
  { id: 'advanced', title: 'Stochastic Gradients and Practical Scaling', kind: 'advanced' as const, blocks: [
    p(r`When the training set has $n$ examples and $n$ is large, the full gradient costs $O(nd)$ operations per step. The stochastic gradient $g_k=\nabla\ell(\theta_k;x_{i_k},y_{i_k})$ using a single example (or a mini-batch) is an unbiased estimate, $\mathbb E[g_k\mid\theta_k]=\nabla R_n(\theta_k)$, and costs $O(d)$. The variance of the estimate introduces noise: with a constant step size the iterates converge to a neighbourhood of the optimum whose radius is proportional to $\eta\sigma^2/\mu$, and a decaying step size (Robbins–Monro) is needed for exact convergence.`),
    eq('Stochastic gradient descent and its noise ball', r`\theta_{k+1}=\theta_k-\eta_k g_k,\qquad \mathbb E[g_k\mid\theta_k]=\nabla R_n(\theta_k),\qquad \mathbb E\lVert\theta_k-\theta^*\rVert^2=O\!\left(\frac{\eta\sigma^2}{\mu}+\frac{\lVert\theta_0-\theta^*\rVert^2}{k}\right)`),
    p(r`**Conditioning in practice.** The condition number of a quadratic problem such as linear regression equals the ratio of the largest and smallest eigenvalues of $X^{\top}X$. Standardising each feature to unit variance makes the diagonal of $X^{\top}X$ uniform, which typically lowers $\kappa$ by orders of magnitude; for linear regression, Gauss–Seidel–style coordinate methods and the conjugate gradient method are insensitive to the scaling and converge in at most $p$ iterations in exact arithmetic.`),
    p(r`**Adaptive step sizes.** AdaGrad divides the step by the square root of the accumulated squared gradient, addressing sparse features; RMSProp and Adam add exponential decay and a momentum term, making the effective step size per parameter adaptive. Adam's bias correction removes the initialisation bias of its first and second moment estimates.`),
    p(r`**Nonconvex objectives.** For neural networks the loss is nonconvex: saddle points are more common than bad local minima (almost all local minima of large networks have similar loss), and gradient noise helps escape flat saddle regions. Convergence guarantees then apply to stationarity ($\lVert\nabla f\rVert$ small) rather than to the global minimum.`),
    list([
      'Stochastic variance reduced methods (SVRG, SAGA) combine the low cost of SGD with declining variance, achieving linear convergence on strongly convex finite sums.',
      'Learning-rate schedules: step decay, cosine schedules with warm restarts, and one-cycle schedules change η over training; the schedule is often as important as the method.',
      'Gradient clipping bounds the global gradient norm and is standard for recurrent networks, where occasional exploding gradients would otherwise destabilise training.',
    ]),
  ] },
  { id: 'applications', title: 'Worked Example: Gradient Descent in a Narrow Valley', kind: 'applications' as const, blocks: [
    example('Zig-zag in an ill-conditioned valley: one exact line-search step',
      r`For $f(x,y)=\tfrac12(1.02x^2+1.96xy+1.02y^2)-2.82x-3.18y$, the Hessian $H$ has eigenvalues $2$ and $0.04$ ($\kappa=50$). Compute one exact line-search (steepest-descent) step from $(0,5)$, show that the new gradient is orthogonal to the old one, and find the exact minimiser.`,
      ['H = [[1.02, 0.98], [0.98, 1.02]], c = (−2.82, −3.18), start θ₀ = (0, 5)'],
      r`\alpha^*=\frac{\lVert g\rVert^2}{g^{\top}Hg},\qquad \theta^*=-H^{-1}c`,
      [r`$g_0=\nabla f(0,5)=(0.98\cdot5-2.82,\;1.02\cdot5-3.18)=(2.08,1.92)$; $\lVert g_0\rVert^2=4.3264+3.6864=8.0128$.`, r`$Hg_0=(1.02\cdot2.08+0.98\cdot1.92,\;0.98\cdot2.08+1.02\cdot1.92)=(4.0032,3.9968)$; $g_0^{\top}Hg_0=8.3267+7.6739=16.0005$; $\alpha^*\approx0.50078$.`, r`$\theta_1=(0,5)-\alpha^*(2.08,1.92)\approx(-1.0416,\;4.0385)$; $g_1=H\theta_1+c\approx(0.0753,\;-0.0815)$ and $g_0^{\top}g_1\approx0$.`, r`$\theta^*=-H^{-1}c$: $\det H=1.02^2-0.98^2=0.08$, so $\theta^*=-\tfrac{1}{0.08}(1.02(-2.82)-0.98(-3.18),\;-0.98(-2.82)+1.02(-3.18))=-12.5\,(0.24,\;-0.48)=(-3,\;6)$.`],
      r`After one step from $(0,5)$ the iterate is about $(-1.042, 4.038)$ with objective $f\approx-5.156$, already below $f(\theta_0)=-3.15$ but still above the exact minimum $f(\theta^*)=-5.31$ at $\theta^*=(-3,6)$.`,
      r`The new gradient is orthogonal to the previous one ($g_0^{\top}g_1=0$): each exact line-search step lands where the gradient is perpendicular to the step just taken. In a valley with $\kappa=50$ the level sets are long ellipses, so consecutive directions are nearly opposite across the valley and progress along it is slow.`),
    chart({ title: 'Convergence of gradient descent on the narrow valley (κ = 50)', xLabel: 'iteration k', yLabel: 'gap f(θ_k) − f(θ*) on a log scale', caption: 'Trajectories on f with Hessian eigenvalues 2 and 0.04 starting from (−4, 4): optimal constant step η = 2/(L+μ) = 0.9804 (teal), a conservative step η = 0.5 (yellow) and momentum β = 0.5 with the optimal step (pink). The stability limit is 2/L = 1: a step of η = 2.2 exceeds it and the loss grows, so the red scatter leaves the plotted range.', series: [
      { name: 'GD, optimal η = 0.9804', pts: gdOpt.map((p, k) => [k, Math.log10(Math.max(p.f - F_STAR, 1e-16))] as [number, number]), kind: 'line' },
      { name: 'GD, η = 0.5', pts: gdFast.map((p, k) => [k, Math.log10(Math.max(p.f - F_STAR, 1e-16))] as [number, number]), kind: 'line' },
      { name: 'Momentum β = 0.5', pts: momentum.map((p, k) => [k, Math.log10(Math.max(p.f - F_STAR, 1e-16))] as [number, number]), kind: 'line' },
      { name: 'GD, η = 2.2 (divergent)', pts: gdDiverge.map((p, k) => [k, p.f - F_STAR] as [number, number]), kind: 'scatter' },
    ] }),
    p(r`**Applications.** Gradient descent and its variants train almost every model in this programme: linear and logistic regression (batch or stochastic), neural networks with backpropagation, matrix factorisation, and the inner loops of policy gradient methods. The convex theory here supplies the vocabulary (smoothness, strong convexity, condition number) used to reason about the nonconvex case.`),
    list([
      'Pitfall: a fixed step that is fine at initialisation may diverge once the curvature changes; learning-rate schedules or adaptive methods mitigate this.',
      'Pitfall: feature scaling changes κ and hence the number of iterations. Standardise or normalise inputs before first-order training.',
      'Pitfall: stopping when the training loss plateaus does not mean the optimum is reached; monitor the gradient norm or the held-out loss.',
    ]),
  ] },
  { id: 'lab', title: 'Interactive Lab: A Descent You Can Watch', kind: 'lab' as const, blocks: [
    p(r`The laboratory minimises a two-parameter quadratic with the gradient, the Hessian and the exact minimiser all computed from the coefficients. Choose a problem, a method and a step size, then step through iterations and watch the trajectory on the contour plot, the objective on a log scale, and the numbers that the theory predicts: the curvature ratio, the optimal step and the contraction factor.`),
    list([
      'Choose the ill-conditioned problem and run to 60 iterations with the optimal step. Compare the trajectory with the dashed line (steepest descent with the optimal step) and the zig-zag.',
      'Increase η past the stability limit 2/L and observe divergence — the log plot turns upward.',
      'Switch to Newton/line search and note that a quadratic is solved in one step.',
      'Move the start point and check that the optimal step size does not depend on where you start: it is a property of the curvature.',
      'Enable momentum and decrease β to see the oscillation. With β near (√κ−1)/(√κ+1) the zig-zag is suppressed.',
    ], true),
    lab(),
    note('info', 'What the lab computes', r`For $f(x,y)=\frac12(ax^2+2bxy+cy^2)+dx+ey$: the gradient is $(ax+by+d,\;bx+cy+e)$; eigenvalues come from $(a+c)/2\pm\sqrt{((a-c)/2)^2+b^2}$; the closed form θ* = −H⁻¹c is solved exactly; iterates use the chosen method with at most 200 steps, stopping when the gradient norm is below 10⁻¹². The contour lines are drawn by marching squares on a 47×47 grid.`),
  ] },
  { id: 'practice', title: 'Knowledge Check, Exercises and Academic Library', kind: 'practice' as const, blocks: [
    quiz([
      { q: 'Gradient descent on a convex L-smooth function with constant step η converges for', options: ['any η > 0', '0 < η < 2/L', 'η = 1', 'η > L'], correct: 1, why: 'The descent lemma needs η(1 − ηL/2) > 0.' },
      { q: 'For a quadratic with Hessian eigenvalues 4 and 1, the optimal constant step is', options: ['0.4', '0.5', '0.25', '2'], correct: 0, why: 'η = 2/(L + μ) = 2/5 = 0.4.' },
      { q: 'Doubling the condition number of a quadratic approximately', options: ['halves the iteration count', 'doubles the iteration count for a fixed accuracy at worst', 'has no effect', 'always makes the method diverge'], correct: 1, why: 'The worst-case factor (κ−1)/(κ+1) ≈ 1 − 2/κ so iterations scale linearly in κ.' },
      { q: 'A single Newton step on a positive-definite quadratic', options: ['never converges', 'reaches the exact minimiser', 'reaches the minimiser if the step is halved', 'needs a line search to decrease f'], correct: 1, why: 'θ₁ = θ₀ − H⁻¹(Hθ₀ + c) = −H⁻¹c.' },
      { q: 'The stochastic gradient with one example is', options: ['biased', 'an unbiased estimate of the full gradient', 'always the zero vector', 'the Hessian'], correct: 1, why: 'E[∇ℓ(θ; X_i)] = ∇R_n(θ) when i is drawn uniformly.' },
      { q: 'The main effect of feature standardisation on gradient descent for linear regression is', options: ['it increases the condition number', 'it reduces the condition number', 'it removes the need for gradients', 'it makes the problem nonconvex'], correct: 1, why: 'It balances the diagonal of XᵀX and reduces the spread of eigenvalues.' },
      { q: 'At the start of a steepest-descent line-search step, the new gradient is', options: ['parallel to the previous gradient', 'orthogonal to the search direction', 'zero always', 'the Hessian times the step'], correct: 1, why: 'The line-search condition dφ/dα = ∇f(θ₁)ᵀd = 0 means the new gradient is orthogonal to d = −∇f(θ₀).' },
      { q: 'Momentum with β close to 1', options: ['removes all oscillations', 'accumulates velocity and can accelerate along consistent directions', 'always diverges', 'is the same as Newton'], correct: 1, why: 'The velocity builds up when consecutive gradients agree.' },
    ]),
    exercises([
      { level: 'basic', q: 'Apply one gradient-descent step with η = 0.1 to f(x) = x² + 4x starting at x = 1.', answer: 'f\'(x) = 2x + 4 = 6 at x = 1, so x₁ = 1 − 0.1·6 = 0.4.' },
      { level: 'basic', q: 'State the optimal constant step for f(x) = 3(x − 2)² and the minimiser.', answer: 'Hessian 6, L = μ = 6, η = 2/12 = 1/6; minimiser x = 2.' },
      { level: 'intermediate', q: 'For f(x, y) = x² + 10y², find the eigenvalues of the Hessian, κ, η*(optimal) and the worst-case contraction factor per step.', answer: 'Hessian diag(2, 20): L = 20, μ = 2, κ = 10, η = 2/22 ≈ 0.0909, factor (κ−1)/(κ+1) = 9/11 ≈ 0.818.' },
      { level: 'intermediate', q: 'Using the line-search formula, compute the exact step for f(θ) = ½θᵀ diag(1, 100) θ from θ₀ = (1, 1) with d = −∇f.', answer: 'g = (1, 100), gᵀg = 10001, gᵀHg = 1 + 1000000 = 1000001, α* = 10001/1000001 ≈ 0.010001. Then θ₁ = (1, 1) − α*(1, 100) ≈ (0.9900, −0.0001): the steep second coordinate is corrected while the first barely moves.' },
      { level: 'intermediate', q: 'Show that for an isotropic quadratic f(θ) = ½L‖θ‖² + cᵀθ, one step with η = 1/L reaches the minimum.', answer: '∇f = Lθ + c; θ₁ = θ − (1/L)(Lθ + c) = −c/L, which solves Lθ + c = 0.' },
      { level: 'challenge', q: 'Derive the convergence factor (κ−1)/(κ+1) for steepest descent with exact line search on a 2-D quadratic with eigenvalues λ₁ ≥ λ₂ > 0.', hint: 'Work in the eigenbasis; the gradient norm changes by a factor bounded by (κ−1)/(κ+1).', answer: 'In the eigenbasis the gradient has components (r₁, r₂) along eigenvalues λ₁, λ₂. The exact step α = (r₁² + r₂²)/(λ₁r₁² + λ₂r₂²) minimises ‖g − αHg‖², so the new gradient is orthogonal to the old one; the Kantorovich inequality then gives ‖g_new‖ ≤ ((κ−1)/(κ+1))‖g‖ with κ = λ₁/λ₂.' },
      { level: 'challenge', q: 'For SGD with a constant step size η on a μ-strongly convex quadratic with gradient noise variance σ², explain why the error does not go to zero and what fixes it.', hint: 'Recursion E‖θ_{k+1} − θ*‖² ≤ (1 − μη)E‖θ_k − θ*‖² + η²σ².', answer: 'The iteration has a noise floor ησ²/μ; a decaying step η_k = 1/(μk) shrinks the floor while keeping the sum of squared steps finite, or variance-reduced methods remove the noise.' },
    ]),
    refs([
      'Boyd, S. and Vandenberghe, L. (2004). Convex Optimization. Cambridge University Press. Chapters 3-4 and Section 9.3 on gradient descent and its convergence. https://web.stanford.edu/~boyd/cvxbook/',
      'Nesterov, Y. (2018). Lectures on Convex Optimization (2nd ed.). Springer. Chapter 2 on gradient methods and accelerated schemes. https://doi.org/10.1007/978-3-319-91578-4',
      'Nocedal, J. and Wright, S. J. (2006). Numerical Optimization (2nd ed.). Springer. Chapters 3 and 10 on line search and large-scale unconstrained optimisation. ISBN 978-0-387-30303-1.',
      'Goodfellow, I., Bengio, Y. and Courville, A. (2016). Deep Learning. MIT Press. Chapter 8 on optimisation for training deep models. https://www.deeplearningbook.org/',
      'Robbins, H. and Monro, S. (1951). A stochastic approximation method. Annals of Mathematical Statistics, 22(3), 400-407. https://doi.org/10.1214/aoms/1177729586',
      'Kingma, D. P. and Ba, J. (2015). Adam: a method for stochastic optimization. ICLR 2015. https://arxiv.org/abs/1412.6980',
      'Pedregosa, F. et al. (2011). Scikit-learn: Machine Learning in Python. JMLR 12, 2825-2830. (linear_model implementations) https://jmlr.org/papers/v12/pedregosa11a.html',
    ]),
  ] },
]

const content: PlanetContent = planet({
  id: 'gradient-descent', title: 'Gradient Descent', subtitle: 'Iterative descent on a loss surface: the step size, curvature and acceleration',
  intro: r`Gradient descent repeatedly moves a parameter vector down the steepest available direction. This planet derives when it converges and how fast, explains the role of the condition number, momentum and exact line search, and puts an interactive quadratic surface in the lab so you can watch the zig-zag, the optimal step and the divergence.`,
}, chapters)
export default content

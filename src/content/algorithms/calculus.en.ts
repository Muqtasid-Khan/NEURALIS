import { p, h3, eq, def, note, list, table, example, code, quiz, exercises, refs, chart, r, planet } from './helpers'

const xs = Array.from({ length: 41 }, (_, i) => -1 + i / 10)

export default planet({
  id: 'calculus',
  title: 'Differential Calculus',
  subtitle: 'Derivatives, gradients, Jacobians and the mathematics of local change',
  intro: 'How outputs respond to small changes in inputs. This guide develops single-variable and multivariable calculus from limits to gradients, Jacobians, Hessians, Taylor approximation and automatic differentiation, with the worked calculations used throughout machine learning.',
}, [
  { id: 'idea', title: 'The derivative as a local linear approximation', kind: 'fundamentals', blocks: [
    p(r`Calculus answers a local question: if the input changes by a small amount $h$, how does the output change? For a function $f:\mathbb{R}\to\mathbb{R}$, the derivative at $a$ is the limit of the average rate of change.`),
    eq('Definition of the derivative', r`f'(a)=\lim_{h\to0}\frac{f(a+h)-f(a)}{h}`),
    p(r`When the limit exists, the tangent line $y=f(a)+f'(a)(x-a)$ is the best linear approximation to $f$ near $a$. The notation $f'(a)$, $\frac{df}{dx}(a)$ and $Df(a)$ all denote the same scalar. The derivative is a **local** object: it says nothing by itself about global behaviour far from $a$.`),
    def('Differentiability', r`A function $f$ is differentiable at $a$ if the limit above exists and is finite. Differentiability implies continuity, but continuity does not imply differentiability: $f(x)=|x|$ is continuous at $0$ yet has no derivative there because the left and right slopes are $-1$ and $+1$.`),
    table('Derivatives worth knowing by heart', ['Function $f(x)$', 'Derivative $f\'(x)$', 'Domain note'], [
      ['$c$ (constant)', '$0$', 'All real $x$'],
      ['$x^n$', '$nx^{n-1}$', 'Where defined; for integer $n$ all real $x$'],
      ['$e^x$', '$e^x$', 'All real $x$'],
      ['$\\ln x$', '$1/x$', '$x>0$'],
      ['$\\sin x$, $\\cos x$', '$\\cos x$, $-\\sin x$', 'All real $x$'],
      ['$\\sigma(x)=1/(1+e^{-x})$', '$\\sigma(x)(1-\\sigma(x))$', 'All real $x$'],
    ]),
    example('Derivative from the limit', 'Differentiate $f(x)=x^2$ at $x=a$ from the definition.', ['$f(a+h)=(a+h)^2$'], r`f'(a)=\lim_{h\to0}\frac{(a+h)^2-a^2}{h}`, [
      r`Expand the numerator: $(a+h)^2-a^2=a^2+2ah+h^2-a^2=2ah+h^2$.`,
      r`Divide by $h\ne0$: $\frac{2ah+h^2}{h}=2a+h$.`,
      r`Let $h\to0$: the limit is $2a$. At $a=1$ the tangent slope is 2.`,
    ], '$f\'(a)=2a$', 'The tangent line at $x=1$ is $y-1=2(x-1)$, or $y=2x-1$.'),
  ] },

  { id: 'rules', title: 'Rules, chain rule and multivariable derivatives', kind: 'math', blocks: [
    p(r`Differentiation is linear: $(cf+g)'=cf'+g'$. The product rule $(fg)'=f'g+fg'$ and quotient rule $(f/g)'=(f'g-fg')/g^2$ handle combinations. The most important rule for machine learning is the chain rule, because models are compositions of simple functions.`),
    eq('Chain rule, product rule and quotient rule', r`\frac{d}{dx}f(g(x))=f'(g(x))\,g'(x),\qquad (fg)'=f'g+fg',\qquad \left(\frac fg\right)'=\frac{f'g-fg'}{g^2}`),
    p(r`For a function $f:\mathbb{R}^n\to\mathbb{R}$, the **gradient** collects the $n$ partial derivatives. For a vector-valued function $F:\mathbb{R}^n\to\mathbb{R}^m$, the **Jacobian** is the $m\times n$ matrix of partial derivatives; it is the best linear map approximating $F$ near a point.`),
    eq('Gradient, Jacobian and Hessian', r`\nabla f(x)=\Big(\frac{\partial f}{\partial x_1},\dots,\frac{\partial f}{\partial x_n}\Big)^{\top},\qquad J_F(x)_{ij}=\frac{\partial F_i}{\partial x_j},\qquad H_f(x)_{ij}=\frac{\partial^2 f}{\partial x_i\partial x_j}`),
    p(r`For a twice continuously differentiable function, mixed partial derivatives commute (Clairaut's theorem), so the Hessian is symmetric. The directional derivative along a unit vector $u$ is $\nabla f^{\top}u$. By Cauchy–Schwarz, $|\nabla f^{\top}u|\le\lVert\nabla f\rVert_2$ with equality when $u$ is parallel to $\nabla f$. Hence the gradient points in the direction of steepest increase and the negative gradient in the direction of steepest decrease.`),
    eq('Multivariable chain rule and Taylor expansion', r`\frac{d}{dt}f(x(t))=\nabla f(x(t))^{\top}\dot x(t),\qquad f(x+h)=f(x)+\nabla f(x)^{\top}h+\tfrac12h^{\top}H_f(x)h+o(\lVert h\rVert^2)`),
    note('warn', 'Necessary versus sufficient', r`$\nabla f(x)=0$ is necessary for an interior local extremum of a differentiable function, but not sufficient: it also holds at saddle points and plateaus. The second-order test uses the eigenvalues of $H_f$: all positive gives a strict local minimum, all negative a strict local maximum, mixed signs a saddle, and a zero eigenvalue is inconclusive.`),
  ] },

  { id: 'examples', title: 'Worked examples', kind: 'concepts', blocks: [
    example('Gradient and directional derivative', 'For $f(x,y)=x^2+3xy$ at $(1,2)$, find the gradient and the rate of change along the unit direction $u=(0.6,0.8)$.', ['$u=(0.6,0.8)$ has $\\lVert u\\rVert_2=1$', 'evaluation point $(1,2)$'], r`D_uf=\nabla f^{\top}u`, [
      r`Partial derivatives: $\partial f/\partial x=2x+3y$ and $\partial f/\partial y=3x$.`,
      r`At $(1,2)$: $\nabla f=(2(1)+3(2),\,3(1))=(8,3)$.`,
      r`$D_uf=8(0.6)+3(0.8)=4.8+2.4=7.2$.`,
      r`The gradient norm is $\sqrt{73}\approx8.544$; the direction of steepest increase is $(8,3)/\sqrt{73}$.`,
    ], '$\\nabla f(1,2)=(8,3)$ and $D_uf=7.2$', 'The direction must be a unit vector; using $(3,4)$ without normalising would give 36 instead of 7.2.'),
    example('Chain rule on a squared-error loss', 'Differentiate $L(w)=(wx-y)^2$ with respect to $w$ at $x=2$, $y=3$, $w=1$.', ['$x=2$, $y=3$, $w=1$'], r`\frac{dL}{dw}=2(wx-y)x`, [
      r`Write $L=r^2$ with residual $r=wx-y$.`,
      r`At $w=1$: $r=1\cdot2-3=-1$.`,
      r`$\frac{dr}{dw}=x=2$, so $\frac{dL}{dw}=2r\cdot2=2(-1)(2)=-4$.`,
      r`A small increase in $w$ therefore lowers the loss to first order.`,
    ], '$-4$', 'The gradient is the residual times the input, which is the basic building block of least-squares gradient descent.'),
    example('Hessian classification', 'Classify the stationary point of $f(x,y)=x^2+y^2-xy$ at the origin.', ['$f=x^2+y^2-xy$'], r`\nabla f=(2x-y,\;2y-x),\quad H=\begin{pmatrix}2&-1\\-1&2\end{pmatrix}`, [
      r`Setting the gradient to zero gives $y=2x$ and $x=2y$, so $x=y=0$.`,
      r`The Hessian is constant with eigenvalues $2-1=1$ and $2+1=3$.`,
      r`Both eigenvalues are positive, so $H$ is positive definite.`,
    ], 'The origin is a strict local (and global) minimum.', 'Positive definite Hessians are the multivariable analogue of a positive second derivative.'),
    { t: 'chart', chart: { title: 'Function and tangent', xLabel: 'x', yLabel: 'y', caption: 'The tangent y = 2x − 1 touches y = x² at x = 1.', series: [{ name: 'x squared', pts: xs.map((x): [number, number] => [x, x * x]) }, { name: 'tangent', pts: xs.map((x): [number, number] => [x, 2 * x - 1]), dashed: true }] } },
  ] },

  { id: 'advanced', title: 'Backpropagation, convexity and automatic differentiation', kind: 'advanced', blocks: [
    p(r`Backpropagation is the chain rule applied systematically to a computation graph. If a node $z$ is computed from inputs $x_1,\dots,x_k$, and the final loss is $L$, then the reverse-mode derivative is $\frac{\partial L}{\partial x_i}=\sum_j\frac{\partial L}{\partial z_j}\frac{\partial z_j}{\partial x_i}$. Reverse mode is efficient when the output is a scalar, which is exactly the case for training losses.`),
    eq('Reverse-mode chain rule at a node', r`\frac{\partial L}{\partial x_i}=\sum_{j}\frac{\partial L}{\partial z_j}\frac{\partial z_j}{\partial x_i}`),
    p(r`A function is convex if $f(tx+(1-t)y)\le tf(x)+(1-t)f(y)$ for all $t\in[0,1]$. For twice differentiable functions, convexity on a convex domain is equivalent to $H_f(x)$ positive semidefinite everywhere. Convex objectives have no spurious local minima, which is why linear regression, logistic regression and SVMs are tractable.`),
    code('python', `import numpy as np

def f(x):
    return x[0]**2 + 3*x[0]*x[1]

def grad_fd(x, eps=1e-6):
    g = np.zeros_like(x)
    for i in range(len(x)):
        e = np.zeros_like(x); e[i] = eps
        g[i] = (f(x + e) - f(x - e)) / (2 * eps)
    return g

def grad_exact(x):
    return np.array([2*x[0] + 3*x[1], 3*x[0]])

x0 = np.array([1.0, 2.0])
print(grad_exact(x0))   # [8. 3.]
print(grad_fd(x0))      # [8. 3.] up to rounding`, 'Analytic gradient versus a central finite-difference check.'),
    p(r`Finite differences are useful for gradient checks but are inaccurate for very small steps because of subtractive cancellation. Automatic differentiation applies the chain rule to floating-point operations and returns derivatives accurate to machine precision. Libraries such as JAX, PyTorch and TensorFlow implement reverse-mode automatic differentiation.`),
    list([
      r`**Saddle points:** $\nabla f=0$ does not guarantee a minimum; check the Hessian or use second-order information.`,
      r`**Nondifferentiable points:** ReLU, absolute value and max are not differentiable everywhere. Subgradients or smooth surrogates are used at kinks.`,
      r`**Ill-conditioning:** A large condition number makes the gradient change rapidly across directions and slows first-order methods.`,
      r`**Local versus global:** A gradient is a local statement. Convexity, Lipschitz gradients and step-size conditions are needed for global convergence guarantees.`,
    ]),
    note('proof', 'Why gradient descent decreases the loss', r`If $\nabla f$ is $L$-Lipschitz, then $f(x-\eta\nabla f(x))\le f(x)-\eta(1-L\eta/2)\lVert\nabla f(x)\rVert^2$. For $0<\eta<2/L$ the right-hand side is strictly smaller whenever $\nabla f(x)\ne0$. This is the descent lemma used in the optimisation planet.`),
  ] },

  { id: 'applications', title: 'Where calculus enters machine learning', kind: 'applications', blocks: [
    table('Calculus objects in machine learning', ['Concept', 'Mathematical object', 'Where it appears'], [
      ['Gradient', 'First derivatives of a scalar loss', 'Gradient descent, backpropagation, sensitivity analysis'],
      ['Jacobian', 'First derivatives of a vector output', 'Neural network layers, change of variables, implicit differentiation'],
      ['Hessian', 'Second derivatives of a scalar loss', 'Newton methods, curvature, convexity, uncertainty'],
      ['Chain rule', 'Derivative of a composition', 'Backpropagation through deep networks'],
      ['Taylor expansion', 'Local polynomial approximation', 'Optimisation step analysis, Laplace approximation'],
      ['Lagrange multiplier', 'Derivative under a constraint', 'Constrained optimisation, SVMs, PCA derivations'],
    ]),
    p(r`In linear regression, the loss is a quadratic function of the coefficients, so its Hessian is constant and its gradient is linear. In logistic regression, the loss is convex but its Hessian depends on the predictions. In deep networks, the loss is non-convex and high-dimensional, so gradients are computed by backpropagation and optimised with stochastic methods.`),
    p(r`Calculus also gives sensitivity measures. If a model output depends on an input feature $x_j$, then $\partial f/\partial x_j$ measures how a small change in that feature moves the output, holding other inputs fixed. This is the basis of saliency maps and local sensitivity analysis, with the caveat that large changes may not follow the local linear approximation.`),
    note('info', 'A useful discipline', r`Before differentiating a complicated expression, write down its shape and units. A scalar loss differentiated with respect to a vector gives a vector of the same shape as the parameter; a scalar differentiated with respect to a matrix gives a matrix of the same shape. Shape checks catch many errors in derivations.`),
  ] },

  { id: 'practice', title: 'Practice and references', kind: 'practice', blocks: [
    quiz([
      { q: 'The negative gradient of a differentiable function points in the direction of:', options: ['Global minimum', 'Local steepest descent', 'A level curve', 'Maximum curvature'], correct: 1, why: 'It is the direction of greatest local decrease, not a guarantee of reaching the global minimum.' },
      { q: 'For $f(x,y)=x^2y$, what is $\\partial f/\\partial y$ at $(2,3)$?', options: ['4', '12', '6', '9'], correct: 0, why: 'Treating $x$ as constant gives $x^2=4$.' },
      { q: 'A twice differentiable function has gradient zero and Hessian eigenvalues -1 and 2 at a point. The point is:', options: ['A local minimum', 'A local maximum', 'A saddle point', 'Inconclusive'], correct: 2, why: 'Mixed-sign eigenvalues give a saddle.' },
      { q: 'The Jacobian of $F(x,y)=(xy,\\,x+y)$ at $(2,3)$ is:', options: ['Rows (3,2) and (1,1)', 'Rows (2,3) and (1,1)', 'Rows (3,1) and (2,1)', 'A 1 by 2 matrix'], correct: 0, why: 'The partials of $xy$ are $(y,x)=(3,2)$; those of $x+y$ are $(1,1)$.' },
      { q: 'Which statement is true?', options: ['Differentiability implies continuity', 'Continuity implies differentiability', 'Every continuous function has a gradient', 'A zero gradient always implies a minimum'], correct: 0, why: 'Differentiability is stronger than continuity; the converse fails for $|x|$.' },
      { q: 'Why does backpropagation use reverse-mode differentiation?', options: ['It computes the Hessian directly', 'It computes all partial derivatives of a scalar output in one backward pass', 'It avoids the chain rule', 'It only works for linear models'], correct: 1, why: 'Reverse mode is efficient when the output is scalar, as for a training loss.' },
    ]),
    exercises([
      { level: 'basic', q: 'Differentiate $f(x)=3x^4-2x+7$.', hint: 'Use the power rule term by term.', answer: '$f\'(x)=12x^3-2$.' },
      { level: 'basic', q: 'Compute the gradient of $f(x,y)=2x^2+xy$ at $(1,3)$.', hint: 'Partial derivatives are $4x+y$ and $x$.', answer: '$(7,1)$.' },
      { level: 'intermediate', q: 'Find the directional derivative of $f(x,y)=x^2+y^2$ at $(1,2)$ along the unit vector $(0,1)$.', hint: 'Gradient is $(2x,2y)$.', answer: '$\\nabla f=(2,4)$, dot with $(0,1)$ gives 4.', value: 4, tol: 0.001 },
      { level: 'intermediate', q: 'Classify the stationary point of $f(x,y)=x^2+4y^2$ at the origin.', hint: 'Hessian is diagonal with entries 2 and 8.', answer: 'Positive definite Hessian, so a strict local minimum.' },
      { level: 'challenge', q: 'Derive the gradient of $J(w)=\\frac1n\\sum_i(w^{\\top}x_i-y_i)^2$ with respect to $w$.', hint: 'Differentiate each squared residual using the chain rule.', answer: '$\\nabla J(w)=\\frac2n\\sum_i(w^{\\top}x_i-y_i)x_i=\\frac2nX^{\\top}(Xw-y)$.' },
      { level: 'challenge', q: 'Give an example of a continuous function that is not differentiable at a point, and explain why.', hint: 'Consider absolute value or a cusp.', answer: '$f(x)=|x|$ is continuous at 0, but the difference quotient is $-1$ for $h<0$ and $+1$ for $h>0$, so the two-sided limit does not exist.' },
    ]),
    refs([
      'Deisenroth, M. P., Faisal, A. A. and Ong, C. S. (2020). Mathematics for Machine Learning, chapters 5–6. Cambridge University Press. https://mml-book.github.io/',
      'Stewart, J. (2020). Calculus, 9th ed. Cengage Learning.',
      'Baydin, A. G., Pearlmutter, B. A., Radul, A. A. and Siskind, J. M. (2018). Automatic differentiation in machine learning: a survey. Journal of Machine Learning Research, 18(153), 1–43. https://jmlr.org/papers/v18/17-468.html',
      'Nocedal, J. and Wright, S. J. (2006). Numerical Optimization, 2nd ed. Springer. https://doi.org/10.1007/978-0-387-40065-5',
    ]),
  ] },
])

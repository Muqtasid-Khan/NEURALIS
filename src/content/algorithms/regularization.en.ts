import { p, h3, eq, def, note, list, table, example, code, quiz, exercises, refs, lab, chart, r, planet } from './helpers'
import type { PlanetContent } from '../types'
import { forwardStagewise, jacobiEigen, matMul, transpose } from '../../ml/foundations'

const xr = [0.4, 0.9, 1.3, 1.8, 2.2, 2.7, 3.1, 3.6, 4.0]
const yr = [1.6, 2.3, 2.0, 3.4, 3.8, 4.0, 5.1, 5.8, 6.0]
const xc = xr.map(x => (x - 2.2) / 1.5), yc = yr.map(y => y - 3.8)
const X3 = xc.map(x => [x, x * x, x * x * x])
const gram = matMul(transpose(X3), X3)
const eig = jacobiEigen(gram)
const path = forwardStagewise(X3, yc, 0.05, 30)
const ridgePaths = [0, 1, 2].map(j => ({ name: `ridge coefficient ${j + 1}`, pts: Array.from({ length: 21 }, (_, i) => { const l = i * 0.5; const A = gram.map((row, i2) => row.map((v, j2) => v + (i2 === j2 ? l : 0))); const bvec = [0, 1, 2].map(k => X3.reduce((s2, row, i2) => s2 + row[k] * yc[i2], 0)); const det3 = (m: number[][]) => m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]); const D = det3(A); const beta = [0, 1, 2].map(k => det3(A.map((row, i2) => row.map((v, k2) => (k2 === k ? bvec[i2] : v)))) / D); return [l, beta[j]] as [number, number] }), kind: 'line' as const }))
const l1Path = (j: number): [number, number][] => path.map((s, k) => [k, s.alphas[j]])

const chapters = [
  { id: 'foundations', title: 'From Empirical Risk to the Regularised Objective', kind: 'fundamentals' as const, blocks: [
    p(r`A model with enough flexibility can fit the training data almost perfectly and still fail on new data. Regularization adds a penalty on model complexity to the training objective so that the fitted model is biased slightly toward simpler solutions. The bias increases the training error, but the variance of the predictions falls, and the expected error on new data usually decreases.`),
    def('Regularised objective', r`With data loss $L(\theta)$ and penalty $\Omega(\theta)$, the estimator minimises $J(\theta)=L(\theta)+\lambda\Omega(\theta)$, where $\lambda\ge0$ trades data fit against complexity. $\lambda=0$ recovers the unregularised estimator; $\lambda\to\infty$ forces the simplest model in the family.`),
    p(r`The classic decomposition of expected prediction error at a fixed input is $\mathbb E[(y-\hat f(x))^2]=\text{noise}+\text{bias}^2+\text{variance}$. The bias–variance trade-off is the reason regularisation helps: unregularised flexible models have low bias and high variance; shrinking the coefficients adds bias but removes variance caused by fitting noise.`),
    eq('Bias–variance decomposition for squared loss', r`\mathbb E\big[(y-\hat f(x))^2\big]=\sigma^2+\big(\mathbb E\hat f(x)-f(x)\big)^2+\operatorname{Var}\big(\hat f(x)\big)`),
    note('info', 'Three lenses on the same penalty', r`A penalty can be read as (i) a complexity control added to the loss, (ii) a prior in Bayesian inference — ridge is the posterior mode under a Gaussian prior on the coefficients — or (iii) a constraint $\Omega(\theta)\le t$: the Lagrangian form $\min L+\lambda(\Omega-t)$ is equivalent to $\min L$ subject to $\Omega\le t$ for some λ. The last view explains the geometry of L1 and L2 in the next chapter.`),
  ] },
  { id: 'ridge', title: 'Ridge Regression: Closed Form and Spectral Shrinkage', kind: 'math' as const, blocks: [
    eq('Ridge objective and solution', r`\hat\beta_{\text{ridge}}=\arg\min_\beta\ \lVert y-X\beta\rVert_2^2+\lambda\lVert\beta\rVert_2^2=(X^{\top}X+\lambda I)^{-1}X^{\top}y`),
    p(r`Setting the gradient to zero gives the normal equations with $\lambda I$ added to the Gram matrix: $2X^{\top}(X\beta-y)+2\lambda\beta=0$. If $\lambda>0$ the matrix $X^{\top}X+\lambda I$ is positive definite even when $X^{\top}X$ is singular, so ridge solves the collinearity problem that breaks ordinary least squares (OLS). The solution always exists and is unique.`),
    note('proof', 'Ridge is the posterior mode under a Gaussian prior', r`Let $y\mid\beta\sim N(X\beta,\sigma^2I)$ and $\beta\sim N(0,\tau^2I)$. The negative log posterior up to constants is $\frac{1}{2\sigma^2}\lVert y-X\beta\rVert^2+\frac{1}{2\tau^2}\lVert\beta\rVert^2$. Multiplying by $2\sigma^2$ gives the ridge objective with $\lambda=\sigma^2/\tau^2$, so the ridge estimate is the MAP estimate and its penalty is a Gaussian prior. Here the data term is written without the factor $1/n$; with $L=\frac1n\lVert y-X\beta\rVert^2$ the same argument gives the penalty $\lambda$ with solution $(X^{\top}X+n\lambda I)^{-1}X^{\top}y$.`),
    p(r`**Spectral shrinkage.** Take the singular value decomposition $X=U\Sigma V^{\top}$ with singular values $d_i$. The ridge solution is $\sum_i v_i\,\frac{d_i}{d_i^2+\lambda}(u_i^{\top}y)$: each component is scaled by $d_i^2/(d_i^2+\lambda)$. Large components are nearly untouched and small ones are shrunk strongly, while the unregularised solution divides by $d_i$ and amplifies directions in which the data carry almost no information.`),
    eq('Ridge in the singular basis', r`\hat\beta_{\text{ridge}}=\sum_i v_i\,\frac{d_i}{d_i^2+\lambda}\,u_i^{\top}y,\qquad \text{shrinkage factor } \frac{d_i^2}{d_i^2+\lambda}\in(0,1]`),
    p(r`**Effective degrees of freedom.** The hat matrix is $H=X(X^{\top}X+\lambda I)^{-1}X^{\top}$ with eigenvalues $h_i=d_i^2/(d_i^2+\lambda)$. The effective number of parameters $\operatorname{df}(\lambda)=\sum_i h_i$ decreases monotonically from $p$ at $\lambda=0$ to 0, and can be used to compare model complexity across λ.`),
    table('Ridge shrinkage on the worked cubic design', ['λ', 'Eigenvalues of G + λI', 'β̂ = (G + λI)⁻¹Xᵀy', '‖β̂‖₂', 'df(λ) = Σ eᵢ/(eᵢ + λ)'], (() => {
      const bvec = [0, 1, 2].map(j => X3.reduce((s2, row, i) => s2 + row[j] * yc[i], 0))
      const det3 = (m: number[][]) => m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0])
      return [0, 0.5, 2, 10].map(l => {
        const A = gram.map((row, i) => row.map((v, j) => v + (i === j ? l : 0)))
        const D = det3(A)
        const beta = [0, 1, 2].map(j => det3(A.map((row, i) => row.map((v, k) => (k === j ? bvec[i] : v)))) / D)
        const e = jacobiEigen(A).values
        const df0 = eig.values.reduce((s2, v) => s2 + v / (v + l), 0)
        return [String(l), e.map(v => v.toFixed(3)).join(', '), beta.map(v => v.toFixed(3)).join(', '), Math.hypot(...beta).toFixed(3), df0.toFixed(3)]
      })
    })()),
    p(r`The eigenvalues of the design's Gram matrix $X^{\top}X$ are ${eig.values.map(v => v.toFixed(3)).join(', ')}, so its condition number is ${(eig.values[0] / Math.max(eig.values[2], 1e-12)).toFixed(2)}: the three polynomial columns are strongly correlated (the linear and cubic columns have correlation about 0.92). Adding λ replaces each eigenvalue $e_i$ by $e_i+\lambda$, so every direction is shrunk by $e_i/(e_i+\lambda)$ and the smallest eigenvalue — the direction most sensitive to noise — is damped most: at λ = 2 it keeps $0.465/2.465\approx0.19$ of its weight while the largest keeps $12.104/14.104\approx0.86$.`),
  ] },
  { id: 'lasso', title: 'Lasso, Elastic Net and the Geometry of Sparsity', kind: 'concepts' as const, blocks: [
    eq('Lasso (L1-penalised) least squares', r`\hat\beta_{\text{lasso}}=\arg\min_\beta\ \tfrac1{2n}\lVert y-X\beta\rVert_2^2+\lambda\lVert\beta\rVert_1,\qquad \lVert\beta\rVert_1=\sum_j|\beta_j|`),
    p(r`The L1 penalty is non-differentiable at zero and its unit ball has corners at the coordinate axes. The optimal solution typically sits at a corner, so some coefficients are exactly zero: lasso performs variable selection. Ridge, with a smooth ball, only shrinks coefficients toward zero and never sets them exactly to zero.`),
    p(r`**Coordinate descent.** For each coordinate $j$, holding the others fixed, the lasso objective is a one-dimensional quadratic plus $\lambda|b_j|$. With standardised columns ($\lVert x_j\rVert^2/n=1$) its minimiser is a soft-thresholding step:`),
    eq('Soft-thresholding update and the orthonormal case', r`b_j\leftarrow S_\lambda\!\big(\rho_j\big)=\operatorname{sign}(\rho_j)\max(|\rho_j|-\lambda,0),\qquad \rho_j=\tfrac1n x_j^{\top}r^{(j)},\quad r^{(j)}=y-\sum_{k\ne j}x_k b_k`),
    p(r`Sweeping through coordinates until convergence solves the convex lasso problem; for the special case of orthonormal columns, $\rho_j$ is the OLS coefficient and the lasso estimate is simply $\operatorname{sign}(\hat\beta_j^{\text{ols}})\max(|\hat\beta_j^{\text{ols}}|-\lambda,0)$. The whole solution path for decreasing λ can be computed efficiently, with variables entering the active set one at a time.`),
    p(r`**Forward stagewise** is an approximate L1 path: starting from zero, repeatedly add the small step ε to the coefficient of the variable most correlated with the current residual, always moving exactly ε. Its limit as ε→0 is the lasso path (under conditions). The next plot shows such a path on a fixed synthetic data set; the coefficients hit zero one after another as the fit gets less constrained.`),
    eq('Elastic net mixing L1 and L2', r`\hat\beta_{\text{EN}}=\arg\min_\beta\ \tfrac1{2n}\lVert y-X\beta\rVert_2^2+\lambda\big(\alpha\lVert\beta\rVert_1+\tfrac{1-\alpha}{2}\lVert\beta\rVert_2^2\big)`),
    p(r`With correlated predictors the lasso tends to select one of a group and drop the others arbitrarily. The elastic net adds a ridge term, which encourages a group of correlated features to enter together (a "grouping effect") and makes the solution unique even for $p>n$.`),
    table('Ridge, lasso and elastic net', ['Property', 'Ridge (L2)', 'Lasso (L1)', 'Elastic net'], [
      ['Penalty', '$(\\lambda/2)\\lVert\\beta\\rVert_2^2$ or $\\lambda\\lVert\\beta\\rVert_2^2$', '$\\lambda\\lVert\\beta\\rVert_1$', 'mix'],
      ['Closed form', 'Yes: normal equations', 'Orthonormal case only', 'No (iterative)'],
      ['Sparse coefficients', 'No, only shrinks', 'Yes, exact zeros', 'Yes, and grouped'],
      ['Correlated features', 'Split or damp together', 'Arbitrary selection', 'Select together'],
      ['p > n', 'Works (λ > 0)', 'At most n non-zero', 'At most n non-zero'],
      ['Bayes view', 'Gaussian prior', 'Laplace prior', 'Elastic prior'],
    ]),
    example('Soft-thresholding on orthonormal features',
      'Let the OLS coefficients on orthonormal standardised features be (2.0, −0.4, 0.05, 1.1). Compute the lasso coefficients at λ = 0.5 in this orthonormal case.',
      ['β_ols = (2.0, −0.4, 0.05, 1.1)'],
      r`S_\lambda(\rho)=\operatorname{sign}(\rho)\max(|\rho|-\lambda,0)`,
      ['2.0 → sign +, max(1.5, 0) = 1.5.', '−0.4 → sign −, max(−0.1, 0) = 0; coefficient becomes 0.', '0.05 → 0 (below threshold).', '1.1 → 0.6.'],
      'Lasso coefficients (1.5, 0, 0, 0.6): two features are switched off, the other two are shrunk.',
      'Ridge with the equivalent λ would shrink all four proportionally: β/(1+λ) gives (1.33, −0.27, 0.03, 0.73) and keeps the small irrelevant coefficients non-zero.'),
  ] },
  { id: 'advanced', title: 'Bayesian Priors, Generalisation and Choosing λ', kind: 'advanced' as const, blocks: [
    p(r`**Laplace prior and sparsity.** Ridge is the MAP estimate under a Gaussian prior on the coefficients, which penalises large values quadratically. The lasso is the MAP estimate under independent Laplace (double exponential) priors $p(\beta_j)=\frac{1}{2b}e^{-|\beta_j|/b}$; the log-prior is linear in $|\beta_j|$. The Laplace density has a sharp peak at zero, which is why direct MAP estimation assigns exact zeros, while a Gaussian prior only shrinks. Bayesian treatment of the lasso integrates over the posterior instead of taking the mode and yields credible intervals.`),
    p(r`**Choosing λ.** Cross-validation estimates the out-of-sample error for each λ on a grid: split the data into K folds, fit on K−1, evaluate on the held-out fold, average. The one-standard-error rule picks the largest λ (simplest model) whose CV error is within one standard error of the minimum. Information criteria (AIC, BIC) offer a cheaper alternative but are less reliable when the model is misspecified.`),
    p(r`**Other penalties.** Smooth penalties such as the nuclear norm (sum of singular values of a matrix) encourage low rank; group lasso penalises whole blocks of coefficients; early stopping of gradient descent with a small learning rate is itself a form of regularisation, restricting the trajectory to a low-complexity region of parameter space.`),
    note('warn', 'Regularisation is not a substitute for correct features', r`A penalty reduces the damage from irrelevant or collinear features but does not remove the need for feature scaling (ridge and lasso are not scale-invariant: the scale on which a feature is shrunk depends on its units), for domain-appropriate features, or for honest validation. Scale features first.`),
  ] },
  { id: 'applications', title: 'Applications, Limitations and Pitfalls', kind: 'applications' as const, blocks: [
    p(r`**High-dimensional regression.** Genomics (hundreds of thousands of features, tens of samples), text regression and finance use ridge or lasso to avoid overfitting. Ridge is preferred when all features matter, lasso when a sparse subset is believed to matter.`),
    p(r`**Logistic regression and deep networks.** The penalty applies to any differentiable loss: logistic regression with an L2 penalty is the standard implementation in scikit-learn's `+"`LogisticRegression`"+`; deep networks use L2 weight decay, data augmentation, dropout (a stochastic form of model averaging) and early stopping as regularisers.`),
    p(r`**Matrix completion and factorisation.** The nuclear-norm penalty bounds the trace norm of the factorised matrix and leads to low-rank completions of user-item matrices (recommender systems).`),
    list([
      'Pitfall: penalising the intercept. The intercept should not be penalised, otherwise predictions are shrunk toward the origin of the y axis; standard libraries centre y and the features first.',
      'Pitfall: interpreting lasso coefficients causally. Selection is data-dependent and unstable when features are correlated; different folds can select different variables.',
      'Pitfall: standardising the training data with their own means and then applying the same scaling to the test set — correct — versus refitting the scaling on the test data — leakage.',
      'Limitation: ridge never sets coefficients to zero and hence does not simplify the model; lasso can be unstable and selects at most n features when p > n. Elastic net compromises.',
      'Limitation: the penalty is a prior (Gaussian or Laplace) and is not scale-invariant; any penalty implies assumptions about the coefficients which may be wrong.',
    ]),
    chart({ title: 'Ridge coefficient path on the synthetic non-orthogonal design', xLabel: 'λ', yLabel: 'coefficient', caption: 'Ridge coefficients (cubic design on nine seeded points, λ from 0 to 10; Gram condition number ≈ 26). Each curve is smooth and all are pulled toward zero as λ grows, though an individual coefficient need not move monotonically (here the cubic coefficient starts negative, turns positive and then decays). Unlike the lasso path, no coefficient is set to exactly zero at any finite λ.', series: [...ridgePaths] }),
    chart({ title: 'Forward stagewise (L1-like) path: coefficients enter one at a time', xLabel: 'stagewise step (ε = 0.05)', yLabel: 'coefficient', caption: 'Forward stagewise with step 0.05 on the same cubic design: each step changes one coefficient by ±0.05, chosen by correlation with the residual. Coefficients stay exactly at zero until selected and the order reveals which feature carries the strongest signal after the others are accounted for.', series: [{ name: 'β₁ (linear)', pts: l1Path(0), kind: 'line' }, { name: 'β₂ (quadratic)', pts: l1Path(1), kind: 'line' }, { name: 'β₃ (cubic)', pts: l1Path(2), kind: 'line' }] }),
  ] },
  { id: 'lab', title: 'Interactive Lab: Shrinking a Cubic Fit', kind: 'lab' as const, blocks: [
    p(r`The laboratory fits a cubic polynomial to nine synthetic points with ridge regression (solved in closed form) or with a forward stagewise L1-style path. Change the penalty strength and watch the fitted curve, the coefficients and the coefficient path.`),
    list([
      'With ridge λ = 0 the fit follows the noisy points closely; increase λ to 1 and 5 and watch the linear and cubic coefficients shrink and the curve flatten. The quadratic coefficient stays close to 0.015 (it rises slightly before decaying at much larger λ), so not every coefficient shrinks monotonically. On this sample the cubic coefficient starts negative, crosses zero near λ ≈ 0.13 and then decays with the others.',
      'Compare the training MSE across λ: it rises as λ grows, yet the curve becomes smoother. Which λ would you select by cross-validation on a separate sample?',
      'Switch to stagewise with ε = 0.05: the cubic term is selected first, the linear term starts growing after six steps, and the quadratic term enters only after forty-two steps. After 120 steps the coefficients are about (2.15, 0.15, −0.20), so the fit is dominated by the cubic and linear terms.',
      'Read the coefficient path plot: at λ → ∞ the ridge coefficients are proportional to 1/λ.',
    ], true),
    lab(),
    note('info', 'What the lab computes', r`Design matrix: cubic on standardised x; ridge solves $(X^{\top}X+\lambda I)\hat\beta=X^{\top}y$ by explicit matrix inverse; stagewise applies the forward-stagewise update with step ε for up to 120 steps. Training MSE is the mean squared residual on the nine points.`),
  ] },
  { id: 'practice', title: 'Knowledge Check, Exercises and Academic Library', kind: 'practice' as const, blocks: [
    quiz([
      { q: 'The ridge solution is $(X^{\\top}X+\\lambda I)^{-1}X^{\\top}y$. When is it especially useful?', options: ['When XᵀX is singular or ill-conditioned', 'When the response is categorical', 'When λ = 0', 'Never'], correct: 0, why: 'The λI term makes the system invertible and stable.' },
      { q: 'Which penalty sets coefficients exactly to zero?', options: ['L2', 'L1', 'Elastic net only with α = 0', 'None'], correct: 1, why: 'The non-differentiable L1 penalty gives sparse solutions.' },
      { q: 'In the orthonormal case, the lasso coefficient with OLS value 0.3 and λ = 0.5 is', options: ['0.3', '0', '−0.2', '0.8'], correct: 1, why: 'Soft thresholding: max(0.3 − 0.5, 0) = 0.' },
      { q: 'Ridge regression with penalty λ corresponds to a MAP estimate under a prior that is', options: ['Laplace', 'Gaussian', 'Uniform', 'Gamma'], correct: 1, why: 'The quadratic penalty is the minus log of a Gaussian prior.' },
      { q: 'Increasing λ in ridge regression', options: ['always decreases the training error', 'increases bias and decreases variance', 'has no effect on the coefficients', 'makes the model non-linear'], correct: 1, why: 'Larger λ shrinks coefficients, so bias rises and variance falls.' },
      { q: 'Lasso selects at most how many non-zero coefficients when p > n?', options: ['p', 'n', 'p − n', 'unbounded'], correct: 1, why: 'The lasso solution path has at most n non-zero coefficients when p > n.' },
      { q: 'The elastic net adds an L2 term to the lasso penalty primarily to', options: ['remove regularisation', 'encourage correlated variables to enter together and stabilise selection', 'make the problem non-convex', 'penalise the intercept'], correct: 1, why: 'The ridge term gives the grouping effect and a unique solution.' },
      { q: 'The effective degrees of freedom of ridge regression df(λ) = tr(H) equals', options: ['p for all λ', 'Σᵢ dᵢ²/(dᵢ² + λ) for singular values dᵢ of X', 'n − p', 'λ'], correct: 1, why: 'H = X(XᵀX+λI)⁻¹Xᵀ has eigenvalues dᵢ²/(dᵢ²+λ).' },
    ]),
    exercises([
      { level: 'basic', q: 'For XᵀX = diag(4, 1) and Xᵀy = (8, 2), find the ridge estimate with λ = 1.', answer: 'β = (8/(4+1), 2/(1+1)) = (1.6, 1).' },
      { level: 'basic', q: 'Compute the soft-thresholded value of ρ = −0.7 with λ = 0.25.', answer: 'sign(−), max(0.7 − 0.25, 0) = 0.45 with a minus sign: −0.45.' },
      { level: 'intermediate', q: 'Show that for XᵀX = I the ridge estimate is β/(1+λ) where β is the OLS estimate.', answer: 'β_ridge = (I + λI)⁻¹Xᵀy = Xᵀy/(1+λ) = β/(1+λ).' },
      { level: 'intermediate', q: 'For the design with singular values 10, 5, 1, compute the ridge shrinkage factors at λ = 1 and the effective degrees of freedom.', answer: 'h = 100/101 ≈ 0.990, 25/26 ≈ 0.962, 1/2 = 0.5; df = 2.452.' },
      { level: 'intermediate', q: 'Write the penalty terms for ridge, lasso and elastic net in a logistic regression objective.', answer: 'λ‖β‖₂² (ridge), λ‖β‖₁ (lasso), λ(α‖β‖₁ + (1−α)‖β‖₂²/2) (elastic net), added to the average log loss; the intercept is left unpenalised.' },
      { level: 'challenge', q: 'Derive the ridge estimate from the prior β ~ N(0, τ²I), y|β ~ N(Xβ, σ²I) and state λ.', answer: 'MAP maximises the posterior: minimise ‖y − Xβ‖²/(2σ²) + ‖β‖²/(2τ²); multiply by 2σ²: ‖y − Xβ‖² + (σ²/τ²)‖β‖², so λ = σ²/τ².' },
      { level: 'challenge', q: 'Why does the lasso in the p > n case have at most n non-zero coefficients? Sketch the argument.', answer: 'For any active set S of size > n, the null space of X_S is non-trivial (rank ≤ n), so the least-squares term does not change along a null direction v, while λ‖β‖₁ changes; hence no minimiser has more than n non-zeros generically.' },
    ]),
    refs([
      'Hastie, T., Tibshirani, R. and Friedman, J. (2009). The Elements of Statistical Learning (2nd ed.). Springer. Section 3.4 on shrinkage methods, chapter 7 on model assessment. ISBN 978-0-387-84857-0.',
      'Hastie, T., Tibshirani, R. and Wainwright, M. (2015). Statistical Learning with Sparsity: The Lasso and Generalizations. CRC Press. Chapters 1-3 on lasso, ridge and elastic net. https://hastie.su.domains/StatLearnSparsity/',
      'Tibshirani, R. (1996). Regression shrinkage and selection via the lasso. Journal of the Royal Statistical Society: Series B, 58(1), 267-288. https://doi.org/10.1111/j.2517-6161.1996.tb02080.x',
      'Hoerl, A. E. and Kennard, R. W. (1970). Ridge regression: biased estimation for nonorthogonal problems. Technometrics, 12(1), 55-67. https://doi.org/10.1080/00401706.1970.10488634',
      'Zou, H. and Hastie, T. (2005). Regularization and variable selection via the elastic net. Journal of the Royal Statistical Society: Series B, 67(2), 301-320. https://doi.org/10.1111/j.1467-9868.2005.00503.x',
      'Friedman, J., Hastie, T. and Tibshirani, R. (2010). Regularization paths for generalized linear models via coordinate descent. Journal of Statistical Software, 33(1), 1-22. https://doi.org/10.18637/jss.v033.i01',
      'scikit-learn user guide: Generalized Linear Models (penalised linear models). https://scikit-learn.org/stable/modules/linear_model.html',
    ]),
  ] },
]

const content: PlanetContent = planet({
  id: 'regularization', title: 'Regularization', subtitle: 'Penalties that control complexity: ridge shrinkage, lasso sparsity and the bias-variance trade-off',
  intro: r`Regularization is how a flexible model is kept from fitting noise. This planet derives the ridge estimator and its spectral shrinkage, the lasso and soft-thresholding, the Bayesian prior interpretation, and the same ideas applied to logistic regression and deep networks — with a lab that shrinks a cubic polynomial in real time.`,
}, chapters)
export default content

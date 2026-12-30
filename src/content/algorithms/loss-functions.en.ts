import { p, h3, eq, def, note, list, table, example, code, quiz, exercises, refs, lab, chart, r, planet } from './helpers'
import type { PlanetContent } from '../types'

const bracket = (m: number): [number, number][] => Array.from({ length: 321 }, (_, i) => { const pred = -6 + i * 0.0375, d = pred - m, a = Math.abs(d); return [pred, d * d] })
const huber = (m: number, delta: number): [number, number][] => Array.from({ length: 321 }, (_, i) => { const pred = -6 + i * 0.0375, d = Math.abs(pred - m); return [pred, d <= delta ? 0.5 * d * d : delta * (d - 0.5 * delta)] })
const absolute = (m: number): [number, number][] => Array.from({ length: 321 }, (_, i) => { const pred = -6 + i * 0.0375; return [pred, Math.abs(pred - m)] })
const sig = (z: number) => (z >= 0 ? 1 / (1 + Math.exp(-z)) : Math.exp(z) / (1 + Math.exp(z)))
const bce = (y: number): [number, number][] => Array.from({ length: 241 }, (_, i) => { const z = -8 + i * 0.0667, s = sig(z); return [z, -(y * Math.log(s) + (1 - y) * Math.log(1 - s))] })

const chapters = [
  { id: 'foundations', title: 'What a Loss Function Does', kind: 'fundamentals' as const, blocks: [
    p(r`A loss function $\ell(\hat y,y)$ measures how wrong a single prediction $\hat y$ is for the observed target $y$. An empirical loss or risk is the average of the per-example losses over the training set; a learning algorithm searches for parameters that make this average small. The loss encodes what "wrong" means — not how the search is done — and so it is one of the most consequential choices in a machine learning system.`),
    def('Loss, empirical risk, regulariser', r`Given a model $f_\theta$ and data $\{(x_i,y_i)\}_{i=1}^n$, the empirical risk is $R_n(\theta)=\frac1n\sum_i\ell(f_\theta(x_i),y_i)$. With regularisation the objective is $J(\theta)=R_n(\theta)+\lambda\Omega(\theta)$, where $\Omega$ is a penalty on complexity (see the Regularization planet).`),
    p(r`The population risk $R(\theta)=\mathbb E_{(X,Y)\sim P}\ell(f_\theta(X),Y)$ is what we really want to minimise, but the distribution $P$ is unknown. Minimising $R_n$ can overfit: the model can memorise noise. Regularisation and validation are the tools that keep the empirical objective a faithful proxy for the population one.`),
    def('Proper scoring rule', r`A loss $\ell(p,y)$ over probabilistic forecasts is proper if the forecast $p=\mathbb P(Y=y\mid x)$ is the unique minimiser of the expected loss $\mathbb E_Y\ell(p,Y)$. Log loss (cross-entropy) and Brier score are proper; accuracy is not, which is why training directly on accuracy leads to poor probability estimates.`),
    note('info', 'Scope', r`We focus on the three families that dominate practice: squared error (regression), binary cross-entropy (classification), and robust variants (absolute, Huber, hinge). All numerical examples are computed with the same functions that run in the interactive laboratory.`),
  ] },
  { id: 'regression', title: 'Squared Error: Convexity, Gradient and the Mean', kind: 'math' as const, blocks: [
    eq('Squared error and its gradient', r`\ell(\hat y,y)=(\hat y-y)^2,\qquad \frac{\partial\ell}{\partial\hat y}=2(\hat y-y),\qquad R_n(\theta)=\frac1n\sum_i(\hat y_i-y_i)^2`),
    p(r`Squared error is the default for regression because it is smooth, convex in the prediction, and its derivative is linear in the error. For a linear model $\hat y=w^{\top}x+b$, the empirical risk is a convex quadratic in the parameters, and its gradient is $\nabla_w R_n=\frac2n\sum_i(\hat y_i-y_i)x_i$ and $\partial R_n/\partial b=\frac2n\sum_i(\hat y_i-y_i)$. Convexity means every stationary point is a global minimum and gradient descent cannot get stuck.`),
    note('proof', 'The minimising constant prediction is the mean', r`Minimise $\frac1n\sum_i(p-y_i)^2$ over $p$. The derivative is $\frac2n\sum_i(p-y_i)=2(p-\bar y)$, which vanishes at $p=\bar y$ and changes sign from negative to positive there, so $p=\bar y$ is the unique minimiser. For absolute error the minimiser is any median; for Huber loss it is the Huber location between the two.`),
    p(r`**Sensitivity to outliers.** A residual of 10 contributes 100 to the squared loss but only 10 to the absolute loss. A single large error can therefore dominate the average and pull the fitted line toward it. The influence function of squared loss is unbounded: $\psi(r)=r$ grows without limit.`),
    h3('From least squares to likelihood'),
    p(r`Suppose $y_i=w^{\top}x_i+b+\varepsilon_i$ with $\varepsilon_i\sim N(0,\sigma^2)$ independent. The negative log-likelihood is $\frac{1}{2\sigma^2}\sum_i(y_i-\hat y_i)^2+\frac n2\log(2\pi\sigma^2)$, which is proportional to the squared error. Least squares is therefore maximum likelihood under additive Gaussian noise. If noise has heavier tails, for example Laplace noise, the negative log-likelihood is proportional to the absolute error; this gives the robustness of the L1 loss a principled foundation.`),
    table('Regression losses compared', ['Loss', 'Formula', 'Derivative', 'Minimiser of constant', 'Robust?'], [
      ['Squared', '$(\\hat y-y)^2$', '$2(\\hat y-y)$', 'Mean', 'No — unbounded influence'],
      ['Absolute', '$|\\hat y-y|$', '$\\operatorname{sign}(\\hat y-y)$', 'Median', 'Yes — bounded influence'],
      ['Huber (δ)', 'quadratic for $|r|\\le\\delta$, linear beyond', 'clipped at ±δ', 'Huber location', 'Yes for large residuals'],
      ['Quantile τ', '$\\rho_\\tau(r)=r(\\tau-\\mathbb 1[r<0])$', '$\\tau$ or $\\tau-1$', 'τ-quantile', 'Yes'],
      ['Negative log-likelihood', '$-\\log p(y\\mid x)$', 'model-specific', 'model mean/mode', 'Depends on noise model'],
    ]),
    example('One analytic gradient-descent step on a small regression',
      'Fit ŷ = b + w x to the four points (1, 2), (2, 4), (3, 5), (4, 8) using one gradient step on the squared loss from b₀ = 0, w₀ = 0 with step η = 0.05.',
      ['n = 4; initial b = w = 0'],
      r`R_n(b,w)=\frac14\sum_i(b+wx_i-y_i)^2,\quad \frac{\partial R_n}{\partial b}=\frac2n\sum_i(\hat y_i-y_i),\quad \frac{\partial R_n}{\partial w}=\frac2n\sum_i(\hat y_i-y_i)x_i`,
      ['Start: ŷ = (0,0,0,0), residuals ŷ − y = (−2, −4, −5, −8).', r`$\partial R_n/\partial b=2\cdot(-19)/4=-9.5$, $\partial R_n/\partial w=2(-2-8-15-32)/4=-28.5$.`, r`$b_1=0-0.05(-9.5)=0.475$, $w_1=0-0.05(-28.5)=1.425$.`, r`$R_n(0)= (4+16+25+64)/4=27.25$; $R_n(b_1,w_1)=0.9646875$.`],
      r`One step gives $b_1=0.475$, $w_1=1.425$ and reduces the mean squared error from 27.25 to 0.9647.`,
      r`The steepest-descent direction is orthogonal to the level set of the quadratic; with a larger step the decrease would overshoot. The exact OLS solution for these points is $b=0$, $w=1.9$ with MSE 0.175.`),
    chart({ title: 'Squared, absolute and Huber loss compared at y = 1', xLabel: 'prediction ŷ', yLabel: 'loss', caption: 'Squared error (teal parabola) blows up for large residuals; absolute error (pink V) grows linearly; Huber with δ = 1 (yellow) is quadratic near the target and linear far from it, capping the influence of an outlier.', series: [{ name: 'squared (ŷ − 1)²', pts: bracket(1), kind: 'line' }, { name: 'absolute |ŷ − 1|', pts: absolute(1), kind: 'line' }, { name: 'Huber δ = 1', pts: huber(1, 1), kind: 'line' }] }),
    p(r`**Scale and weighting.** Squared error is in the units of the target squared; its root, the RMSE, is in target units. Weighting examples multiplies each squared error by a non-negative weight, which is equivalent to replicating or importance-weighting the data.`),
  ] },
  { id: 'classification', title: 'Classification Losses: Cross-Entropy, Margin and Calibration', kind: 'concepts' as const, blocks: [
    eq('Binary cross-entropy for a probabilistic classifier', r`\ell(p,y)=-\big[y\log p+(1-y)\log(1-p)\big],\qquad p=\sigma(z)=\frac{1}{1+e^{-z}}`),
    p(r`Cross-entropy is the negative log-probability that the model assigns to the true class. It is derived by maximum likelihood: for independent Bernoulli labels with predicted probabilities $p_i$, the log-likelihood is $\sum_i[y_i\log p_i+(1-y_i)\log(1-p_i)]$, and minimising the negative average is maximum likelihood. With a linear logit $z=w^{\top}x+b$ it is convex in the parameters and its gradient is $\nabla_w R_n=\frac1n\sum_i(\sigma(w^{\top}x_i+b)-y_i)x_i$ — the residual times the input, the same shape as least squares but with a probability residual.`),
    note('proof', 'Why cross-entropy is convex in the logits', r`Each term is $\log(1+e^{z})-y z$ for $y\in\{0,1\}$ (the two cases of $-\log p$ and $-\log(1-p)$ collapse to this form). The derivative is $\sigma(z)-y$; the second derivative is $\sigma(z)(1-\sigma(z))>0$. A positive second derivative in $z$ makes each term convex, and since $z$ is linear in the parameters the composition is convex.`),
    chart({ title: 'Binary cross-entropy as a function of the logit, for y = 1 and y = 0', xLabel: 'logit z', yLabel: 'loss −log p(y)', caption: 'For a positive label (teal) the loss falls smoothly to 0 as z grows and rises linearly as z becomes very negative; for a negative label (pink) it is mirrored. Both are convex in z and cross at z = 0 with value ln 2.', series: [{ name: 'y = 1: −log σ(z)', pts: bce(1), kind: 'line' }, { name: 'y = 0: −log(1 − σ(z))', pts: bce(0), kind: 'line' }] }),
    p(r`**Hinge loss and margins.** The support vector machine minimises the sum of hinge losses $\ell(\hat y,y)=\max(0,1-\hat y y)$ over signed predictions $\hat y$ with $y\in\{-1,+1\}$, subject to a norm penalty. The hinge loss is zero once a point is on the correct side of the margin by at least 1 and linear before that. It encourages a margin but gives no calibrated probabilities.`),
    eq('Hinge loss and logistic loss compared', r`\ell_{\text{hinge}}(z,y)=\max(0,1-y z),\qquad \ell_{\log}(z,y)=\log\big(1+e^{-y z}\big)`),
    p(r`Both are surrogate losses for the 0–1 error $\mathbb 1[y z<0]$: they are upper bounds on the number of mistakes (up to constants) and are convex, which makes them optimisable. Logistic loss is a smooth upper bound and corresponds to conditional maximum likelihood; hinge loss is not differentiable at the margin $yz=1$ and needs subgradient methods or the dual formulation.`),
    table('Classification losses', ['Loss', 'Per-example formula', 'Key property', 'Trained model'], [
      ['Logistic / cross-entropy', '$-\\log\\sigma(yz)=\\log(1+e^{-yz})$', 'Proper; calibrated probabilities', 'Logistic regression'],
      ['Hinge', '$\\max(0,1-yz)$', 'Margin; sparse support vectors', 'Linear SVM'],
      ['Exponential', '$e^{-yz}$', 'AdaBoost surrogate; punishes large negative margins', 'AdaBoost'],
      ['0–1 error', '$\\mathbb 1[yz<0]$', 'Target quantity; not convex or smooth', 'Not optimised directly'],
      ['Brier score', '$(p-y)^2$', 'Proper for probabilities', 'Probability forecasts'],
    ]),
    example('Cross-entropy versus squared error on one point',
      'For y = 1 and logit z = 2 (p = σ(2) ≈ 0.8808) compare the binary cross-entropy with the squared error (p − y)² and the hinge loss evaluated at the same margin z.',
      ['y = 1, z = 2'],
      r`-\log p=\log(1+e^{-2})\approx0.1269,\qquad (p-1)^2\approx0.0142,\qquad \max(0,1-z)=0`,
      ['σ(2) = 1/(1 + e⁻²) = 0.8808.', '−log σ(2) = log(1 + e⁻²) = log(1.1353) = 0.1269.', '(p − 1)² = (−0.1192)² = 0.0142.', 'Hinge at yz = 2: max(0, 1 − 2) = 0.'],
      'Cross-entropy 0.1269, squared error 0.0142 (not a proper loss for probabilities and dominated by the linear term), hinge 0.',
      'A correct confident prediction is cheap under all three, but only cross-entropy keeps working on the calibrated probability scale near 0 and 1.'),
  ] },
  { id: 'robust', title: 'Robust Losses, Class Imbalance and Label Noise', kind: 'advanced' as const, blocks: [
    p(r`**Huber loss.** Huber combines the quadratic behaviour of squared error near zero with the linear behaviour of absolute error for large residuals.`),
    eq('Huber loss with threshold δ', r`\rho_\delta(r)=\begin{cases}\tfrac12 r^2 & |r|\le\delta\\ \delta(|r|-\tfrac12\delta) & |r|>\delta\end{cases},\qquad \psi_\delta(r)=\operatorname{clip}(r,-\delta,\delta)`),
    p(r`The derivative is the residual clipped to $[-δ,δ]$, so a single outlier contributes at most $δ$ to the estimating equation — bounded influence (for a fitted location the shift it can cause is $O(δ/n)$, not a fixed $δ$). δ trades efficiency under Gaussian noise (small δ discards information from normal residuals) against robustness (large δ returns to squared error). A common rule is $δ=1.345\hat\sigma$ for 95% Gaussian efficiency, where $\hat\sigma$ is a robust scale estimate such as 1.4826 × MAD.`),
    p(r`**Class imbalance.** With one positive per thousand negatives, cross-entropy is dominated by the negative examples and the model simply predicts the majority class. The standard remedy is to re-weight the loss: the positive class gets weight $w_+=n_{\text{neg}}/n_{\text{pos}}$ or a cost-sensitive weight, or use focal loss $\ell=-(1-p_t)^\gamma\log p_t$, which down-weights examples the model already classifies easily and focuses on hard, misclassified ones.`),
    p(r`**Label noise.** If labels are flipped with probability $\eta$, the Bayes-optimal classifier for the noisy labels is the clean one only when the noise is symmetric ($\eta<0.5$), and the cross-entropy is then consistent. Robust losses can bound the damage from asymmetric noise, but no loss is immune if the noise rate is very high.`),
    eq('Sample-weighted and focal loss', r`R_n(\theta)=\frac1n\sum_i w_i\,\ell(f_\theta(x_i),y_i),\qquad \ell_{\text{focal}}=-(1-p_t)^\gamma\log p_t,\quad p_t=\begin{cases}p&y=1\\1-p&y=0\end{cases}`),
    example('Mean versus Huber location for contaminated data',
      'The targets are 1, 2, 3, 4, 100. Compare the squared-error optimum, the absolute-error optimum and the Huber loss with δ = 1.',
      ['data 1, 2, 3, 4, 100 (n = 5)'],
      r`\hat p_{\text{squared}}=\frac1n\sum y_i,\qquad \hat p_{\text{absolute}}=\operatorname{median}(y),\qquad \psi_\delta(r)=\operatorname{clip}(r,-\delta,\delta)`,
      ['Mean = (1+2+3+4+100)/5 = 22.', 'Sorted data: median = 3.', 'At p = 3 the residuals are (−2, −1, 0, 1, 97); clipping them at ±1 gives (−1, −1, 0, 1, 1), whose sum is 0, so p = 3 is also the Huber optimum.', 'Squared loss at 22: (441+400+361+324+6084)/5 = 1522; at 3: (4+1+0+1+9409)/5 = 1883 — squared loss prefers 22.'],
      'Squared: 22; absolute: 3; Huber (δ = 1): exactly 3 here, robust to the single outlier 100.',
      'The single contaminated value moves the mean by 19 units but the median not at all; Huber compromises in between.'),
  ] },
  { id: 'applications', title: 'Applications, Practical Pitfalls and References', kind: 'applications' as const, blocks: [
    p(r`**Regression.** Squared error underlies ordinary least squares, Gaussian noise models, and the MSE reported by most regression metrics. MAE is reported alongside it when outliers are expected. Huber is used in robust statistics and in the Huber gradient of reinforcement-learning value regression.`),
    p(r`**Classification.** Logistic regression, softmax cross-entropy for multiclass problems, and the margins of support vector machines are the core losses. The softmax cross-entropy generalises the binary formula: $\ell(\hat p,y)=-\log \hat p_y$ where $\hat p_j=e^{z_j}/\sum_k e^{z_k}$.`),
    chart({ title: 'Worked example: squared-error descent from (b, w) = (0, 0)', xLabel: 'gradient-descent iteration', yLabel: 'residuals at the four points', caption: 'One step from b = 0, w = 0 with step 0.05 gives b = 0.475, w = 1.425 and drops the mean squared error from 27.25 to 0.9647. Further steps with the same fixed step would reduce it further; the bar heights show the residual ŷ − y after the first step: (0.475−2, 1.9−4, 3.325−5, 4.75−8).', series: [{ name: 'residual after step 1', pts: [[1, -1.525], [2, -2.1], [3, -1.675], [4, -3.25]], kind: 'bar' }] }),
    p(r`**Generation and structured outputs.** Negative log-likelihood of a sequence (token-level cross-entropy) is the training objective for language models; in combinatorial optimisation, a surrogate loss (such as the structured hinge) upper-bounds the task loss.`),
    p(r`**Ranking.** Losses such as pairwise logistic and listwise softmax compare scores of items relative to each other rather than predictions to fixed targets.`),
    list([
      'Pitfall: comparing losses across models. Squared error and log loss have different units and scales; compare models that share the same loss and report the relevant derived metric.',
      'Pitfall: using accuracy as a training loss. It has zero gradient almost everywhere; use a convex surrogate.',
      'Pitfall: reporting an unweighted cross-entropy on imbalanced data. A model that predicts the majority class can have tiny loss and zero minority recall.',
      'Pitfall: forgetting the factor 1/n or 1/2n in the gradient. This only rescales the learning rate, but a mismatch between the written loss and the coded gradient breaks explanations and tuning.',
      'Numerical note: compute $\log(1+e^{z})$ as $\operatorname{softplus}(z)$ (for $z>0$: $z+\log(1+e^{-z})$) to avoid overflow, and clamp probabilities for $\log$ in code that runs on logits.',
    ]),
    note('warn', 'Loss and data are one model', r`A low training loss proves nothing about generalisation. The empirical risk is computed on the same data the model was tuned on; report held-out loss on a separate validation or test set, and be explicit about which one you quote.`),
  ] },
  { id: 'lab', title: 'Interactive Lab: Reading Loss Curves', kind: 'lab' as const, blocks: [
    p(r`The laboratory plots each loss of the prediction error and shows how the loss curve's shape encodes its robustness. It then confronts four losses — squared, absolute, Huber and binary cross-entropy — with the same synthetic data set, showing the empirical risk of a linear model and the residuals it charges.`),
    list([
      'With squared error and y = 1, move ŷ from 1 to 4 and record the values 0, 1, 4, 9. Note that the curve is a parabola touching zero at ŷ = y.',
      'Switch to absolute error: the curve is a V with the same minimum and a constant slope. Then Huber: the transition at |ŷ − y| = δ is visible.',
      'Binary cross-entropy: move the logit z away from the correct side; the loss grows linearly for larger |z|, which is why confident mistakes are heavily penalised.',
      'Set w = 0 and b = 0 on the data plot, then increase w until the residuals are balanced; reduce the empirical risk and check that the residuals change sign.',
    ], true),
    lab(),
    note('info', 'What the lab computes', r`The curves are pointwise evaluations of the closed-form losses; the empirical risk on the right is the mean of the per-example loss with the sigmoid link for classification. The gradient-descent trace uses the analytic gradient with a fixed step of 0.08 for 0–30 iterations.`),
  ] },
  { id: 'practice', title: 'Knowledge Check, Exercises and Academic Library', kind: 'practice' as const, blocks: [
    quiz([
      { q: 'The minimiser of the squared error for a constant prediction is', options: ['the median', 'the mean', 'the mode', 'zero'], correct: 1, why: 'Differentiate the mean squared error: it vanishes at the sample mean.' },
      { q: 'The derivative of $\\log(1+e^{z}) - y z$ with respect to $z$ is', options: ['$\\sigma(z)-y$', '$\\sigma(z)+y$', '$z-y$', '$y\\sigma(z)$'], correct: 0, why: 'The derivative of log(1 + e^z) is σ(z).' },
      { q: 'Which loss is an upper bound (surrogate) for the 0–1 error?', options: ['Hinge loss', 'Squared error on the raw label', 'Cross-entropy only', 'None'], correct: 0, why: 'Hinge loss is ≥ 1 when the prediction is on the wrong side and 0 otherwise.' },
      { q: 'Huber loss behaves like which loss for large residuals?', options: ['Squared', 'Absolute', 'Exponential', 'Hinge'], correct: 1, why: 'It grows linearly beyond δ, limiting the influence of outliers.' },
      { q: 'For y = 1 and z = 0 (p = 0.5), the binary cross-entropy is', options: ['0', '0.5', 'ln 2 ≈ 0.693', '1'], correct: 2, why: '−log 0.5 = ln 2.' },
      { q: 'Why does a model trained with cross-entropy on 99% negative data tend to predict negative?', options: ['The loss is convex', 'The unweighted objective is dominated by the majority class', 'Cross-entropy is not proper', 'The gradient is zero'], correct: 1, why: 'Without class weights the majority-class solution minimises the average loss.' },
      { q: 'Under additive Gaussian noise, least squares is', options: ['the maximum likelihood estimate', 'a robust estimator', 'unbiased but inconsistent', 'the same as hinge loss'], correct: 0, why: 'The Gaussian negative log-likelihood is the squared error up to constants.' },
      { q: 'Focal loss with γ > 0', options: ['up-weights easy examples', 'down-weights easy examples and focuses on hard ones', 'is not a proper loss', 'only works for regression'], correct: 1, why: 'The (1 − p_t)^γ factor reduces the loss for well-classified examples.' },
    ]),
    exercises([
      { level: 'basic', q: 'Compute the mean squared error of predictions (1, 3, 5) against targets (2, 3, 4).', answer: 'Errors (1, 0, −1); MSE = (1 + 0 + 1)/3 = 2/3 ≈ 0.667.' },
      { level: 'basic', q: 'Compute the binary cross-entropy for y = 0 and p = 0.8.', answer: '−log(0.2) ≈ 1.609.' },
      { level: 'intermediate', q: 'Show that for a linear model the squared-error risk is convex in the weights.', answer: 'R(w) = (1/n)‖Xw − y‖²; its Hessian is (2/n)XᵀX, positive semidefinite, so R is convex.' },
      { level: 'intermediate', q: 'For y = 1 and z = 2, compare the logistic loss, the hinge loss and the 0–1 loss.', answer: 'Logistic ≈ 0.1269, hinge max(0, 1 − 2) = 0, 0–1 = 0 (prediction correct).' },
      { level: 'intermediate', q: 'The values 2, 3, 4, 5, 30 are observed with δ = 1.5 Huber loss. Would the fit be closer to the mean or to the median?', answer: 'Closer to the median: the outlier is clipped at δ, so its influence is bounded; the mean is 8.8 and the median 4.' },
      { level: 'challenge', q: 'Derive the gradient of the multiclass softmax cross-entropy with respect to the logits $z_j$.', hint: 'Let p_j = softmax(z)_j and the true class be c.', answer: '∂(−log p_c)/∂z_j = p_j − 1[j = c].' },
      { level: 'challenge', q: 'Prove that the class-weighted binary cross-entropy with positive weight w₊ = n_neg/n_pos has a Bayes-optimal classifier for balanced accuracy rather than plain accuracy.', hint: 'Each class contributes equally to the weighted risk.', answer: 'By weighting examples of class 1 by n_neg/n_pos, the total weight of the two classes is equal, so minimising the weighted risk minimises the average of the per-class error rates (balanced accuracy loss).' },
    ]),
    refs([
      'Hastie, T., Tibshirani, R. and Friedman, J. (2009). The Elements of Statistical Learning (2nd ed.). Springer. Chapter 7 on model assessment and Section 12 on support vector machines (hinge loss). ISBN 978-0-387-84857-0.',
      'Bishop, C. M. (2006). Pattern Recognition and Machine Learning. Springer. Section 4.3 on probabilistic discriminative models and cross-entropy. ISBN 978-0-387-31073-2.',
      'Huber, P. J. (1964). Robust estimation of a location parameter. Annals of Mathematical Statistics, 35(1), 73-101. https://doi.org/10.1214/aoms/1177703732',
      'Boyd, S. and Vandenberghe, L. (2004). Convex Optimization. Cambridge University Press. Chapter 3 on convex functions and Section 11 on convex optimisation problems. https://web.stanford.edu/~boyd/cvxbook/',
      'Lin, T.-Y., Goyal, P., Girshick, R., He, K. and Dollár, P. (2017). Focal loss for dense object detection. ICCV 2017, 2980-2988. https://arxiv.org/abs/1708.02002',
      'Gneiting, T. and Raftery, A. E. (2007). Strictly proper scoring rules, prediction, and estimation. Journal of the American Statistical Association, 102(477), 359-378. https://doi.org/10.1198/016214506000001437',
      'PyTorch documentation: Loss Functions. https://pytorch.org/docs/stable/nn.html#loss-functions',
    ]),
  ] },
]

const content: PlanetContent = planet({
  id: 'loss-functions', title: 'Loss Functions', subtitle: 'Squared error, cross-entropy, margins and robust losses — what a model is asked to minimise',
  intro: r`A loss function tells an algorithm what "wrong" means. This planet works through squared error and its mean-minimising property, cross-entropy and its gradient, hinge margins, Huber robustness and class-imbalance tricks, with numerical examples and a lab where every curve and risk is recomputed from sliders.`,
}, chapters)
export default content

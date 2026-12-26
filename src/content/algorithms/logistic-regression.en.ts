import type { PlanetContent, Chapter } from '../types'
const r = String.raw
const chapters: Chapter[] = [
 { id: 'idea', title: 'What logistic regression does', kind: 'fundamentals', blocks: [
  { t: 'p', text: 'Logistic regression is a classifier for a binary response. It models the probability that the label is 1 as a function of the features, then applies a threshold to reach a decision. Despite its name it is used for classification.' },
  { t: 'def', term: 'Odds and log-odds', text: 'For a probability p strictly between 0 and 1, the odds are p/(1-p). The log-odds (logit) is the natural logarithm of the odds.' }] },
 { id: 'math', title: 'Model, likelihood and gradient', kind: 'math', blocks: [
  { t: 'eq', label: 'Model', tex: r`p_i=\sigma(z_i)=\frac{1}{1+e^{-z_i}},\qquad z_i=\beta_0+\boldsymbol\beta^{\top}\mathbf x_i` },
  { t: 'eq', label: 'Linear in the log-odds', tex: r`\log\frac{p_i}{1-p_i}=z_i` },
  { t: 'p', text: 'Assume the labels are independent Bernoulli variables given the features. Taking the negative mean logarithm of the likelihood gives the cross-entropy loss.' },
  { t: 'eq', label: 'Cross-entropy', tex: r`J(\beta)=-\frac1n\sum_{i=1}^{n}\left[y_i\log p_i+(1-y_i)\log(1-p_i)\right]` },
  { t: 'p', text: r`Derivation: $\sigma'(z)=\sigma(z)(1-\sigma(z))$, so the chain rule gives $\partial J_i/\partial z_i=p_i-y_i$. Since $\partial z_i/\partial\beta_j=x_{ij}$, averaging over the data gives the gradient below, with $x_{i0}=1$.` },
  { t: 'eq', label: 'Gradient descent', tex: r`\beta_j\leftarrow\beta_j-\frac{\eta}{n}\sum_{i=1}^{n}(p_i-y_i)\,x_{ij}` },
  { t: 'note', kind: 'warn', title: 'Assumptions and failure cases', text: 'The log-odds must be adequately linear in the features used, and observations independent. If the classes are perfectly separable, unregularised maximum-likelihood coefficients do not exist: they grow without bound. Strong collinearity makes individual coefficients unstable.' }] },
 { id: 'examples', title: 'Worked examples', kind: 'concepts', blocks: [
  { t: 'example', title: 'One prediction', problem: 'Find the probability and loss for an observation with label 1.', given: ['β₀ = -4, β₁ = 1.5', 'x = 3, y = 1'], formula: r`p=\sigma(\beta_0+\beta_1x)`, steps: ['z = -4 + 1.5 × 3 = 0.5', 'p = 1 / (1 + e^(-0.5)) = 0.622459', 'loss = -ln(0.622459) = 0.474077'], answer: 'p = 0.622459, loss = 0.474077', interpretation: 'At threshold 0.5 the predicted class is 1.' },
  { t: 'example', title: 'One gradient step', problem: 'Update both coefficients once, starting from zero.', given: ['(x, y) = (1, 0) and (2, 1)', 'η = 1'], formula: r`\beta\leftarrow\beta-\eta\nabla J`, steps: ['Both probabilities are 0.5; the loss is ln 2 = 0.693147', 'Intercept gradient = (0.5 - 0.5) / 2 = 0', 'Slope gradient = (0.5 × 1 - 0.5 × 2) / 2 = -0.25', 'New β₀ = 0 and β₁ = 0.25', 'New loss = 0.650008'], answer: 'β₀ = 0, β₁ = 0.25', interpretation: 'The loss fell from 0.693147 to 0.650008.' }] },
 { id: 'deeper', title: 'Likelihood, regularisation and practice', kind: 'advanced', blocks: [
  { t: 'p', text: 'Objectives: derive the loss from the likelihood, fit by gradient descent and judge a threshold. Prerequisites: partial derivatives, logarithms and basic probability.' },
  { t: 'eq', label: 'Bernoulli likelihood (maximise it; its negative mean log is J)', tex: r`L(\beta)=\prod_{i=1}^{n}p_i^{y_i}(1-p_i)^{1-y_i}` },
  { t: 'code', lang: 'text', code: 'w = 0, b = 0\nrepeat for each epoch:\n  p_i = sigmoid(b + w · x_i) for all i\n  g_w = mean((p_i - y_i) x_i);  g_b = mean(p_i - y_i)\n  w = w - lr g_w;  b = b - lr g_b\nreturn w, b', caption: 'Batch gradient descent: O(n d) per epoch for n rows and d features.' },
  { t: 'eq', label: 'L2 and L1 penalties (intercept usually unpenalised)', tex: r`J_{L2}=J+\frac{\lambda}{2}\lVert\mathbf w\rVert_2^2,\qquad J_{L1}=J+\lambda\lVert\mathbf w\rVert_1` },
  { t: 'p', text: 'L2 shrinks coefficients smoothly; L1 can set some exactly to zero. Standardise features before penalising, using training data only.' },
  { t: 'eq', label: 'Softmax regression for K classes', tex: r`P(y=k\mid\mathbf x)=\frac{e^{z_k}}{\sum_{j=1}^{K}e^{z_j}}` },
  { t: 'p', text: 'One-vs-rest instead fits K separate binary models; their probabilities need not sum to 1.' },
  { t: 'list', items: ['Lowering the threshold cannot reduce recall, but it usually admits more false positives. Choose it on validation data.', 'With class imbalance, accuracy can mislead: report precision, recall and the confusion matrix.', 'A linear boundary cannot separate XOR-like patterns without added features such as interactions.', 'The laboratory is unregularised and binary; its threshold slider defaults to 0.5 and can be moved for exploration. In practice, choose a threshold on validation data, not on the final test set.'] }] },
 { id: 'lab', title: 'Laboratory (synthetic data)', kind: 'lab', blocks: [
  { t: 'p', text: 'The laboratory uses seeded synthetic points, not real measurements. Change the class gap, learning rate, epochs and threshold and compare training and test results.' }, { t: 'lab' }] },
 { id: 'practice', title: 'Practice', kind: 'practice', blocks: [
  { t: 'quiz', items: [{ q: 'What is linear in logistic regression?', options: ['The probability', 'The log-odds', 'The loss'], correct: 1, why: 'The logit of p equals the linear score.' }] },
  { t: 'exercises', items: [{ level: 'basic', q: 'What probability corresponds to z = 0?', answer: '0.5, since σ(0) = 1/2.' }, { level: 'intermediate', q: 'How does raising the threshold affect recall?', answer: 'Recall cannot increase, because no new observations become predicted positives.' }] },
  { t: 'refs', items: ['Cox, D. R. (1958). The regression analysis of binary sequences. Journal of the Royal Statistical Society, Series B, 20(2), 215–242. Primary research paper. https://doi.org/10.1111/j.2517-6161.1958.tb00292.x', 'Hastie, T., Tibshirani, R. and Friedman, J. (2009). The Elements of Statistical Learning, 2nd ed., section 4.4. Springer. Textbook. https://doi.org/10.1007/978-0-387-84858-7', 'Bishop, C. M. (2006). Pattern Recognition and Machine Learning, section 4.3. Springer. Textbook. https://www.microsoft.com/en-us/research/people/cmbishop/prml-book/'] }] }]
const content: PlanetContent = { id: 'logistic-regression', language: 'en', title: 'Logistic Regression', subtitle: 'Probabilities, cross-entropy and decision thresholds', intro: 'Model a binary outcome, derive the loss gradient and check two calculations by hand.', chapters }
export default content

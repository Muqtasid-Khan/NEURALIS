import { p, h3, eq, def, note, list, table, example, code, quiz, exercises, refs, chart, r, planet } from './helpers'

const posterior = (q: number) => 0.95 * q / (0.95 * q + 0.1 * (1 - q))

export default planet({
  id: 'probability',
  title: 'Probability Theory',
  subtitle: 'Events, random variables, expectation and Bayes’ theorem',
  intro: 'Reason about uncertainty from a small set of axioms. This guide builds probability from sample spaces and conditional probability through random variables, expectation, variance, common distributions, the law of large numbers, the central limit theorem and Bayesian inference, with worked calculations and simulation code.',
}, [
  { id: 'idea', title: 'Sample spaces, axioms and conditioning', kind: 'fundamentals', blocks: [
    p(r`Probability begins with an **experiment** whose outcome is uncertain. The set of all possible outcomes is the **sample space** $\Omega$. An **event** $A$ is a subset of $\Omega$, and $A^c$ denotes its complement. Two events are **disjoint** (mutually exclusive) when $A\cap B=\varnothing$. A fair die has $\Omega=\{1,2,3,4,5,6\}$; the event "even" is $\{2,4,6\}$.`),
    p(r`A probability measure $P$ assigns a number to each event and satisfies Kolmogorov's three axioms. Everything else, including the addition rule and the complement rule, is a consequence of these axioms.`),
    eq('Kolmogorov axioms', r`P(A)\ge0,\qquad P(\Omega)=1,\qquad P\!\left(\bigcup_{i=1}^{\infty}A_i\right)=\sum_{i=1}^{\infty}P(A_i)\ \text{for disjoint }A_i`),
    p(r`From the axioms, $P(\varnothing)=0$, $P(A^c)=1-P(A)$, and for any two events $P(A\cup B)=P(A)+P(B)-P(A\cap B)$. The last term corrects for double counting the overlap, which is why adding probabilities of non-disjoint events is a common error.`),
    eq('Complement and addition rules', r`P(A^c)=1-P(A),\qquad P(A\cup B)=P(A)+P(B)-P(A\cap B)`),
    def('Conditional probability and independence', r`For $P(B)>0$, the conditional probability of $A$ given $B$ is $P(A\mid B)=P(A\cap B)/P(B)$. Events $A$ and $B$ are independent when $P(A\cap B)=P(A)P(B)$, equivalently $P(A\mid B)=P(A)$ when $P(B)>0$. Independence is a statement about the model, not about causation.`),
    table('Probability rules and when they apply', ['Rule', 'Formula', 'Condition'], [
      ['Complement', '$P(A^c)=1-P(A)$', 'Always'],
      ['Addition (general)', '$P(A\\cup B)=P(A)+P(B)-P(A\\cap B)$', 'Always'],
      ['Addition (disjoint)', '$P(A\\cup B)=P(A)+P(B)$', 'Only when $A\\cap B=\\varnothing$'],
      ['Multiplication (general)', '$P(A\\cap B)=P(A\\mid B)P(B)$', 'Whenever $P(B)>0$'],
      ['Multiplication (independent)', '$P(A\\cap B)=P(A)P(B)$', 'Only when independent'],
      ['Law of total probability', '$P(A)=\\sum_i P(A\\mid B_i)P(B_i)$', 'When $B_i$ partition $\\Omega$'],
    ]),
    example('At least one head in three tosses', 'Three fair coins are tossed. Find the probability of at least one head.', ['$\\Omega$ has $2^3=8$ equally likely outcomes', 'the complement is TTT'], r`P(\text{at least one head})=1-P(\text{TTT})`, [
      r`Each outcome has probability $1/8$, so $P(\text{TTT})=1/8$.`,
      r`By the complement rule, $P(\text{at least one head})=1-1/8=7/8$.`,
      r`Equivalently, count the seven outcomes that contain at least one H.`,
    ], '$7/8=0.875$', 'Taking the complement is usually shorter than listing favourable outcomes one by one.'),
    note('warn', 'Disjoint is not the same as independent', r`If $A$ and $B$ are disjoint and both have positive probability, then $P(A\cap B)=0\ne P(A)P(B)$, so they are strongly dependent: observing $A$ rules out $B$. Confusing these two ideas is a frequent source of errors in risk calculations.`),
  ] },

  { id: 'math', title: 'Bayes’ theorem, random variables and moments', kind: 'math', blocks: [
    p(r`Writing the intersection $A\cap B$ in two ways, $P(A\cap B)=P(A\mid B)P(B)=P(B\mid A)P(A)$, gives Bayes' theorem. Splitting the denominator with the law of total probability over $B$ and $B^c$ gives the form used in diagnostics and Bayesian updating.`),
    eq('Bayes’ theorem', r`P(A\mid B)=\frac{P(B\mid A)P(A)}{P(B)}=\frac{P(B\mid A)P(A)}{P(B\mid A)P(A)+P(B\mid A^c)P(A^c)}`),
    p(r`Here $P(A)$ is the **prior** probability, $P(B\mid A)$ the **likelihood**, $P(A\mid B)$ the **posterior** probability, and $P(B)$ the **marginal likelihood** or evidence. The posterior is proportional to prior times likelihood; the denominator only normalises the result.`),
    def('Random variable, PMF, PDF and CDF', r`A random variable $X$ is a measurable function from $\Omega$ to $\mathbb{R}$. Its cumulative distribution function is $F(x)=P(X\le x)$. A discrete variable has a probability mass function $p(x)=P(X=x)$ with $\sum_x p(x)=1$. A continuous variable has a density $f(x)\ge0$ with $F(x)=\int_{-\infty}^x f(t)\,dt$ and $\int_{-\infty}^{\infty}f(x)\,dx=1$. A density value is not a probability: probabilities are areas under the density.`),
    eq('Expectation, variance and standard deviation', r`E[X]=\sum_x x\,p(x)\ \text{ or }\ \int_{-\infty}^{\infty}x f(x)\,dx,\qquad \operatorname{Var}(X)=E[(X-E[X])^2]=E[X^2]-(E[X])^2`),
    p(r`Expectation is a weighted average and is **linear**: $E[aX+bY]=aE[X]+bE[Y]$ for any $X,Y$, independent or not. Variance is not linear in general: $\operatorname{Var}(aX+b)=a^2\operatorname{Var}(X)$ and $\operatorname{Var}(X+Y)=\operatorname{Var}(X)+\operatorname{Var}(Y)+2\operatorname{Cov}(X,Y)$. For independent variables the covariance is zero, so variances add.`),
    eq('Covariance, correlation and indicator variance', r`\operatorname{Cov}(X,Y)=E[(X-EX)(Y-EY)]=E[XY]-E[X]E[Y],\qquad \rho_{XY}=\frac{\operatorname{Cov}(X,Y)}{\sigma_X\sigma_Y},\qquad \operatorname{Var}(\mathbf 1_A)=P(A)(1-P(A))`),
    p(r`Correlation $\rho_{XY}\in[-1,1]$ measures linear association only. $\rho=0$ means uncorrelated, which is weaker than independent: let $X$ be uniform on $\{-1,0,1\}$ and $Y=X^2$; then $\operatorname{Cov}(X,Y)=E[X^3]-E[X]E[X^2]=0$ but $Y$ is completely determined by $X$.`),
    table('Common distributions and their moments', ['Distribution', 'Parameters', 'Mean', 'Variance', 'Typical use'], [
      ['Bernoulli', '$p$', '$p$', '$p(1-p)$', 'Single yes/no outcome'],
      ['Binomial $B(n,p)$', '$n$ trials, success $p$', '$np$', '$np(1-p)$', 'Number of successes in $n$ independent trials'],
      ['Geometric', 'success $p$', '$1/p$', '$(1-p)/p^2$', 'Trials until first success'],
      ['Poisson', 'rate $\\lambda$', '$\\lambda$', '$\\lambda$', 'Counts of rare events in a fixed interval'],
      ['Uniform on $[a,b]$', '$a<b$', '$(a+b)/2$', '$(b-a)^2/12$', 'No preferred value in an interval'],
      ['Normal $N(\\mu,\\sigma^2)$', '$\\mu$, $\\sigma^2$', '$\\mu$', '$\\sigma^2$', 'Sums and averages, measurement noise'],
      ['Exponential', 'rate $\\lambda$', '$1/\\lambda$', '$1/\\lambda^2$', 'Waiting time between Poisson events'],
    ]),
    eq('Binomial, Poisson and normal densities', r`P(X=k)=\binom nk p^k(1-p)^{n-k},\qquad P(X=k)=\frac{\lambda^k e^{-\lambda}}{k!},\qquad f(x)=\frac{1}{\sigma\sqrt{2\pi}}\exp\!\left(-\frac{(x-\mu)^2}{2\sigma^2}\right)`),
    note('proof', 'Why Var(X) = E[X²] − (EX)²', r`Expand the square: $E[(X-EX)^2]=E[X^2-2X\,EX+(EX)^2]$. By linearity this equals $E[X^2]-2EX\cdot E[X]+(EX)^2=E[X^2]-(EX)^2$. The proof uses only linearity of expectation, so it holds for discrete and continuous variables alike.`),
    p(r`Two inequalities quantify how much a random variable can deviate from its mean. Markov's inequality only needs a non-negative variable; Chebyshev's inequality follows from Markov applied to $(X-\mu)^2$ and gives a distribution-free bound on the probability of large deviations.`),
    eq('Markov and Chebyshev inequalities', r`P(X\ge a)\le\frac{E[X]}{a}\ (X\ge0,\ a>0),\qquad P(|X-\mu|\ge k\sigma)\le\frac{1}{k^2}`),
  ] },

  { id: 'examples', title: 'Worked examples', kind: 'concepts', blocks: [
    example('A screening test', 'A disease has prevalence 1%. A test has sensitivity 95% and specificity 90%. Find the probability of disease after a positive result.', ['prevalence $P(D)=0.01$', 'sensitivity $P(+\\mid D)=0.95$', 'specificity $P(-\\mid D^c)=0.90$, so $P(+\\mid D^c)=0.10$'], r`P(D\mid +)=\frac{P(+\mid D)P(D)}{P(+\mid D)P(D)+P(+\mid D^c)P(D^c)}`, [
      r`True positives: $0.95\times0.01=0.0095$.`,
      r`False positives: $0.10\times0.99=0.099$.`,
      r`Total positive probability: $P(+)=0.0095+0.099=0.1085$.`,
      r`Posterior: $P(D\mid +)=0.0095/0.1085\approx0.087558$.`,
    ], '$P(D\\mid +)\\approx0.0876$, about 8.8%', 'Although the test is accurate, most positives are false positives because the disease is rare. The posterior depends strongly on the prior.'),
    { t: 'chart', chart: { title: 'Posterior probability against prevalence', xLabel: 'prevalence P(D)', yLabel: 'P(disease | positive)', caption: 'Same test (sensitivity 0.95, false-positive rate 0.10) applied to populations with different prevalence.', series: [{ name: 'posterior', pts: Array.from({ length: 51 }, (_, i): [number, number] => [i / 100, posterior(i / 100)]) }] } },
    example('A fair die: mean and variance', 'Find the mean and variance of a fair six-sided die.', ['faces $1,2,3,4,5,6$ each with probability $1/6$'], r`E[X^2]-(E[X])^2`, [
      r`$E[X]=(1+2+3+4+5+6)/6=21/6=3.5$.`,
      r`$E[X^2]=(1+4+9+16+25+36)/6=91/6\approx15.1667$.`,
      r`$\operatorname{Var}(X)=91/6-(7/2)^2=91/6-49/4=35/12\approx2.9167$.`,
      r`The standard deviation is $\sqrt{35/12}\approx1.7078$.`,
    ], 'Mean $3.5$, variance $35/12\\approx2.9167$', 'The mean need not be a possible outcome. Variance is in squared units, so the standard deviation is easier to interpret.'),
    example('Binomial probability', 'A free-throw shooter succeeds with probability 0.8. In 5 independent attempts, find the probability of exactly 4 successes.', ['$n=5$, $p=0.8$, $k=4$'], r`P(X=k)=\binom nk p^k(1-p)^{n-k}`, [
      r`$\binom54=5$.`,
      r`$p^4(1-p)^1=0.8^4\times0.2=0.4096\times0.2=0.08192$.`,
      r`Multiply: $5\times0.08192=0.4096$.`,
    ], '$P(X=4)=0.4096$', 'Exactly 4 is more likely than all 5 (0.32768) because there are five ways to choose which attempt misses.'),
    example('Uniform waiting time', 'A bus arrives uniformly at random between 0 and 10 minutes after you reach the stop. Find the mean and the probability of waiting more than 7 minutes.', ['$X\\sim U(0,10)$, density $f(x)=1/10$ on $[0,10]$'], r`E[X]=\int_0^{10}x\frac{1}{10}\,dx=5`, [
      r`$E[X]=\left[x^2/20\right]_0^{10}=100/20=5$ minutes.`,
      r`$P(X>7)=\int_7^{10}\frac{1}{10}\,dx=\frac{10-7}{10}=0.3$.`,
      r`Equivalently, the interval $(7,10]$ has length 3 out of the total length 10.`,
    ], 'Mean 5 minutes, $P(X>7)=0.3$', 'For a continuous variable the probability of any single exact value is zero; only intervals have positive probability.'),
    example('Covariance of two indicators', 'Let $X=\\mathbf 1_A$ and $Y=\\mathbf 1_B$ with $P(A)=0.5$, $P(B)=0.4$ and $P(A\\cap B)=0.2$. Find the covariance.', ['indicator variables $\\mathbf 1_A,\\mathbf 1_B$'], r`\operatorname{Cov}(X,Y)=P(A\cap B)-P(A)P(B)`, [
      r`$XY=\mathbf 1_{A\cap B}$, so $E[XY]=P(A\cap B)=0.2$.`,
      r`$E[X]=0.5$ and $E[Y]=0.4$, so $E[X]E[Y]=0.2$.`,
      r`$\operatorname{Cov}(X,Y)=0.2-0.2=0$.`,
      r`Since $P(A\cap B)=0.2=P(A)P(B)$, these two particular indicators are also independent. In general zero covariance does not imply independence; here the two-event structure forces it.`,
    ], '$\\operatorname{Cov}(X,Y)=0$', 'For indicators, covariance equals $P(A\\cap B)-P(A)P(B)$, so zero covariance is exactly the independence condition in this two-event case.'),
  ] },

  { id: 'advanced', title: 'Limit theorems, conditional expectation and Bayesian inference', kind: 'advanced', blocks: [
    p(r`Two limit theorems explain why probability is useful in practice. The **law of large numbers** says that sample averages converge to the expected value as the sample size grows. The **central limit theorem** says that, after standardising, sums and averages of independent variables become approximately normal regardless of the shape of the underlying distribution.`),
    eq('Law of large numbers and central limit theorem', r`\bar X_n=\frac1n\sum_{i=1}^n X_i\ \xrightarrow{\ \text{a.s.}\ }\ \mu,\qquad \frac{\sqrt n(\bar X_n-\mu)}{\sigma}\ \xrightarrow{\ d\ }\ N(0,1)`),
    p(r`The CLT is the reason normal-based confidence intervals and z-tests work for large samples. It requires finite variance and enough independence or weak dependence; it says nothing useful when observations are strongly correlated, have infinite variance, or when $n$ is small and the distribution is very skewed.`),
    eq('Conditional expectation and total expectation', r`E[X\mid Y=y]=\sum_x x\,P(X=x\mid Y=y),\qquad E[X]=E\big[E[X\mid Y]\big]`),
    p(r`Conditional expectation $E[X\mid Y]$ is itself a random variable that depends on $Y$. The **tower property** $E[E[X\mid Y]]=E[X]$ is used throughout statistics, for example in deriving the bias of an estimator or the expected value of a hierarchical model.`),
    p(r`In Bayesian inference the parameter $\theta$ is treated as random. Given a prior $p(\theta)$ and a likelihood $p(x\mid\theta)$, Bayes' theorem gives the posterior $p(\theta\mid x)\propto p(x\mid\theta)p(\theta)$. The **maximum a posteriori** estimate maximises the posterior, while the **maximum likelihood** estimate maximises the likelihood alone, which corresponds to a uniform prior.`),
    eq('Bayesian posterior and maximum likelihood', r`p(\theta\mid x)=\frac{p(x\mid\theta)p(\theta)}{p(x)},\qquad \hat\theta_{\mathrm{MLE}}=\arg\max_\theta p(x\mid\theta)`),
    p(r`The **entropy** $H(p)=-\sum_x p(x)\log p(x)$ measures the average uncertainty of a distribution. The **Kullback–Leibler divergence** $D_{\mathrm{KL}}(p\Vert q)=\sum_x p(x)\log\frac{p(x)}{q(x)}$ measures how much the true distribution $p$ differs from a model $q$; it is non-negative and zero only when $p=q$, but it is not symmetric. Cross-entropy loss in classification is the KL divergence up to an entropy term that does not depend on the model.`),
    eq('Entropy and KL divergence', r`H(p)=-\sum_x p(x)\log p(x),\qquad D_{\mathrm{KL}}(p\Vert q)=\sum_x p(x)\log\frac{p(x)}{q(x)}\ge0`),
    code('python', `import numpy as np

rng = np.random.default_rng(42)          # deterministic seed
n, p = 20, 0.3
x = rng.binomial(1, p, size=(100_000, n))
successes = x.sum(axis=1)
print(successes.mean())                  # close to n*p = 6
print(successes.var())                   # close to n*p*(1-p) = 4.2
print(((successes - 6) / np.sqrt(4.2)).mean(), ((successes - 6) / np.sqrt(4.2)).std())`, 'Monte Carlo check of binomial moments and standardisation.'),
    note('proof', 'Chebyshev from Markov', r`Apply Markov's inequality to the non-negative variable $(X-\mu)^2$ with threshold $a=k^2\sigma^2$: $P((X-\mu)^2\ge k^2\sigma^2)\le E[(X-\mu)^2]/(k^2\sigma^2)=\sigma^2/(k^2\sigma^2)=1/k^2$. This yields $P(|X-\mu|\ge k\sigma)\le1/k^2$ without assuming any particular distribution.`),
    list([
      r`**Base-rate neglect:** ignoring the prior in Bayes' theorem, as in the screening example, badly overestimates the probability of disease after a positive test.`,
      r`**Prosecutor's fallacy:** confusing $P(\text{evidence}\mid\text{innocent})$ with $P(\text{innocent}\mid\text{evidence})$; the two differ by the prior odds.`,
      r`**Gambler's fallacy:** believing independent trials become self-correcting; independence means past outcomes do not change future probabilities.`,
      r`**Correlation is not causation:** dependence between variables can arise from a common cause, selection or reverse causation.`,
    ]),
  ] },

  { id: 'applications', title: 'Where probability enters machine learning', kind: 'applications', blocks: [
    table('Probabilistic tools in machine learning', ['Tool', 'Probability object', 'Typical use'], [
      ['Naive Bayes classifier', 'Bayes’ theorem with conditional independence', 'Text classification, spam filtering, baselines'],
      ['Logistic regression', 'Bernoulli likelihood', 'Binary classification with calibrated probabilities'],
      ['Maximum likelihood', 'Likelihood $p(\\mathcal D\\mid\\theta)$', 'Estimating parameters of regression and deep models'],
      ['Cross-entropy loss', 'Negative log-likelihood / KL divergence', 'Training classifiers and language models'],
      ['Monte Carlo methods', 'Sampling from a distribution', 'Integration, Bayesian posterior approximation, reinforcement learning'],
      ['Bayesian inference', 'Posterior $p(\\theta\\mid\\mathcal D)$', 'Uncertainty quantification, hierarchical models'],
      ['A/B testing', 'Hypothesis tests and confidence intervals', 'Comparing product variants with controlled experiments'],
    ]),
    p(r`The **naive Bayes** classifier applies Bayes' theorem to a feature vector $x=(x_1,\dots,x_d)$ and assumes features are conditionally independent given the class $y$. Then the joint likelihood factorises and the predicted class is $\arg\max_y P(y)\prod_{j=1}^d P(x_j\mid y)$. The independence assumption is rarely true, yet the classifier often works well because the argmax can be correct even when the probability estimates are poor.`),
    eq('Naive Bayes decision rule', r`\hat y=\arg\max_y\ P(y)\prod_{j=1}^d P(x_j\mid y)`),
    p(r`Probabilities are also the language of evaluation. A classifier's predicted probability should be **calibrated**: among predictions of 0.8, roughly 80% should be correct. A model can rank well (high AUC) while being badly calibrated. Calibration curves and proper scoring rules such as log loss and Brier score diagnose this.`),
    note('info', 'Simulation as a check', r`When an exact probability is hard to compute, a Monte Carlo simulation with a fixed seed gives an approximate answer and a sanity check on algebra. Simulate many independent copies, average the indicator of the event of interest, and report the Monte Carlo standard error $\sqrt{\hat p(1-\hat p)/N}$.`),
  ] },

  { id: 'practice', title: 'Practice and references', kind: 'practice', blocks: [
    quiz([
      { q: 'Disjoint events with positive probability are:', options: ['independent', 'dependent', 'certain', 'complements only if they cover the sample space'], correct: 1, why: 'Their intersection has probability 0, which cannot equal the positive product $P(A)P(B)$.' },
      { q: 'If $P(A)=0.4$, $P(B)=0.5$ and $P(A\\cap B)=0.2$, what is $P(A\\cup B)$?', options: ['0.9', '0.7', '0.2', '0.6'], correct: 1, why: 'Addition rule: $0.4+0.5-0.2=0.7$.' },
      { q: 'A test has sensitivity 0.95 and specificity 0.90 in a population with prevalence 0.01. Roughly what is $P(D\\mid +)$?', options: ['About 8.8%', 'About 50%', 'About 95%', 'About 1%'], correct: 0, why: 'True positives 0.0095 divided by total positives 0.1085 is about 0.0876.' },
      { q: 'For a fair die, what is $\\operatorname{Var}(X)$?', options: ['3.5', '2.9167', '15.1667', '1.7078'], correct: 1, why: '$E[X^2]-(EX)^2=91/6-12.25=35/12\\approx2.9167$.' },
      { q: 'Which statement is always true?', options: ['Independent variables are uncorrelated', 'Uncorrelated variables are independent', 'Zero covariance implies zero variance', 'Correlation greater than 1 is possible for heavy tails'], correct: 0, why: 'Independence implies zero covariance; the converse fails in general.' },
      { q: 'A density function $f(x)$ can take a value greater than 1 because:', options: ['It is a probability of a single point', 'It is a rate per unit of $x$ and only integrals over intervals are probabilities', 'Probabilities are not bounded by 1', 'The distribution must be discrete'], correct: 1, why: 'A density is not a probability; a narrow interval can have height above 1 while its area stays at most 1.' },
      { q: 'Quadrupling the sample size in a Monte Carlo estimate typically changes its standard error by a factor of:', options: ['1/4', '1/2', '2', 'No change'], correct: 1, why: 'Monte Carlo standard error scales as $1/\\sqrt N$, so $\\sqrt 4=2$ in the denominator.' },
      { q: 'The KL divergence $D_{\\mathrm{KL}}(p\\Vert q)$ is:', options: ['Symmetric in $p$ and $q$', 'Always negative', 'Non-negative and zero only when $p=q$', 'Defined only for uniform distributions'], correct: 2, why: 'Gibbs’ inequality gives non-negativity, with equality exactly when the distributions agree.' },
    ]),
    exercises([
      { level: 'basic', q: 'Two fair coins are tossed. Find the probability of at least one head.', hint: 'Use the complement of two tails.', answer: '$1-1/4=3/4$.', value: 0.75, tol: 0.001 },
      { level: 'basic', q: 'A fair die is rolled. Find $\\operatorname{Var}(X)$.', hint: '$E[X]=3.5$ and $E[X^2]=91/6$.', answer: '$\\operatorname{Var}(X)=91/6-49/4=35/12\\approx2.9167$.', value: 2.916667, tol: 0.001 },
      { level: 'intermediate', q: 'A shooter makes each shot with probability 0.8 independently. Find the probability of exactly 4 successes in 5 shots.', hint: 'Use the binomial formula with $\\binom54=5$.', answer: '$5(0.8)^4(0.2)=0.4096$.', value: 0.4096, tol: 0.0001 },
      { level: 'intermediate', q: 'A disease has prevalence 0.02. A test has sensitivity 0.90 and specificity 0.95. Find $P(D\\mid +)$.', hint: 'Compute true positives and false positives separately.', answer: '$P(+)=0.9(0.02)+0.05(0.98)=0.018+0.049=0.067$, so $P(D\\mid +)=0.018/0.067\\approx0.268657$.', value: 0.268657, tol: 0.001 },
      { level: 'challenge', q: 'Let $X\\sim U(0,10)$. Find $P(X>7)$.', hint: 'The density is $1/10$ on $[0,10]$; integrate over $(7,10]$.', answer: '$P(X>7)=\\int_7^{10}(1/10)\\,dx=3/10=0.3$.', value: 0.3, tol: 0.001 },
      { level: 'challenge', q: 'Prove that if $X$ and $Y$ are independent then $\\operatorname{Cov}(X,Y)=0$.', hint: 'Use $E[XY]=E[X]E[Y]$ for independent variables.', answer: 'Independence gives $E[XY]=E[X]E[Y]$, so $\\operatorname{Cov}(X,Y)=E[XY]-E[X]E[Y]=0$. The converse fails: uncorrelated variables need not be independent.' },
    ]),
    refs([
      'Blitzstein, J. K. and Hwang, J. (2019). Introduction to Probability, 2nd ed. CRC Press. https://probabilitybook.net/',
      'Deisenroth, M. P., Faisal, A. A. and Ong, C. S. (2020). Mathematics for Machine Learning, chapter 6. Cambridge University Press. https://mml-book.github.io/',
      'Wasserman, L. (2004). All of Statistics: A Concise Course in Statistical Inference. Springer. https://doi.org/10.1007/978-0-387-21736-9',
      'Cover, T. M. and Thomas, J. A. (2006). Elements of Information Theory, 2nd ed. Wiley. https://doi.org/10.1002/047174882X',
    ]),
  ] },
])

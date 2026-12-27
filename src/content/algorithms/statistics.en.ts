import { p, h3, eq, def, note, list, table, example, code, quiz, exercises, refs, chart, r, planet } from './helpers'

export default planet({
  id: 'statistics',
  title: 'Statistics',
  subtitle: 'Estimation, sampling variation, confidence intervals and hypothesis tests',
  intro: 'Learn about a population from a sample, and quantify how much the answer could be wrong. This guide covers sampling design, unbiased estimation, standard errors, confidence intervals, hypothesis tests, regression, maximum likelihood, the bootstrap and the statistical reasoning behind model evaluation.',
}, [
  { id: 'idea', title: 'Populations, samples and study design', kind: 'fundamentals', blocks: [
    p(r`Statistics separates the **population** (everything we want to know about) from the **sample** (the data we actually observe). A **parameter** is a fixed but unknown number describing the population, such as the mean $\mu$ or proportion $p$. A **statistic** is a function of the sample, such as the sample mean $\bar x$, used to estimate the parameter. Because the sample is random, a statistic is a random variable with its own distribution.`),
    def('Estimator and estimate', r`An estimator $\hat\theta$ is a rule (a random variable) computed from a sample. An estimate is the numerical value of that rule for one observed sample. The sampling distribution of $\hat\theta$ describes how the estimate would vary across repeated samples from the same population.`),
    p(r`The **bias** of an estimator is the difference between its expected value and the true parameter. An estimator is unbiased when that difference is zero. Unbiasedness is a desirable property but not the only one: a biased estimator with much smaller variance can have a lower mean squared error.`),
    eq('Bias, variance and mean squared error', r`\operatorname{Bias}(\hat\theta)=E[\hat\theta]-\theta,\qquad \operatorname{MSE}(\hat\theta)=E[(\hat\theta-\theta)^2]=\operatorname{Var}(\hat\theta)+\operatorname{Bias}(\hat\theta)^2`),
    p(r`Sampling design determines what can be estimated. A **simple random sample** gives every individual equal probability of selection. **Stratified sampling** samples separately within homogeneous groups and reduces variance. **Cluster sampling** selects groups and is often cheaper but usually less precise. A **convenience sample** is easy to collect but typically biased: a very large biased sample stays biased, because bias is not averaged away by sample size.`),
    table('Parameters, estimators and their standard errors', ['Parameter', 'Estimator', 'Standard error (estimated)', 'Model assumption'], [
      ['Mean $\\mu$', '$\\bar x$', '$s/\\sqrt n$', 'Independent observations; $s$ is the sample standard deviation'],
      ['Variance $\\sigma^2$', '$s^2$', 'Approximately $\\sigma^2\\sqrt{2/(n-1)}$ for normal data', 'Approximate formula assumes normality'],
      ['Proportion $p$', '$\\hat p$', '$\\sqrt{\\hat p(1-\\hat p)/n}$', 'Independent Bernoulli trials; normal approximation needs $n\\hat p$ and $n(1-\\hat p)$ both at least about 10'],
      ['Difference of means $\\mu_1-\\mu_2$', '$\\bar x_1-\\bar x_2$', '$\\sqrt{s_1^2/n_1+s_2^2/n_2}$', 'Independent samples; Welch approximation'],
      ['Regression slope $\\beta_1$', '$\\hat\\beta_1$', '$s_e/\\sqrt{S_{xx}}$', 'Linear model with independent errors of constant variance'],
    ]),
    note('warn', 'Association is not causation', r`An observational study can establish that two variables are associated, but not that one causes the other. Confounding, reverse causation and selection bias can all produce a strong association. Causal claims require a well-designed experiment, or explicit causal assumptions and methods such as adjustment, instrumental variables or regression discontinuity.`),
  ] },

  { id: 'math', title: 'Sampling distributions, estimation and inference', kind: 'math', blocks: [
    p(r`Let $X_1,\dots,X_n$ be independent draws with mean $\mu$ and variance $\sigma^2$. The sample mean is unbiased and its variance shrinks as $1/n$. The standard deviation of a statistic is called its **standard error**; it measures sampling variability, not the spread of the individual observations.`),
    eq('Mean and variance of the sample mean', r`E[\bar X]=\mu,\qquad \operatorname{Var}(\bar X)=\frac{\sigma^2}{n},\qquad \operatorname{SE}(\bar X)=\frac{\sigma}{\sqrt n}`),
    p(r`The identity below splits the total squared deviation from the true mean into within-sample variation and the deviation of the sample mean. It is the algebraic reason why the divisor $n-1$ produces an unbiased variance estimator.`),
    eq('Sum of squares identity', r`\sum_{i=1}^n(x_i-\mu)^2=\sum_{i=1}^n(x_i-\bar x)^2+n(\bar x-\mu)^2`),
    p(r`Taking expectations, the left side is $n\sigma^2$ and the last term has expectation $n\operatorname{Var}(\bar X)=\sigma^2$. Hence $E\left[\sum_i(x_i-\bar x)^2\right]=(n-1)\sigma^2$, so dividing by $n-1$ rather than $n$ makes the sample variance unbiased. Dividing by $n$ gives the maximum likelihood estimator under normality, which is biased downward.`),
    eq('Sample variance and its unbiasedness', r`s^2=\frac{1}{n-1}\sum_{i=1}^n(x_i-\bar x)^2,\qquad E[s^2]=\sigma^2`),
    p(r`When the data are approximately normal and $\sigma$ is unknown, the quantity $(\bar X-\mu)/(s/\sqrt n)$ follows a $t$ distribution with $n-1$ degrees of freedom. Its heavier tails than the normal reflect the extra uncertainty from estimating $\sigma$. The confidence interval is the sample mean plus or minus the appropriate critical value times the standard error.`),
    eq('Confidence interval for a mean', r`\bar x\pm t_{n-1,\,1-\alpha/2}\frac{s}{\sqrt n}`),
    p(r`A 95% confidence interval is a procedure, not a probability statement about one fixed interval. If we repeated sampling many times and computed the interval each time, about 95% of those intervals would contain the true $\mu$. For a particular computed interval, the parameter is either inside it or not; the 95% refers to the long-run coverage of the method.`),
    p(r`Hypothesis testing formalises evidence against a **null hypothesis** $H_0$, usually a statement of no effect or no difference. A test statistic measures how far the observed estimate falls from the null value in units of its standard error. The **p-value** is the probability, computed assuming $H_0$ is true, of a result at least as extreme as the one observed.`),
    eq('z statistic and p-value', r`z=\frac{\bar x-\mu_0}{\sigma/\sqrt n},\qquad p=P_{H_0}(|Z|\ge|z|)=2\big(1-\Phi(|z|)\big)`),
    p(r`A small p-value is evidence against $H_0$, not proof that $H_0$ is false, and it is not the probability that $H_0$ is true. A fixed significance level $\alpha$ (often 0.05) controls the **Type I error** rate: the probability of rejecting a true null. A **Type II error** is failing to reject a false null, and the **power** is one minus that probability. Power increases with effect size, sample size and lower variability.`),
    table('Two decisions, two kinds of error', ['Reality', 'Reject $H_0$', 'Do not reject $H_0$'], [
      ['$H_0$ is true', 'Type I error (probability $\\alpha$)', 'Correct decision (probability $1-\\alpha$)'],
      ['$H_0$ is false', 'Correct decision (power $1-\\beta$)', 'Type II error (probability $\\beta$)'],
    ]),
    p(r`For two numerical variables, the simple linear regression model assumes $y_i=\beta_0+\beta_1x_i+\varepsilon_i$ with errors of mean zero, constant variance $\sigma^2$ and zero correlation. Least squares chooses the line minimising the sum of squared residuals.`),
    eq('Least-squares slope, intercept and coefficient of determination', r`\hat\beta_1=\frac{S_{xy}}{S_{xx}},\quad \hat\beta_0=\bar y-\hat\beta_1\bar x,\quad S_{xx}=\sum_i(x_i-\bar x)^2,\quad S_{xy}=\sum_i(x_i-\bar x)(y_i-\bar y),\quad R^2=1-\frac{\mathrm{SSE}}{\mathrm{SST}}`),
    p(r`$R^2$ is the fraction of the total variation in $y$ explained by the linear fit, and $\operatorname{Corr}(X,Y)=S_{xy}/\sqrt{S_{xx}S_{yy}}$; in simple linear regression $R^2$ equals the squared sample correlation. A high $R^2$ does not by itself imply causation or a correct model, and extrapolating beyond the observed range of $x$ is unsafe.`),
  ] },

  { id: 'examples', title: 'Worked examples', kind: 'concepts', blocks: [
    example('Eight measurements: mean, variance and interval', 'Summarise the data 2, 4, 4, 4, 5, 5, 7, 9 and give a 95% confidence interval for the mean.', ['$n=8$', 'critical value $t_{7,0.975}=2.364624$', 'observations 2, 4, 4, 4, 5, 5, 7, 9'], r`\bar x\pm t_{7,0.975}\frac{s}{\sqrt n}`, [
      r`Mean: $\bar x=(2+4+4+4+5+5+7+9)/8=40/8=5$.`,
      r`Squared deviations: $9+1+1+1+0+0+4+16=32$.`,
      r`$s^2=32/7\approx4.571429$, so $s=\sqrt{32/7}\approx2.138090$.`,
      r`Standard error: $s/\sqrt 8\approx0.755929$.`,
      r`Margin of error: $2.364624\times0.755929\approx1.787488$.`,
      r`Interval: $5\pm1.787488$, that is $3.212512$ to $6.787488$.`,
    ], '95% interval: $(3.212512,\ 6.787488)$', 'Dividing by 8 would give variance 4, which underestimates the population variance on average. The interval relies on approximate normality, which is questionable with only eight observations.'),
    { t: 'chart', chart: { title: 'Frequency of each observed value', xLabel: 'value', yLabel: 'count', caption: 'The eight observations: 4 appears three times, 5 twice, and 2, 7 and 9 once each.', yMin: 0, series: [{ name: 'count', kind: 'bar', pts: [[2, 1], [4, 3], [5, 2], [7, 1], [9, 1]] }] } },
    example('A z-test for a population mean', 'A sample of 100 observations has mean 52. The population standard deviation is known to be 10. Test $H_0:\\mu=50$ against a two-sided alternative at the 5% level.', ['$n=100$', '$\\bar x=52$', '$\\sigma=10$', '$\\mu_0=50$'], r`z=\frac{\bar x-\mu_0}{\sigma/\sqrt n}`, [
      r`Standard error: $\sigma/\sqrt n=10/10=1$.`,
      r`Test statistic: $z=(52-50)/1=2$.`,
      r`Two-sided p-value: $2(1-\Phi(2))\approx0.0455$.`,
      r`Since $0.0455<0.05$, reject $H_0$ at the 5% level.`,
    ], '$z=2$, $p\\approx0.0455$; reject $H_0$ at $\\alpha=0.05$', 'The result is statistically significant but the estimated effect is only 2 units; significance is not the same as practical importance.'),
    example('Simple linear regression by least squares', 'Fit $y=\\beta_0+\\beta_1x$ to the data $(1,2),(2,4),(3,5),(4,4),(5,5)$ and predict $y$ at $x=6$.', ['$n=5$', '$\\bar x=3$, $\\bar y=4$', '$\\sum(x_i-3)^2=10$', '$\\sum(x_i-3)(y_i-4)=6$'], r`\hat\beta_1=\frac{S_{xy}}{S_{xx}},\qquad \hat\beta_0=\bar y-\hat\beta_1\bar x`, [
      r`$S_{xx}=4+1+0+1+4=10$ and $S_{xy}=(-2)(-2)+(-1)(0)+0(1)+1(0)+2(1)=6$.`,
      r`Slope: $\hat\beta_1=6/10=0.6$.`,
      r`Intercept: $\hat\beta_0=4-0.6(3)=2.2$.`,
      r`Fitted line: $\hat y=2.2+0.6x$; at $x=6$, $\hat y=5.8$.`,
      r`$\mathrm{SST}=6$ and $\mathrm{SSE}=6-6^2/10=2.4$, so $R^2=1-2.4/6=0.6$.`,
    ], '$\\hat y=2.2+0.6x$, prediction $5.8$, $R^2=0.6$', 'With only five points the slope is imprecise; a sixth point outside the observed range is an extrapolation and assumes the linear relationship continues.'),
    example('Standard error and a normal approximation', 'A fair die has mean 3.5 and variance 35/12. If it is rolled 36 times, approximate the probability that the sample mean exceeds 4.', ['$\\mu=3.5$', '$\\sigma^2=35/12\\approx2.9167$', '$n=36$'], r`P(\bar X>4)\approx P\!\left(Z>\frac{4-\mu}{\sigma/\sqrt n}\right)`, [
      r`Standard error: $\sigma/\sqrt n=\sqrt{(35/12)/36}=\sqrt{35/432}\approx0.2846$.`,
      r`Standardised value: $z=(4-3.5)/0.2846\approx1.7566$.`,
      r`Tail probability: $P(Z>1.7566)\approx0.0395$.`,
    ], 'Approximately 0.0395 (about 4%)', 'The central limit theorem makes the normal approximation reasonable at $n=36$ even though a single die roll is far from normal.'),
  ] },

  { id: 'advanced', title: 'Maximum likelihood, the bootstrap and modern practice', kind: 'advanced', blocks: [
    p(r`**Maximum likelihood** chooses the parameter value that makes the observed data most probable under the model. For independent observations the likelihood is a product, and maximising its logarithm turns the product into a sum. The log-likelihood is almost always easier to differentiate and numerically more stable.`),
    eq('Likelihood and log-likelihood', r`L(\theta)=\prod_{i=1}^n f(x_i\mid\theta),\qquad \ell(\theta)=\log L(\theta)=\sum_{i=1}^n\log f(x_i\mid\theta),\qquad \hat\theta_{\mathrm{MLE}}=\arg\max_\theta\ell(\theta)`),
    p(r`For a Bernoulli sample with $k$ successes in $n$ trials, $\ell(p)=k\log p+(n-k)\log(1-p)$. Setting the derivative to zero gives $\hat p=k/n$. For a normal sample with known $\sigma$, the MLE of $\mu$ is the sample mean; for unknown $\sigma$, the MLE of $\sigma^2$ is the average squared deviation with divisor $n$, not $n-1$.`),
    eq('MLEs for Bernoulli and normal samples', r`\hat p=\frac kn,\qquad \hat\mu=\bar x,\qquad \hat\sigma^2=\frac1n\sum_{i=1}^n(x_i-\bar x)^2`),
    p(r`Under regularity conditions, maximum likelihood estimators are consistent and asymptotically efficient, and their large-sample variance is given by the inverse Fisher information. With small samples or misspecified models these guarantees can fail, and the MLE can sit on the boundary of the parameter space, as when $k=0$ for a Bernoulli proportion.`),
    eq('Observed Fisher information and asymptotic standard error', r`I(\hat\theta)=-\frac{\partial^2\ell}{\partial\theta^2}\Big|_{\theta=\hat\theta},\qquad \operatorname{SE}(\hat\theta)\approx\frac{1}{\sqrt{I(\hat\theta)}}`),
    p(r`The **bootstrap** estimates the sampling distribution of a statistic by resampling the observed data with replacement. Each bootstrap sample has the same size as the original, drawn with replacement, and the statistic is recomputed many times. The spread of the bootstrap replicates approximates the standard error without a closed-form formula.`),
    code('python', `import numpy as np

rng = np.random.default_rng(7)
x = np.array([2, 4, 4, 4, 5, 5, 7, 9])
B = 10_000
boot_means = np.empty(B)
for b in range(B):
    sample = rng.choice(x, size=len(x), replace=True)
    boot_means[b] = sample.mean()

se = boot_means.std(ddof=1)
lo, hi = np.percentile(boot_means, [2.5, 97.5])
print(f"bootstrap SE = {se:.4f}")
print(f"percentile interval = [{lo:.4f}, {hi:.4f}]")`, 'Nonparametric bootstrap for the mean of the eight measurements.'),
    p(r`The bootstrap fails in some important settings: extreme order statistics, very small samples, data with heavy tails or atoms, and statistics that are not smooth functions of the sample. A **permutation test** is a related resampling idea for hypothesis tests: under the null of no difference between groups, labels can be shuffled to generate the null distribution.`),
    p(r`In machine learning, the **bias–variance decomposition** for squared error splits the expected test error at a point into irreducible noise, squared bias and variance. Complex models have low bias but high variance; simple models have high bias but low variance. Cross-validation estimates expected out-of-sample error and is preferred to a single train/test split when data are limited.`),
    eq('Bias–variance decomposition for squared loss', r`E\big[(y-\hat f(x))^2\big]=\sigma^2+\big(\operatorname{Bias}\hat f(x)\big)^2+\operatorname{Var}\big(\hat f(x)\big)`),
    note('proof', 'Why the t interval covers 95% of samples', r`If $X_1,\dots,X_n$ are independent $N(\mu,\sigma^2)$, then $\bar X\sim N(\mu,\sigma^2/n)$ and $(n-1)s^2/\sigma^2\sim\chi^2_{n-1}$ independently of $\bar X$. Therefore $T=(\bar X-\mu)/(s/\sqrt n)$ has a $t$ distribution with $n-1$ degrees of freedom. The event $|T|\le t_{n-1,1-\alpha/2}$ rearranges exactly to $\bar X-t\,s/\sqrt n\le\mu\le\bar X+t\,s/\sqrt n$, which has probability $1-\alpha$.`),
    list([
      r`**p-hacking:** testing many hypotheses and reporting only the significant ones inflates the false-positive rate. Pre-registration or multiple-testing corrections such as Bonferroni or Benjamini–Hochberg are needed.`,
      r`**Confidence interval misinterpretation:** a 95% interval does not mean a 95% chance that $\mu$ lies in this particular interval.`,
      r`**Regression to the mean:** extreme measurements tend to be followed by less extreme ones, even without any intervention.`,
      r`**Data leakage:** using information from the test set or the future during training makes validation error optimistic.`,
      r`**Overlapping confidence intervals:** two intervals overlapping does not mean the difference is not significant; test the difference directly.`,
    ]),
  ] },

  { id: 'applications', title: 'Statistics in experiments and machine learning', kind: 'applications', blocks: [
    table('Statistical ideas in applied work', ['Situation', 'Statistical tool', 'Key caution'], [
      ['A/B test of two variants', 'Difference of proportions, confidence interval, power analysis', 'Peeking and stopping early inflates Type I error'],
      ['Estimating model accuracy', 'Hold-out set, cross-validation, bootstrap interval', 'Test set must never influence training or model selection'],
      ['Comparing many models or groups', 'Multiple-testing correction, ANOVA, mixed models', 'Repeated comparisons without correction produce false discoveries'],
      ['Measuring an effect with confounders', 'Stratification, regression adjustment, matching', 'Adjustment cannot fix unmeasured confounding'],
      ['Quality control and monitoring', 'Control charts, sequential tests', 'Baseline drift can mimic an effect'],
      ['Survey estimation', 'Stratified or cluster sampling, weights', 'Non-response bias may dominate sampling error'],
    ]),
    p(r`In an **A/B test**, users are randomised to variant A or B and a metric such as conversion rate is compared. A power analysis before the experiment fixes the sample size needed to detect a meaningful effect with high probability. Continuously monitoring the p-value and stopping as soon as it crosses 0.05 inflates the false-positive rate well above the nominal 5%; sequential methods or a pre-specified analysis plan are required.`),
    p(r`For model evaluation, the test set should be touched once, after model selection is complete. **k-fold cross-validation** splits the training data into $k$ folds, trains on $k-1$ folds and validates on the held-out fold, then averages. It is a better use of limited data than a single split, but it assumes exchangeability and can be badly optimistic for time series, grouped or hierarchical data, where the split must respect time order or group membership.`),
    eq('Mean cross-validation error and its standard error', r`\widehat{\mathrm{CV}}_k=\frac1k\sum_{j=1}^k \mathrm{Err}_j,\qquad \operatorname{SE}\approx\frac{\operatorname{sd}(\mathrm{Err}_1,\dots,\mathrm{Err}_k)}{\sqrt k}`),
    note('info', 'Report uncertainty, not just a number', r`An estimate without an interval is incomplete. Report the effect size with a confidence interval, the sample size, and the sampling or experimental design. For a proportion near 0 or 1, use a Wilson or exact interval rather than the simple normal approximation, which performs poorly near the boundary.`),
  ] },

  { id: 'practice', title: 'Practice and references', kind: 'practice', blocks: [
    quiz([
      { q: 'Quadrupling the sample size changes the standard error of the mean by a factor of:', options: ['one quarter', 'one half', 'two', 'no change'], correct: 1, why: 'The standard error is proportional to $1/\\sqrt n$; multiplying $n$ by 4 divides it by 2.' },
      { q: 'A p-value of 0.03 means:', options: ['The probability the null hypothesis is true is 0.03', 'Assuming the null is true, the chance of a result at least as extreme is 0.03', 'The effect size is 0.03', 'The result has a 3% chance of being replicated'], correct: 1, why: 'A p-value is a tail probability computed under the null, not the probability that the null is true.' },
      { q: 'Why is the sample variance divided by $n-1$ instead of $n$?', options: ['To make the estimator unbiased for $\\sigma^2$', 'To make the sample mean unbiased', 'Because the mean is unknown', 'To increase the standard error'], correct: 0, why: 'The squared deviations from the sample mean average to $(n-1)\\sigma^2$, so dividing by $n-1$ is unbiased.' },
      { q: 'A 95% confidence interval for a mean is reported as $(3.2, 6.8)$. Which statement is correct?', options: ['There is a 95% probability that $\\mu$ is between 3.2 and 6.8', '95% of the data lie between 3.2 and 6.8', 'The procedure that produced this interval covers the true mean in about 95% of repeated samples', '95% of future sample means lie in this interval'], correct: 2, why: 'Confidence refers to the long-run coverage of the procedure, not a posterior probability for one fixed interval.' },
      { q: 'Failing to reject a false null hypothesis is:', options: ['A Type I error', 'A Type II error', 'A p-value', 'Power'], correct: 1, why: 'A Type II error is failing to reject a false null; power is the probability of correctly rejecting it.' },
      { q: 'In simple linear regression, $R^2=0.6$ means:', options: ['60% of the variation in $y$ is explained by the linear fit', 'The slope is 0.6', 'The correlation is negative', 'The prediction is correct 60% of the time'], correct: 0, why: '$R^2=1-\\mathrm{SSE}/\\mathrm{SST}$ is the explained fraction of total variation.' },
      { q: 'Which estimator is the maximum likelihood estimator of $p$ for $k$ successes in $n$ independent Bernoulli trials?', options: ['$k/n$', '$(k+1)/(n+2)$', '$k/(n-1)$', '$1/2$'], correct: 0, why: 'Maximising $k\\log p+(n-k)\\log(1-p)$ gives $\\hat p=k/n$.' },
      { q: 'Which situation makes standard k-fold cross-validation unreliable?', options: ['Time series data with strong temporal dependence', 'A large balanced classification dataset', 'A fixed random seed', 'Using $k=10$ instead of $k=5$'], correct: 0, why: 'Random folds leak future information into the training set for dependent time series; forward-chaining splits are needed.' },
    ]),
    exercises([
      { level: 'basic', q: 'A sample has $n=16$, mean $\\bar x=10$ and sample standard deviation $s=4$. Compute the standard error of the mean.', hint: 'Standard error is $s/\\sqrt n$.', answer: '$4/\\sqrt{16}=1$.', value: 1, tol: 0.001 },
      { level: 'basic', q: 'For the data 2, 4, 4, 4, 5, 5, 7, 9, compute the sample variance $s^2$.', hint: 'The squared deviations from the mean sum to 32.', answer: '$s^2=32/7\\approx4.571429$.', value: 4.571429, tol: 0.001 },
      { level: 'intermediate', q: 'A sample of 100 has mean 52 and known population standard deviation 10. Compute the z statistic for $H_0:\\mu=50$.', hint: 'The standard error is $10/\\sqrt{100}=1$.', answer: '$z=(52-50)/1=2$.', value: 2, tol: 0.001 },
      { level: 'intermediate', q: 'For the regression data $(1,2),(2,4),(3,5),(4,4),(5,5)$, compute the least-squares slope.', hint: '$S_{xy}=6$ and $S_{xx}=10$.', answer: '$\\hat\\beta_1=6/10=0.6$.', value: 0.6, tol: 0.001 },
      { level: 'challenge', q: 'For the same regression data, compute $R^2$.', hint: '$\\mathrm{SST}=6$ and $\\mathrm{SSE}=2.4$.', answer: '$R^2=1-2.4/6=0.6$.', value: 0.6, tol: 0.001 },
      { level: 'challenge', q: 'Explain why a 95% confidence interval is not a statement that the parameter has 95% probability of lying inside the computed interval.', hint: 'Distinguish the frequentist procedure from a Bayesian posterior probability.', answer: 'In frequentist statistics the parameter is fixed and the interval is random. The 95% refers to the proportion of intervals from repeated sampling that cover the fixed parameter. Once an interval is computed it either contains the parameter or not; assigning it a 95% probability requires a prior and a Bayesian interpretation.' },
    ]),
    refs([
      'Wasserman, L. (2004). All of Statistics: A Concise Course in Statistical Inference. Springer. https://doi.org/10.1007/978-0-387-21736-9',
      'Casella, G. and Berger, R. L. (2002). Statistical Inference, 2nd ed. Duxbury.',
      'Hastie, T., Tibshirani, R. and Friedman, J. (2009). The Elements of Statistical Learning, 2nd ed., chapters 7 and 8. Springer. https://hastie.su.domains/ElemStatLearn/',
      'Efron, B. and Tibshirani, R. J. (1993). An Introduction to the Bootstrap. Chapman and Hall. https://doi.org/10.1201/9780429246593',
      'NIST/SEMATECH e-Handbook of Statistical Methods. https://www.itl.nist.gov/div898/handbook/',
    ]),
  ] },
])

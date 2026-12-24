import { p, h3, eq, def, note, list, table, example, code, quiz, exercises, refs, lab, chart, r, planet } from './helpers'
import type { PlanetContent } from '../types'
import { workingHotellingBand } from '../../ml/foundations'
import { betainc } from '../../ml/foundations'

/** Invert the Beta(a,b) CDF at probability q by bisection (no normal approximation). */
function betaQuantile(q: number, a: number, b: number): number {
  let lo = 0, hi = 1
  for (let i = 0; i < 100; i++) { const mid = (lo + hi) / 2; if (betainc(mid, a, b) < q) lo = mid; else hi = mid }
  return (lo + hi) / 2
}
const bLo = betaQuantile(0.025, 13, 9).toFixed(2), bHi = betaQuantile(0.975, 13, 9).toFixed(2)

const bx = [1, 2, 3, 4, 5, 6, 7, 8, 9]
const by = [2.1, 3.9, 5.2, 7.1, 7.8, 10.2, 11.1, 12.9, 14.0]
const band = workingHotellingBand(bx.map(x => [1, x]), by, bx.map(x => x * 1))
const postP = (prior: number, sens: number, fpr: number) => (prior * sens) / (prior * sens + (1 - prior) * fpr)
const priors = Array.from({ length: 50 }, (_, i) => i / 100 + 0.001)

const chapters = [
  { id: 'foundations', title: 'Conditional Probability and the Product Rule', kind: 'fundamentals' as const, blocks: [
    p(r`Probability theory is the language of uncertainty, and Bayes' theorem is the rule by which evidence changes belief. Everything starts from the product rule: the probability that two events occur together factors into one event's probability times the conditional probability of the other. Bayes' theorem is nothing more than that identity read in both directions.`),
    def('Probability space and events', r`A probability space is a triple $(\Omega,\mathcal F,P)$: outcomes $\omega\in\Omega$, a collection of events $\mathcal F$ and a set function $P:\mathcal F\to[0,1]$ with $P(\Omega)=1$ and additivity for disjoint events. An event $E$ is a subset of $\Omega$; $P(E\mid F)=P(E\cap F)/P(F)$ whenever $P(F)>0$.`),
    def('Conditional probability', r`For events $E$ and $F$ with $P(F)>0$, the conditional probability of $E$ given $F$ is $P(E\mid F)=P(E\cap F)/P(F)$. Conditioning on $F$ restricts attention to outcomes inside $F$ and renormalises.`),
    eq('Product rule (chain rule)', r`P(E\cap F)=P(E\mid F)P(F)=P(F\mid E)P(E)`),
    p(r`The law of total probability partitions an event into disjoint cases. For a partition $H_1,\dots,H_k$ of the outcome space, $P(E)=\sum_i P(E\mid H_i)P(H_i)$. Applied to $E$ and its complement $E^c$ this gives $P(H)=P(H\mid E)P(E)+P(H\mid E^c)P(E^c)$, the denominator of Bayes' rule.`),
    eq('Bayes rule for a hypothesis H and evidence E', r`P(H\mid E)=\frac{P(E\mid H)\,P(H)}{P(E)}=\frac{P(E\mid H)P(H)}{P(E\mid H)P(H)+P(E\mid H^{c})P(H^{c})}`),
    p(r`The terms have names: the prior $P(H)$ is belief before seeing the evidence, the likelihood $P(E\mid H)$ is how probable the evidence is under the hypothesis, the marginal likelihood (evidence) $P(E)$ is the average likelihood and the posterior $P(H\mid E)$ is updated belief. Bayes' theorem is a theorem about probability: it is always valid, in every probability model. Its use in machine learning is the recipe "start with a prior, update by the likelihood" that underlies classifiers, Bayesian inference and belief propagation.`),
    note('proof', 'Bayes from the product rule', r`Write $P(H\cap E)$ twice: $P(H\mid E)P(E)=P(E\mid H)P(H)$. Dividing by $P(E)>0$ gives the rule. Both sides of the denominator are positive unless $P(H)=0$ or $P(H^c)=0$ or the evidence is impossible under both hypotheses, so the posterior is well defined.`),
    note('info', 'What is and is not controversial', r`Nothing in the mathematics is controversial. The interpretation of the prior is: in a frequentist reading it is the event's base rate; in a subjectivist reading it is a degree of belief; in a hierarchical or empirical-Bayes analysis it is a population parameter estimated across many cases. This planet treats the prior computationally: any distribution over hypotheses is admissible, its choice must be stated, and results should be reported as a function of the prior when it is uncertain.`),
  ] },
  { id: 'odds', title: 'Odds, Likelihood Ratios and Sequential Updating', kind: 'math' as const, blocks: [
    p(r`Dividing the posterior odds of two hypotheses by their prior odds isolates the contribution of the evidence. The likelihood ratio is the factor by which the evidence changes odds, and it multiplies across independent observations.`),
    eq('Odds form of Bayes\' rule', r`\underbrace{\frac{P(H\mid E)}{P(H^{c}\mid E)}}_{\text{posterior odds}}=\underbrace{\frac{P(H)}{P(H^{c})}}_{\text{prior odds}}\times\underbrace{\frac{P(E\mid H)}{P(E\mid H^{c})}}_{\text{likelihood ratio}}`),
    p(r`For several conditionally independent observations $x_1,\dots,x_n$, the likelihood factorises and the posterior log-odds is an additive sum: $\log\frac{P(H\mid x_{1:n})}{P(H^c\mid x_{1:n})}=\log\frac{P(H)}{P(H^c)}+\sum_i\log\frac{p(x_i\mid H)}{p(x_i\mid H^c)}$. This is the mathematical core of the naive Bayes classifier (the planet Naive Bayes) and of the log-odds scoring used in medical screening and forensic evidence.`),
    p(r`**Sensitivity and false-positive rate.** For a binary test with evidence $E$ = "positive", the likelihood ratio is $\frac{P(+\mid H)}{P(+\mid H^c)}=\frac{\text{sensitivity}}{1-\text{specificity}}$. With a rare disease (prior 1%) and a 90% sensitive test with a 5% false-positive rate, the positive likelihood ratio is 18 and the posterior for a positive test is $0.01\cdot18$ relative to $0.99$, giving $P(H\mid +)=0.154$ — fewer than one in six. On a population level: a positive result is correct about 15% of the time.`),
    table('The same test in two populations', ['Quantity', 'Prevalence 1%', 'Prevalence 20%'], [
      ['Prior odds', '1 : 99 = 0.0101', '20 : 80 = 0.25'],
      ['Positive likelihood ratio', '0.90 / 0.05 = 18', '18'],
      ['Posterior odds after +', '0.1818', '4.5'],
      ['P(H | +)', '0.1538', '0.8182'],
      ['P(H | −)', '0.0011', '0.0256'],
    ]),
    example('Updating a rare disease prior twice',
      'A disease has prevalence 1%. A screening test has sensitivity 90% and false-positive rate 5%. A patient tests positive. Compute the posterior. Then a second, independent test on a different parameter is negative (same sensitivity and false-positive rate). Compute the posterior after both results.',
      ['prior odds 1:99', 'both tests independent'],
      r`\frac{P(H\mid E_{1:2})}{P(H^c\mid E_{1:2})}=\frac{P(H)}{P(H^c)}\cdot\frac{0.9}{0.05}\cdot\frac{0.1}{0.95}`,
      [r`After the positive test: $\frac{P(H\mid +)}{P(H^c\mid +)}=\frac{0.01}{0.99}\cdot18=0.1818$, so $P(H\mid +)=0.1818/1.1818=0.1538$.`, r`Likelihood ratio for the negative test: $\frac{1-0.9}{1-0.05}=\frac{0.1}{0.95}=0.10526$.`, r`Posterior odds $=0.1818\times0.10526=0.019139$; posterior $0.019139/(1+0.019139)=0.01878$.`, r`Equivalently from the prior directly: prior odds $1/99=0.010101$ times $18$ times $0.10526$ gives the same odds by associativity (coherence of Bayesian updating).`],
      r`Posterior after one positive test: 15.4%. After positive then negative: 1.88%.`,
      r`Updating in any order gives the same result: the likelihood ratio of an observation depends only on the observation and the hypotheses, not on the order. A negative result on a low-prevalence disease barely changes the small probability that is there.`),
    p(r`**Calibration.** A classifier is calibrated if among all cases it assigns probability $p$, the fraction that are positive is $p$. Bayes' rule shows that a well-specified model is automatically calibrated; in practice calibration is checked with reliability diagrams and corrected with Platt scaling (logistic recalibration) or isotonic regression.`),
  ] },
  { id: 'bayesian', title: 'Prior Distributions, Conjugate Families and Decision Rules', kind: 'concepts' as const, blocks: [
    p(r`In Bayesian statistics the parameter $\theta$ is treated as a random variable with a prior density $p(\theta)$ and the data $x$ have likelihood $p(x\mid\theta)$. The posterior is proportional to likelihood times prior:`),
    eq('Bayesian inference', r`p(\theta\mid x)=\frac{p(x\mid\theta)\,p(\theta)}{p(x)}=\frac{p(x\mid\theta)\,p(\theta)}{\int p(x\mid\theta')p(\theta')\,d\theta'}`),
    p(r`When the prior belongs to a family closed under updating (conjugate priors) the posterior has the same functional form with updated parameters. Two cases cover most of the ground: a beta prior for a binomial proportion and a normal prior for a normal mean with known variance.`),
    eq('Beta-binomial and Gaussian updating', r`\text{Beta}(a,b)\ \xrightarrow{\ k\text{ successes in }n\ }\ \text{Beta}(a+k,\;b+n-k);\qquad \mu\mid x\sim N\!\Big(\frac{\mu_0/\sigma_0^2+n\bar x/\sigma^2}{1/\sigma_0^2+n/\sigma^2},\;\frac{1}{1/\sigma_0^2+n/\sigma^2}\Big)`),
    p(r`The normal posterior mean is a precision-weighted average of the prior mean and the sample mean: more data or smaller prior variance shifts the posterior toward the data, and the posterior variance is always smaller than both the prior and the sample variance of the mean. This is the mathematical expression of shrink toward prior belief.`),
    p(r`**Decision theory.** A Bayesian decision chooses an action a to minimise expected posterior loss $\mathbb E[L(a,\theta)\mid x]$. Three special cases dominate: 0–1 loss gives the posterior mode (MAP), squared loss gives the posterior mean, absolute loss gives the posterior median. A posterior is a complete summary of uncertainty; the decision rule is then a separate modelling choice.`),
    table('Conjugate priors for common likelihoods', ['Likelihood', 'Parameter', 'Conjugate prior', 'Posterior parameters'], [
      ['Bernoulli / binomial', 'success probability p', 'Beta(a, b)', 'Beta(a + Σxᵢ, b + n − Σxᵢ)'],
      ['Poisson', 'rate λ', 'Gamma(a, b) (rate b)', 'Gamma(a + Σxᵢ, b + n)'],
      ['Normal, known σ²', 'mean μ', 'Normal(μ₀, σ₀²)', 'precision-weighted mean and variance'],
      ['Normal, known mean', 'variance σ²', 'Inverse-Gamma(a, b)', 'Inverse-Gamma(a + n/2, b + Σ(xᵢ−μ)²/2)'],
      ['Categorical (k classes)', 'probabilities p', 'Dirichlet(α₁, …, α_k)', 'Dirichlet(α + class counts)'],
    ]),
    example('Beta prior updated by a small sample',
      'A click-through rate has a Beta(2, 8) prior (prior mean 0.2). In 30 impressions there are 9 clicks. Give the posterior mean and the new distribution.',
      ['Beta(2, 8); k = 9, n = 30'],
      r`\text{Beta}(2+9,\;8+30-9)=\text{Beta}(11,29),\qquad \mathbb E[p\mid\text{data}]=\frac{11}{40}=0.275`,
      ['Posterior parameters: a = 2 + 9 = 11, b = 8 + 21 = 29.', 'Posterior mean 11/40 = 0.275.', 'Maximum likelihood (sample) proportion is 9/30 = 0.30.', 'Posterior mode: (a − 1)/(a + b − 2) = 10/38 ≈ 0.2632.'],
      'Posterior Beta(11, 29), mean 0.275 — between the prior mean 0.2 and the data proportion 0.30, closer to the data because the sample is larger than the prior strength (10 pseudo-counts).',
      'The prior effectively adds a = 2 pseudo-successes and b = 8 pseudo-failures; with 30 observations its weight is 10/40 = 25%, which still moves the estimate.'),
    p(r`**Choices of prior.** A non-informative (flat) prior recovers the likelihood. Jeffreys' prior $\pi(\theta)\propto\sqrt{\det I(\theta)}$ is invariant under reparameterisation. Weakly informative priors keep inference stable when data are sparse. Empirical Bayes estimates the prior hyperparameters from the data as a whole. All of these are valid as long as the prior is stated.`),
    note('warn', 'The prior is part of the model', r`With small samples the posterior depends noticeably on the prior. Two analysts with reasonable priors can disagree, and that disagreement should be visible. Where prior information is contentious, report sensitivity to the prior (a curve of the answer as the prior changes) rather than a single number.`),
  ] },
  { id: 'advanced', title: 'Confidence Bands and the Frequentist Comparison', kind: 'advanced' as const, blocks: [
    p(r`Bayesian and frequentist intervals answer different questions. A 95% confidence band for a regression curve is constructed so that over repeated samples the band covers the true curve 95% of the time; a 95% credible band contains the parameter with posterior probability 95%. For linear models with normal errors and flat priors the two coincide numerically, but their interpretation differs.`),
    eq('Working–Hotelling simultaneous band', r`\hat f(x)\pm\sqrt{p\,F_{p,\,n-p;\,0.95}}\;\hat\sigma\sqrt{\phi(x)^{\top}(\Phi^{\top}\Phi)^{-1}\phi(x)}`),
    p(r`The band is uniform over all x (simultaneous coverage for the whole curve), not just pointwise. The factor $\sqrt{pF_{p,n-p}}$ is Scheffé's, and it is larger than the pointwise multiplier $t_{n-p;0.975}$; as $n$ grows the pointwise multiplier $t_{n-p;0.975}$ approaches 1.96, while Scheffé's $\sqrt{pF_{p,n-p}}$ approaches $\sqrt{\chi^2_{p;0.95}}$, which is $\sqrt{5.991}\approx2.448$ for $p=2$. The plot below uses nine seeded synthetic observations of a line; the numeric values for the band come from the normalising constants computed in the programme's statistics utilities (the F quantile is obtained by inverting the beta distribution and the t quantile by bisection).`),
    p(r`**Bayesian model averaging and hierarchical models.** When several models are plausible, the posterior probability of each model $P(M_k\mid x)\propto P(x\mid M_k)P(M_k)$ involves a marginal likelihood; predictions can be averaged with these weights. Hierarchical models place a prior on the parameters of a prior, which naturally shares statistical strength across groups (schools, users, products) and shrinks noisy group estimates toward the population.`),
    p(r`**Sequential decisions and stopping.** Sequential probability ratio tests stop when the posterior odds cross thresholds chosen to control error rates. Repeatedly "testing" data and stopping when the result is significant invalidates nominal p-values; the Bayesian posterior odds conditional on the observed data remain coherent, but the design of the stopping rule still matters for the error trade-off.`),
    chart({ title: 'Simultaneous confidence band for a fitted line (synthetic data, n = 9)', xLabel: 'x', yLabel: 'y', caption: 'Nine seeded observations, least squares fit and the Working–Hotelling simultaneous 95% band: f̂(x) ± √(2 F₂,₇ s² φ(x)ᵀ(ΦᵀΦ)⁻¹φ(x)). The band widens away from the mean of x.', series: [
      { name: 'fitted line', pts: band.band.map(b => [b.x, b.fit] as [number, number]), kind: 'line' },
      { name: 'lower simultaneous band', pts: band.band.map(b => [b.x, b.lo] as [number, number]), kind: 'line', dashed: true },
      { name: 'upper simultaneous band', pts: band.band.map(b => [b.x, b.hi] as [number, number]), kind: 'line', dashed: true },
      { name: 'data', pts: bx.map((x, i) => [x, by[i]] as [number, number]), kind: 'scatter' },
    ] }),
  ] },
  { id: 'applications', title: 'Applications, Misconceptions and Limitations', kind: 'applications' as const, blocks: [
    p(r`**Classifiers.** Naive Bayes applies Bayes' rule to class labels with a conditional independence assumption. Logistic regression is a discriminative alternative: it models $P(y\mid x)$ directly without a generative likelihood and needs no prior over inputs. Modern Bayesian models (spam filters, diagnostic aids, Bayesian optimisation, Gaussian processes) use the same rule with the posterior approximated by sampling (MCMC) or by variational inference.`),
    chart({ title: 'Posterior probability after a positive test as a function of prior probability', xLabel: 'prior P(H)', yLabel: 'posterior P(H | +)', caption: 'Sensitivity 0.90 and false-positive rate 0.05. The posterior rises steeply with the prior; at a 1% prior it is only 15%, at 50% it is 95%. Each curve is a different sensitivity (0.75, 0.90, 0.99) with the same 5% false-positive rate.', series: [
      { name: 'sensitivity 0.75', pts: priors.map(pr => [pr, postP(pr, 0.75, 0.05)] as [number, number]), kind: 'line' },
      { name: 'sensitivity 0.90', pts: priors.map(pr => [pr, postP(pr, 0.9, 0.05)] as [number, number]), kind: 'line' },
      { name: 'sensitivity 0.99', pts: priors.map(pr => [pr, postP(pr, 0.99, 0.05)] as [number, number]), kind: 'line' },
    ] }),
    list([
      'Misconception: "a 90% sensitive test means a positive result is 90% likely to be right". It depends on prevalence; the probability that a positive patient has the condition is the positive predictive value.',
      'Misconception: "the posterior is the probability that the hypothesis is true". In the subjectivist reading; a frequentist reports false-discovery rates. State the interpretation explicitly.',
      'Misconception: "the prosecutor\'s fallacy" — treating P(evidence | innocence) as P(innocence | evidence). They can differ by orders of magnitude when the base rate is small.',
      'Limitation: conditional independence assumptions (as in naive Bayes) are often false and make posteriors overconfident; a calibration step is advisable.',
      'Limitation: the marginal likelihood P(E) is hard to compute for complex models; the posterior is usually approximated by sampling or variational methods, which introduce their own error.',
    ]),
    note('warn', 'Base-rate neglect is a data problem too', r`If the prevalence in the deployed population differs from the prevalence in the training or study population, the same test has a different PPV. Report the prior on which any posterior is based.`),
  ] },
  { id: 'lab', title: 'Interactive Lab: Sensitivity, Prevalence and Predictive Value', kind: 'lab' as const, blocks: [
    p(r`The laboratory implements Bayes' rule for a binary test. Move the prevalence, sensitivity and false-positive rate and watch the posterior of a positive result (the positive predictive value) and of a negative result. A second plot applies the same test to a stream of outcomes and shows how the posterior evolves with each independent test.`),
    list([
      'Set prevalence to 1%, sensitivity to 90% and false-positive rate to 5%. Read the positive predictive value — it is far below 90%.',
      'Increase the false-positive rate to 20%. Note how quickly the PPV collapses: the test\'s false alarms swamp the rare true cases.',
      'Switch to negative evidence. A negative test has a much smaller effect on the posterior when the prior is small.',
      'Use the sequential stream: after + + + the posterior climbs; after − − it falls. Verify that changing the order of the same outcomes gives the same final posterior.',
      'Move the prior slider to 30% and observe the posterior curve (right plot) — every curve is an increasing function of the prior.',
    ], true),
    lab(),
    note('info', 'What the lab computes', r`For a given prior $p$, sensitivity $s$ and false-positive rate $f$: P(E) = ps + (1−p)f, P(H|+) = ps/P(E), P(H|−) = p(1−s)/(p(1−s)+(1−p)(1−f)). The sequential stream starts from a 20% prior and updates odds by the likelihood ratio of each outcome; the posterior curve sweeps p from 0 to 1.`),
  ] },
  { id: 'practice', title: 'Knowledge Check, Exercises and Academic Library', kind: 'practice' as const, blocks: [
    quiz([
      { q: 'A test has sensitivity 95% and specificity 90% in a population with prevalence 2%. The probability that a positive person has the disease is closest to', options: ['0.95', '0.16', '0.50', '0.02'], correct: 1, why: '0.02·0.95/(0.02·0.95 + 0.98·0.10) ≈ 0.019/0.117 ≈ 0.162.' },
      { q: 'The positive likelihood ratio of a test is', options: ['sensitivity × specificity', 'sensitivity / (1 − specificity)', 'sensitivity / specificity', '(1 − sensitivity) / specificity'], correct: 1, why: 'LR+ = P(+|H)/P(+|Hᶜ) = sensitivity/(1 − specificity).' },
      { q: 'Two independent observations E₁ and E₂ about the same hypothesis give posterior odds equal to', options: ['prior odds × the sum of the likelihood ratios', 'prior odds × LR(E₁) × LR(E₂)', 'the average of the two posterior odds', 'LR(E₁) + LR(E₂)'], correct: 1, why: 'Odds form of Bayes: likelihood ratios multiply for independent observations.' },
      { q: 'With a Beta(3, 7) prior, 4 successes in 10 trials, the posterior is', options: ['Beta(7, 13)', 'Beta(3, 7)', 'Beta(4, 6)', 'Binomial(10, 0.4)'], correct: 0, why: 'Beta(a + k, b + n − k) = Beta(7, 13).' },
      { q: 'A 95% credible interval is', options: ['a range that contains the parameter 95% of the time if the experiment is repeated', 'a range with posterior probability 95% given the model and prior', 'always equal to the frequentist interval', 'the same as a 95% prediction interval'], correct: 1, why: 'It is a statement about the posterior distribution.' },
      { q: 'For 0–1 loss in Bayesian decision theory the optimal action minimises', options: ['the expected posterior loss', 'the maximum loss', 'the variance of the prior', 'the likelihood'], correct: 0, why: 'Choose the action with smallest posterior expected loss.' },
      { q: 'The normal posterior mean with a normal prior is', options: ['the unweighted average of prior mean and sample mean', 'a precision-weighted average of prior mean and sample mean', 'the sample mean only', 'the prior mean only'], correct: 1, why: 'Weights are inverses of the prior and data variances.' },
      { q: 'If prevalence in the deployment population is lower than in the study population, the same test will have', options: ['a higher PPV', 'a lower PPV', 'the same PPV', 'a higher sensitivity'], correct: 1, why: 'PPV increases with prevalence for a fixed test.' },
    ]),
    exercises([
      { level: 'basic', q: 'P(H) = 0.3, P(E|H) = 0.8, P(E|Hᶜ) = 0.2. Find P(H|E).', answer: '0.24/(0.24 + 0.14) = 0.24/0.38 ≈ 0.6316.' },
      { level: 'basic', q: 'What is the negative likelihood ratio of a test with sensitivity 0.8 and specificity 0.9?', answer: '(1 − 0.8)/0.9 = 0.2222.' },
      { level: 'intermediate', q: 'Update a 10% prior odds with a likelihood ratio of 5 and compute the posterior probability.', answer: 'Prior odds 1:9; posterior odds 5:9; posterior probability 5/14 ≈ 0.357.' },
      { level: 'intermediate', q: 'A Beta(1, 1) prior is updated by 12 successes in 20 trials. Give the posterior mean and the 95% central interval (use Beta(13, 9)).', answer: `Mean 13/22 ≈ 0.591; the exact 95% central interval is (${bLo}, ${bHi}), from the Beta(13, 9) quantiles computed by inverting its CDF.` },
      { level: 'intermediate', q: 'With normal prior μ ~ N(0, 4) and observation x̄ = 3 from n = 4 draws with σ² = 1, find the posterior mean and variance.', answer: 'Precision 1/4 + 4 = 4.25, variance 1/4.25 ≈ 0.2353, mean (0 + 12)/4.25 ≈ 2.824.' },
      { level: 'challenge', q: 'Show that the Beta distribution is conjugate for a binomial likelihood.', hint: 'p(x|p) ∝ pˣ(1−p)ⁿ⁻ˣ and Beta(p;a,b) ∝ pᵃ⁻¹(1−p)ᵇ⁻¹.', answer: 'The product is proportional to pᵃ⁺ˣ⁻¹(1−p)ᵇ⁺ⁿ⁻ˣ⁻¹, the kernel of Beta(a + x, b + n − x).' },
      { level: 'challenge', q: 'Prove that the posterior mean is a weighted average of prior mean and sample mean for the normal-normal model, and that the posterior variance is smaller than both the prior variance and σ²/n.', answer: 'Precision posterior = precision prior + precision data, so variance = 1/(1/σ₀² + n/σ²) < min(σ₀², σ²/n); the mean is (μ₀/σ₀² + nμ̂/σ²)/(1/σ₀² + n/σ²), a convex combination with those weights.' },
    ]),
    refs([
      'Bishop, C. M. (2006). Pattern Recognition and Machine Learning. Springer. Chapters 1-2 on probability, Bayes theorem and the beta-binomial and Gaussian models. ISBN 978-0-387-31073-2.',
      'Gelman, A., Carlin, J. B., Stern, H. S., Dunson, D. B., Vehtari, A. and Rubin, D. B. (2013). Bayesian Data Analysis (3rd ed.). CRC Press. Chapters 1-3 on probability, single-parameter and multiparameter models. ISBN 978-1-4398-4095-5.',
      'McElreath, R. (2020). Statistical Rethinking: A Bayesian Course with Examples in R and Stan (2nd ed.). CRC Press. Chapter 2 (small worlds and large worlds) and chapter 3 on sampling the posterior. https://xcelab.net/rm/statistical-rethinking/',
      'Kahneman, D. and Tversky, A. (1973). On the psychology of prediction. Psychological Review, 80(4), 237-251. https://doi.org/10.1037/h0034747',
      'Gigerenzer, G. and Hoffrage, U. (1995). How to improve Bayesian reasoning without instruction: frequency formats. Psychological Review, 102(4), 684-704. https://doi.org/10.1037/0033-295X.102.4.684',
      'DeGroot, M. H. and Schervish, M. J. (2012). Probability and Statistics (4th ed.). Pearson. Chapters 1-5 on conditional probability, Bayes theorem and decision theory.',
      'R Documentation: pbeta, qbeta (Beta distribution). https://stat.ethz.ch/R-manual/R-devel/library/stats/html/Beta.html',
      'SciPy documentation: scipy.stats.beta. https://docs.scipy.org/doc/scipy/reference/generated/scipy.stats.beta.html',
    ]),
  ] },
]

const content: PlanetContent = planet({
  id: 'bayes', title: 'Bayes\u2019 Theorem', subtitle: 'Conditional probability, likelihood ratios and conjugate posteriors',
  intro: r`Why a positive test on a rare disease is usually a false alarm, how odds frame updating, and why conjugate priors make Bayesian inference exact. This planet proves Bayes' rule from the product rule, works through screening examples, derives the beta-binomial and normal posteriors, and lets you move prevalence and test accuracy in a lab that computes every posterior live.`,
}, chapters)
export default content

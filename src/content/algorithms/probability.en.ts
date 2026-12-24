import type { PlanetContent, Block } from '../types'
const r = String.raw
const p = (text: string): Block => ({ t: 'p', text })
const e = (label: string, tex: string): Block => ({ t: 'eq', label, tex })
const posterior = (q: number) => 0.95 * q / (0.95 * q + 0.1 * (1 - q))
const content: PlanetContent = { id: 'probability', language: 'en', title: 'Probability Theory', subtitle: 'Events, random variables, expectation and Bayes’ theorem', intro: 'Reason about uncertainty with a few axioms. This planet has worked examples and a chart, but no laboratory.', chapters: [
 { id: 'idea', title: 'Axioms and conditioning', kind: 'fundamentals', blocks: [
  p('Objectives: condition on evidence and compute expectation and variance. Prerequisites: sets and sums.'),
  p('A probability assigns $P(A)\\ge0$ to events, gives the whole sample space probability 1 and adds over countably many disjoint events. For $P(B)>0$, $P(A\\mid B)=P(A\\cap B)/P(B)$. Events are independent when $P(A\\cap B)=P(A)P(B)$.') ] },
 { id: 'math', title: 'Bayes, expectation and variance', kind: 'math', blocks: [
  p('Writing the intersection two ways and splitting B over A and its complement gives Bayes’ theorem.'),
  e('Bayes', r`P(A\mid B)=\frac{P(B\mid A)P(A)}{P(B\mid A)P(A)+P(B\mid A^c)P(A^c)}`),
  e('Expectation and variance of a discrete variable', r`E[X]=\sum_xxP(X=x),\qquad\operatorname{Var}X=E[(X-E X)^2]=E[X^2]-(E X)^2`),
  p('Expectation is linear even without independence. Variances add for independent variables. For a continuous variable, sums become integrals against a density, and a density value is not itself a probability.') ] },
 { id: 'examples', title: 'Worked examples', kind: 'concepts', blocks: [
  { t: 'example', title: 'A screening test', problem: 'Find the chance of disease after a positive result (illustrative numbers).', given: ['prevalence 0.01', 'sensitivity 0.95', 'specificity 0.90'], formula: r`P(D\mid +)=P(+\mid D)P(D)/P(+)`, steps: ['True positives: 0.95 × 0.01 = 0.0095', 'False positives: 0.10 × 0.99 = 0.099', 'P(+) = 0.1085'], answer: '0.0095 / 0.1085 = 0.087558', interpretation: 'Most positives are false because the disease is rare.' },
  { t: 'chart', chart: { title: 'Posterior against prevalence', xLabel: 'prevalence', yLabel: 'P(disease | positive)', caption: 'Same test, different populations.', series: [{ name: 'posterior', pts: Array.from({ length: 51 }, (_, i): [number, number] => [i / 100, posterior(i / 100)]) }] } },
  { t: 'example', title: 'A fair die', problem: 'Find the mean and variance.', given: ['faces 1 to 6'], formula: r`E[X^2]-(EX)^2`, steps: ['E X = 21/6 = 3.5', 'E X² = 91/6'], answer: 'variance 91/6 - 12.25 = 35/12 ≈ 2.916667', interpretation: 'The mean need not be a possible outcome.' } ] },
 { id: 'practice', title: 'Practice and references', kind: 'practice', blocks: [
  { t: 'quiz', items: [{ q: 'Disjoint events with positive probability are', options: ['independent', 'dependent', 'certain'], correct: 1, why: 'Their intersection has probability 0, not the product.' }] },
  { t: 'exercises', items: [{ level: 'basic', q: 'Two fair coins: P(at least one head)?', answer: '1 - 1/4 = 3/4.' }] },
  { t: 'refs', items: ['Blitzstein, J. K. and Hwang, J. (2019). Introduction to Probability, 2nd ed. CRC Press.', 'Deisenroth, M. P., Faisal, A. A. and Ong, C. S. (2020). Mathematics for Machine Learning, chapter 6. https://mml-book.github.io'] } ] } ] }
export default content

import type { PlanetContent, Block } from '../types'
const r = String.raw
const p = (text: string): Block => ({ t: 'p', text })
const e = (label: string, tex: string): Block => ({ t: 'eq', label, tex })
const lab = (text: string): PlanetContent['chapters'][number] => ({ id: 'lab', title: 'Laboratory (synthetic demonstration)', kind: 'lab', blocks: [p(text), { t: 'lab' }] })
const practice = (q: string, options: string[], correct: number, why: string, ex: string, answer: string, refs: string[]): PlanetContent['chapters'][number] => ({ id: 'practice', title: 'Practice and references', kind: 'practice', blocks: [{ t: 'quiz', items: [{ q, options, correct, why }] }, { t: 'exercises', items: [{ level: 'basic', q: ex, answer }] }, { t: 'refs', items: refs }] })
const content: PlanetContent = { id: 'churn', language: 'en', title: 'Customer Churn Demonstrator', subtitle: 'Risk estimates and cost-aware decisions', intro: 'Estimate who may leave, then decide whether an offer is worth its cost.', chapters: [
 { id: 'idea', title: 'Intuition', kind: 'fundamentals', blocks: [p('Objectives: fit a churn probability and derive a decision threshold. Prerequisite: logistic regression.'), p('A risk score is not a decision. The decision also depends on what acting costs and what it can save.')] },
 { id: 'math', title: 'Model and derivation', kind: 'math', blocks: [
  e('Logistic model', r`p=P(y=1\mid x)=\frac{1}{1+e^{-(b+w^{\top}x)}}`),
  p('Contacting costs C. With probability p the customer would leave, and an offer then retains them with probability s, saving value V. Expected gain is $psV-C$, which is positive exactly when $p>C/(sV)$.'),
  e('Break-even threshold', r`t^*=\frac{C}{sV}`),
  p('Assumptions: probabilities are calibrated, s is known and equal for everyone, and past behaviour resembles the future.')] },
 { id: 'examples', title: 'Worked example and visual', kind: 'concepts', blocks: [
  { t: 'example', title: 'One customer', problem: 'b = -2, w = 0.5 per support call, 3 calls; C = 10, V = 100, s = 0.5.', given: ['illustrative weights'], formula: r`p=\sigma(b+wx)`, steps: ['z = -0.5', 'p = 0.377541', 't = 10/50 = 0.2'], answer: 'contact', interpretation: 'Contact is worthwhile although p is below 0.5.' },
  { t: 'chart', chart: { title: 'Expected gain of contact', xLabel: 'churn probability', yLabel: 'gain', caption: 'Zero at p = 0.2.', series: [{ name: 'gain', pts: [[0, -10], [1, 40]] }] } }] },
 { id: 'limits', title: 'Limitations and applications', kind: 'applications', blocks: [p('Risk is not persuadability: uplift modelling asks who changes behaviour because of an offer. Features recorded after a customer decided to leave leak the answer. Retention planning needs consent, fairness checks and a controlled experiment.')] },
 lab('Change the customer, offer cost and value. The break-even marker moves with the costs.'),
 practice('Raising the offer cost makes the threshold', ['lower', 'higher', 'unchanged'], 1, 't is proportional to C.', 'Find t for C = 15, V = 100, s = 0.5.', '0.3.', ['Verbeke, W., Dejaeger, K., Martens, D., Hur, J. and Baesens, B. (2012). New insights into churn prediction in the telecommunication sector. European Journal of Operational Research, 218(1), 211–229. https://doi.org/10.1016/j.ejor.2011.09.031']) ] }
export default content

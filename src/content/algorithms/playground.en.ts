import { p, eq, def, list, example, quiz, exercises, refs, chart, r, planet } from './helpers'

export default planet({ id: 'playground', title: 'What-if Playground', subtitle: 'Change one thing at a time and explain what moved', intro: 'Change one thing at a time and explain what moved.' }, [
 { id: 'theory', title: 'Theory and mathematics', kind: 'math', blocks: [
  p(r`Objectives: run a controlled what-if experiment with kNN. Prerequisites: distance and kNN.`),
  def('Controlled experiment', r`Vary one setting while the data, metric and random seed stay fixed.`),
  p(r`For 0/1 labels, the kNN score is the share of class 1 among the neighbours. Predict class 1 when it exceeds one half, using odd k and distinct distances to avoid ties.`),
  eq('kNN vote share', r`\hat p_k(x)=\frac1k\sum_{i\in N_k(x)}y_i`),
  p(r`One query cannot show which k is best; use validation data. Application: explaining why a prediction changes.`),
 ] },
 { id: 'practice', title: 'Worked example and practice', kind: 'practice', blocks: [
  example('Query 2.8', 'Points 1, 2 are class A; 4, 5, 6 are class B. Classify 2.8.', ['k = 1, 3, 5'], r`\hat p_k`, [r`Distances in order: 2 (A) 0.8, 4 (B) 1.2, 1 (A) 1.8, 5 (B) 2.2, 6 (B) 3.2`, r`B shares: 0, 1/3, 3/5`], 'A for k = 1 and 3; B for k = 5', 'Changing k alone changed the decision.'),
  chart({ title: 'Share of class B votes', xLabel: 'k', yLabel: 'B share', caption: 'Above 0.5 means class B.', params: [{ id: 'x', label: 'query', min: 1.2, max: 5.8, step: 0.2, init: 2.8 }], build: v => { const n = [1, 2, 4, 5, 6].sort((a, b) => Math.abs(a - v.x) - Math.abs(b - v.x)); return [{ name: 'B share', pts: [1, 3, 5].map((k): [number, number] => [k, n.slice(0, k).filter(p => p >= 4).length / k]) }] } }),
  quiz([{ q: 'What should stay fixed while k is varied?', options: ['Data and metric', 'The prediction', 'The vote share', 'Nothing'], correct: 0, why: 'Otherwise the cause is unclear.' }]),
  exercises([{ level: 'intermediate', q: 'For query 2.8, what is the B share when all five points vote?', answer: '3/5, the class proportion.' }]),
  refs(['James, G., Witten, D., Hastie, T., Tibshirani, R. and Taylor, J. (2023). An Introduction to Statistical Learning: with Applications in Python. Springer. https://www.statlearning.com/']),
 ] },
])

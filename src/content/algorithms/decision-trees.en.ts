import type { PlanetContent, Block } from '../types'
const r = String.raw
const p = (text: string): Block => ({ t: 'p', text })
const h = (text: string): Block => ({ t: 'h3', text })
const e = (label: string, tex: string): Block => ({ t: 'eq', label, tex })
const l = (...items: string[]): Block => ({ t: 'list', items })
const content: PlanetContent = { id: 'decision-trees', language: 'en', title: 'Decision Trees', subtitle: 'Greedy partitioning with impurity measures', intro: 'Grow a tree of simple threshold questions and calculate why one split beats another.', chapters: [
 { id: 'idea', title: 'Recursive partitioning', kind: 'fundamentals', blocks: [
  p('Objectives: compute impurity, choose a split and explain overfitting. Prerequisites: proportions and logarithms.'),
  p('Each internal node asks whether one feature is at most a threshold. The regions are therefore axis-aligned boxes, and each leaf predicts its majority class.') ] },
 { id: 'impurity', title: 'Impurity and split choice', kind: 'math', blocks: [
  e('Gini and entropy', r`G=1-\sum_kp_k^2,\qquad H=-\sum_kp_k\log_2p_k`),
  e('Quality after a split', r`Q_{split}=\frac{n_L}{n}Q_L+\frac{n_R}{n}Q_R,\qquad \Delta=Q_{parent}-Q_{split}`),
  p('With entropy, $\\Delta$ is the information gain. For a continuous feature the candidates are midpoints between consecutive distinct values. The search is greedy: it picks the best split now and never revisits it.'),
  { t: 'code', lang: 'text', code: 'build(node, depth):\n  if depth = 0 or node is pure: return majority leaf\n  try every feature and midpoint threshold\n  if none lowers weighted Gini: return majority leaf\n  split and recurse with depth - 1' } ] },
 { id: 'control', title: 'Overfitting and limits', kind: 'advanced', blocks: [
  p('Deep trees have low bias and high variance: small data changes can alter the whole structure. Limiting depth or minimum node size reduces variance. Pruning grows a tree and then removes weak branches, for example by penalising the number of leaves.'),
  l('treeFit implements Gini classification splits and a maximum depth.', 'It does not implement entropy, minimum-sample rules, pruning, regression or feature importance.', 'Because it needs an immediate Gini decrease, it can stop early on XOR-like data.', 'Importance scores from trees can be biased towards features with many split points.') ] },
 { id: 'example', title: 'Worked example and use', kind: 'applications', blocks: [
  { t: 'example', title: 'Compare two thresholds', problem: 'Choose between x ≤ 3.5 and x ≤ 4.5.', given: ['x = 1,...,8', 'labels 0,0,0,1,0,1,1,1'], formula: r`G_{split}=\frac{n_L}{n}G_L+\frac{n_R}{n}G_R`, steps: ['Parent: four of each class, G = 0.5', 'At 3.5: left G = 0; right has one 0 and four 1s, G = 0.32', 'Weighted G = 5/8 × 0.32 = 0.2', 'At 4.5: each side has G = 0.375, weighted 0.375', 'Entropy gain at 3.5 is 1 - 0.451205 = 0.548795'], answer: 'x ≤ 3.5: Gini falls by 0.3, against 0.125', interpretation: 'x ≤ 5.5 also gives 0.2; the code keeps the first best threshold, 3.5.' },
  p('Trees are useful where rules must be read, such as screening or triage support. A readable rule is not proof of causation or fairness: check errors across groups and keep human review for consequential decisions.') ] },
 { id: 'lab', title: 'Laboratory (synthetic data)', kind: 'lab', blocks: [ p('The lab uses seeded two-moons data. Change the depth and compare training with test accuracy.'), { t: 'lab' } ] },
 { id: 'practice', title: 'Practice and references', kind: 'practice', blocks: [
  { t: 'quiz', items: [{ q: 'What is the Gini impurity of a pure node?', options: ['0', '0.5', '1'], correct: 0, why: 'One proportion is 1, so 1 - 1 = 0.' }] },
  { t: 'exercises', items: [{ level: 'basic', q: 'Find Gini for proportions 0.75 and 0.25.', answer: '1 - 0.5625 - 0.0625 = 0.375.' }, { level: 'challenge', q: 'Why does XOR defeat a greedy first split?', answer: 'With four balanced points, every single threshold leaves both sides half and half.' }] },
  { t: 'refs', items: ['Breiman, L., Friedman, J., Olshen, R. and Stone, C. (1984). Classification and Regression Trees. Wadsworth.', 'Quinlan, J. R. (1986). Induction of decision trees. Machine Learning, 1, 81–106. https://doi.org/10.1007/BF00116251'] } ] } ] }
export default content

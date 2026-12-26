import type { PlanetContent, Block } from '../types'
const r = String.raw
const p = (text: string): Block => ({ t: 'p', text })
const h = (text: string): Block => ({ t: 'h3', text })
const e = (label: string, tex: string): Block => ({ t: 'eq', label, tex })
const l = (...items: string[]): Block => ({ t: 'list', items })
const content: PlanetContent = { id: 'random-forests', language: 'en', title: 'Random Forests', subtitle: 'Bootstrap sampling, random features and voting', intro: 'Combine varied trees and see why diversity matters.', chapters: [
 { id: 'idea', title: 'Bagging and randomness', kind: 'fundamentals', blocks: [
  p('Objectives: draw a bootstrap sample, combine votes and explain variance reduction. Prerequisites: decision trees, probability and variance.'),
  p('Bagging fits each model on a bootstrap sample: n draws from n rows with replacement. A random forest also restricts the features considered at each split, so trees are less alike.'),
  { t: 'code', lang: 'text', code: 'for each of B trees:\n  draw n rows with replacement\n  grow a tree, choosing one random feature at each split\npredict: fraction of trees voting 1; class 1 only if > 0.5' } ] },
 { id: 'variance', title: 'Why diversity helps', kind: 'math', blocks: [
  e('Variance of an average of B equally correlated predictors', r`\operatorname{Var}\left(\frac1B\sum_{b=1}^{B}T_b\right)=\rho\sigma^2+\frac{1-\rho}{B}\sigma^2`),
  p('More trees shrink only the second term. Lower correlation ρ shrinks the floor, although too much randomness can weaken individual trees. The identity is for averaged numerical outputs, so for majority-vote classification it is intuition, not an error formula.'),
  e('Chance a row is left out of one sample', r`\left(1-\tfrac1n\right)^n\to e^{-1}\approx0.367879`),
  p('Out-of-bag estimation scores each row using only trees that did not sample it. It is a general method and is not implemented in this lab.') ] },
 { id: 'examples', title: 'Worked examples', kind: 'concepts', blocks: [
  { t: 'example', title: 'One bootstrap sample', problem: 'Which rows are out of bag?', given: ['rows 0 to 4', 'draws 2, 0, 2, 4, 1'], formula: r`(1-1/n)^n`, steps: ['Row 2 appears twice', 'Row 3 never appears', 'With n = 5 the chance of omitting a given row is 0.8^5 = 0.32768'], answer: 'Row 3 is out of bag', interpretation: 'Each tree sees a different weighting of the data.' },
  { t: 'example', title: 'Votes and ties', problem: 'Classify from tree votes.', given: ['A: 1,0,1,1,0', 'B: 1,1,0,0'], formula: r`v=\frac1B\sum_bT_b(x)`, steps: ['A: v = 3/5 = 0.6', 'B: v = 2/4 = 0.5'], answer: 'A gives class 1; B gives class 0', interpretation: 'forestVote returns the fraction; the lab predicts 1 only above 0.5, so ties go to 0.' } ] },
 { id: 'use', title: 'Strengths and limits', kind: 'applications', blocks: [
  l('Usually more stable than one deep tree, but not guaranteed to be more accurate on every data set.', 'Costs more time and memory, and is harder to read than one tree.', 'Depth controls each tree; adding trees mainly stabilises the vote.', 'Typical uses include tabular problems in finance, ecology and medicine, with validation.') ] },
 { id: 'lab', title: 'Laboratory (synthetic data)', kind: 'lab', blocks: [ p('The lab compares a forest with one tree on seeded two-moons data. It is binary only, tries one feature per split, and has no out-of-bag score or feature importance.'), { t: 'lab' } ] },
 { id: 'practice', title: 'Practice and references', kind: 'practice', blocks: [
  { t: 'quiz', items: [{ q: 'Which term can more trees not remove?', options: ['ρσ²', '(1-ρ)σ²/B', 'Both vanish'], correct: 0, why: 'It does not depend on B.' }] },
  { t: 'exercises', items: [{ level: 'intermediate', q: 'Find the variance for ρ = 0.3, σ² = 1, B = 10.', answer: '0.3 + 0.7/10 = 0.37.' }] },
  { t: 'refs', items: ['Breiman, L. (2001). Random forests. Machine Learning, 45, 5–32. https://doi.org/10.1023/A:1010933404324', 'Breiman, L. (1996). Bagging predictors. Machine Learning, 24, 123–140. https://doi.org/10.1007/BF00058655'] } ] } ] }
export default content

import type { PlanetContent, Block } from '../types'
const r = String.raw
const p = (text: string): Block => ({ t: 'p', text })
const e = (label: string, tex: string): Block => ({ t: 'eq', label, tex })
const lab = (text: string): PlanetContent['chapters'][number] => ({ id: 'lab', title: 'Laboratory (synthetic demonstration)', kind: 'lab', blocks: [p(text), { t: 'lab' }] })
const practice = (q: string, options: string[], correct: number, why: string, ex: string, answer: string, refs: string[]): PlanetContent['chapters'][number] => ({ id: 'practice', title: 'Practice and references', kind: 'practice', blocks: [{ t: 'quiz', items: [{ q, options, correct, why }] }, { t: 'exercises', items: [{ level: 'basic', q: ex, answer }] }, { t: 'refs', items: refs }] })
const content: PlanetContent = { id: 'text-classifier', language: 'en', title: 'Spam / News Classification Tool', subtitle: 'Multinomial Naive Bayes on word counts', intro: 'Turn a message into word counts and weigh the evidence. The lab covers spam, not news topics.', chapters: [
 { id: 'idea', title: 'Intuition', kind: 'fundamentals', blocks: [
  p('Objectives: tokenise, smooth and compute a posterior. Prerequisites: Bayes’ theorem and logarithms.'),
  p('Words common in one class and rare in the other are evidence. Word order is ignored.') ] },
 { id: 'math', title: 'Model and assumptions', kind: 'math', blocks: [
  e('Class score', r`s_c=\log P(c)+\sum_{w}n_w\log P(w\mid c)`),
  e('Additive smoothing', r`P(w\mid c)=\frac{N_{wc}+\alpha}{N_c+\alpha|V|}`),
  p('It assumes word occurrences are conditionally independent given the class. Smoothing stops one unseen word giving probability zero. Words outside the vocabulary are ignored.') ] },
 { id: 'examples', title: 'Worked example and visual', kind: 'concepts', blocks: [
  { t: 'example', title: 'One word', problem: 'Spam text: free win free. Other text: meet noon. Classify: free.', given: ['equal priors, α = 1, |V| = 4'], formula: r`P(w\mid c)`, steps: ['P(free | spam) = 3/7', 'P(free | not spam) = 1/6', 'Posterior = (3/7) / (3/7 + 1/6)'], answer: 'P(spam) = 0.72', interpretation: 'One word shifts the prior from 0.5.' },
  { t: 'chart', chart: { title: 'Likelihood of the word free', xLabel: 'class (1 spam, 2 other)', yLabel: 'probability', caption: 'Smoothed likelihoods from the example.', yMin: 0, series: [{ name: 'free', kind: 'bar', pts: [[1, 3 / 7], [2, 1 / 6]] }] } } ] },
 { id: 'limits', title: 'Limitations and applications', kind: 'applications', blocks: [
  p('Probabilities are often overconfident. Negation, sarcasm, other languages and deliberate misspellings are handled poorly. It is a useful baseline for email filtering and topic sorting, and needs far more data and held-out testing than this demonstration.') ] },
 lab('Type a message and change α. The training set is eight hand-written messages, so no accuracy is claimed.'),
 practice('Smoothing prevents', ['all errors', 'zero likelihoods', 'tokenisation'], 1, 'Every known word gets positive mass.', 'What does the lab report for a message with no known words?', '0.5, the class prior.', ['Manning, C. D., Raghavan, P. and Schütze, H. (2008). Introduction to Information Retrieval, chapter 13. Cambridge University Press. https://nlp.stanford.edu/IR-book/']) ] }
export default content

import { p, eq, def, example, quiz, exercises, refs, chart, r, planet } from './helpers'

export default planet({ id: 'hyperparameter-sim', title: 'Hyperparameter Simulator', subtitle: 'Search for good settings without fooling yourself', intro: 'Search for good settings without fooling yourself.' }, [
 { id: 'theory', title: 'Theory and mathematics', kind: 'math', blocks: [
  def('Hyperparameter', r`A setting fixed before fitting, such as k in kNN or the depth of a tree.`),
  p(r`Suppose a fraction q of the search distribution gives near-best results. Each independent random trial misses it with probability 1-q, so all n miss with probability (1-q)^n.`),
  eq('Hyperparameter', r`P=1-(1-q)^n`),
 ] },
 { id: 'practice', title: 'Worked example and practice', kind: 'practice', blocks: [
  example('How many trials', 'The good region is 5% of the space. How many random trials give a 95% chance of hitting it?', ['q = 0.05'], r`1-(1-q)^n\ge0.95`, [r`0.95^n\le0.05`, r`n\ge\ln0.05/\ln0.95=58.4`], '59 trials', 'The count depends on q.'),
  chart({ title: 'Chance of a good trial', xLabel: 'trials n', yLabel: 'probability', caption: 'Returns diminish as n grows.', params: [{ id: 'q', label: 'good fraction', min: 0.01, max: 0.2, step: 0.01, init: 0.05 }], build: v => [{ name: 'P', pts: Array.from({ length: 21 }, (_, i): [number, number] => [5*i, 1-(1-v.q)**(5*i)]) }] }),
  quiz([{ q: 'Where should hyperparameters be chosen?', options: ['Validation folds', 'Test set', 'Training error only', 'After deployment only'], correct: 0, why: 'The test set must stay unseen.' }]),
  exercises([{ level: 'basic', q: 'Three hyperparameters have 5 values each, with 5-fold validation. How many fits does a grid need?', answer: '125 combinations times 5 folds = 625 fits.' }]),
  refs(['Bergstra, J. and Bengio, Y. (2012). Random search for hyper-parameter optimization. Journal of Machine Learning Research, 13, 281–305. https://jmlr.org/papers/v13/bergstra12a.html']),
 ] },
])

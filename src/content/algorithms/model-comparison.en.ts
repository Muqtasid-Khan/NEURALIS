import { p, eq, def, list, example, quiz, exercises, refs, chart, r, planet } from './helpers'

export default planet({ id: 'model-comparison', title: 'Model Comparison Workbench', subtitle: 'Compare two models on the same folds', intro: 'Compare two models on the same folds.' }, [
 { id: 'theory', title: 'Theory and mathematics', kind: 'math', blocks: [
  p(r`Objectives: compute paired fold differences and judge their size. Prerequisites: Model Validation Simulator.`),
  def('Paired comparison', r`Score both models on identical folds and analyse $d_j=E_{A,j}-E_{B,j}$.`),
  p(r`Pairing removes variation that both models share, such as an unusually hard fold. Summarise the differences by their mean and sample standard deviation.`),
  eq('Paired t statistic', r`t=\frac{\bar d}{s_d/\sqrt k}`),
  p(r`Cross-validation folds share training data, so differences are not independent and this t value is only a descriptive guide. Also compare with a simple baseline and consider cost.`),
 ] },
 { id: 'practice', title: 'Worked example and practice', kind: 'practice', blocks: [
  example('Five folds', 'Errors A: .12 .10 .14 .11 .13. Errors B: .10 .09 .12 .11 .11.', ['k = 5'], r`t=\bar d\sqrt k/s_d`, [r`$d=.02,.01,.02,0,.02$`, r`$\bar d=0.014,\;s_d=0.0089$`, r`$t=3.5$`], 'B has lower error by 0.014 on average', 'B is consistently no worse here, though the gap may be too small to matter.'),
  chart({ title: 't against spread of differences', xLabel: 's_d', yLabel: 't', caption: 'The same gap is weaker evidence when folds disagree.', params: [{ id: 'd', label: 'mean difference', min: 0.002, max: 0.03, step: 0.002, init: 0.014 }], build: v => [{ name: 't', pts: Array.from({ length: 8 }, (_, i): [number, number] => [0.005 * (i + 1), v.d * Math.sqrt(5) / (0.005 * (i + 1))]) }] }),
  quiz([{ q: 'Why use the same folds for both models?', options: ['To pair the differences', 'To train faster', 'To remove the test set', 'To raise accuracy'], correct: 0, why: 'Shared variation cancels.' }]),
  exercises([{ level: 'intermediate', q: 'With 95% of cases negative, what accuracy does always predicting negative get?', answer: '0.95, so accuracy alone can mislead.' }]),
  refs(['James, G., Witten, D., Hastie, T., Tibshirani, R. and Taylor, J. (2023). An Introduction to Statistical Learning: with Applications in Python. Springer. https://www.statlearning.com/']),
 ] },
])

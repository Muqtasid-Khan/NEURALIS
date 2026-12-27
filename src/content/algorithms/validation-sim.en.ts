import { p, eq, def, list, example, quiz, exercises, refs, chart, r, planet } from './helpers'

export default planet({ id: 'validation-sim', title: 'Model Validation Simulator', subtitle: 'Estimate performance on data the model has not seen', intro: 'Estimate performance on data the model has not seen.' }, [
 { id: 'theory', title: 'Theory and mathematics', kind: 'math', blocks: [
  p(r`Objectives: compute a k-fold estimate and avoid leakage. Prerequisites: mean, variance and model fitting.`),
  def('k-fold cross-validation', r`Split the data into k folds; fit on k-1 and score on the remaining one, rotating through all folds.`),
  p(r`Every observation is scored exactly once. All preprocessing and tuning must be fitted inside each training split. If the folds are used to choose a model, report final performance on an untouched test set or use nested cross-validation.`),
  eq('Cross-validation estimate', r`CV_k=\frac1k\sum_{j=1}^kE_j`),
  p(r`Limitations: fold scores are correlated, so $s/\sqrt k$ is only a rough measure of spread. Time series need splits that respect order. Application: comparing classifiers fairly.`),
 ] },
 { id: 'practice', title: 'Worked example and practice', kind: 'practice', blocks: [
  example('Five folds', 'Fold errors are 0.10, 0.14, 0.12, 0.08, 0.16.', ['k = 5'], r`CV_k=\frac1k\sum E_j`, [r`Mean $=0.60/5=0.12$`, r`$s=\sqrt{0.004/4}=0.0316$`, r`$s/\sqrt5=0.0141$`], 'CV error 0.12, rough standard error 0.014', 'Differences much smaller than this spread are weak evidence.'),
  chart({ title: 'Training size per fit', xLabel: 'k', yLabel: 'training observations', caption: 'More folds train on more data but need more fits.', params: [{ id: 'n', label: 'sample size', min: 100, max: 1000, step: 100, init: 200 }], build: v => [{ name: 'n(k-1)/k', pts: Array.from({ length: 9 }, (_, i): [number, number] => [i + 2, v.n * (i + 1) / (i + 2)]) }] }),
  quiz([{ q: 'Where should a scaler be fitted?', options: ['On each training split only', 'On all the data', 'On the validation fold', 'On the test set'], correct: 0, why: 'Otherwise information leaks.' }, { q: 'How often is each observation used for scoring in k-fold?', options: ['Once', 'k times', 'k-1 times', 'Never'], correct: 0, why: 'It sits in exactly one fold.' }]),
  exercises([{ level: 'basic', q: 'With n = 500 and k = 10, how large is each training split?', answer: '450.' }]),
  refs(['James, G., Witten, D., Hastie, T., Tibshirani, R. and Taylor, J. (2023). An Introduction to Statistical Learning: with Applications in Python. Springer. https://www.statlearning.com/']),
 ] },
])

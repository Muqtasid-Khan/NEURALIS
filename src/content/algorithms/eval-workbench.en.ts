import type { PlanetContent, Block } from '../types'
const r = String.raw
const p = (text: string): Block => ({ t: 'p', text })
const e = (label: string, tex: string): Block => ({ t: 'eq', label, tex })
const lab = (text: string): PlanetContent['chapters'][number] => ({ id: 'lab', title: 'Laboratory (synthetic demonstration)', kind: 'lab', blocks: [p(text), { t: 'lab' }] })
const practice = (q: string, options: string[], correct: number, why: string, ex: string, answer: string, refs: string[]): PlanetContent['chapters'][number] => ({ id: 'practice', title: 'Practice and references', kind: 'practice', blocks: [{ t: 'quiz', items: [{ q, options, correct, why }] }, { t: 'exercises', items: [{ level: 'basic', q: ex, answer }] }, { t: 'refs', items: refs }] })
const content: PlanetContent = { id: 'eval-workbench', language: 'en', title: 'Preprocessing and Model Evaluation Workbench', subtitle: 'Imputation, thresholds and ROC analysis', intro: 'Prepare data without leakage and compare models with suitable metrics.', chapters: [
 { id: 'idea', title: 'Intuition', kind: 'fundamentals', blocks: [
  p('Objectives: impute safely, read a confusion matrix and compare ROC curves. Prerequisite: proportions.'),
  p('Anything learned during preprocessing, such as a mean used to fill gaps, must come from training data only.') ] },
 { id: 'math', title: 'Metrics and assumptions', kind: 'math', blocks: [
  e('Precision, recall and F1', r`P=\frac{TP}{TP+FP},\quad R=\frac{TP}{TP+FN},\quad F_1=\frac{2TP}{2TP+FP+FN}`),
  e('Area under the ROC curve', r`\mathrm{AUC}=\Pr(S_+>S_-)+\tfrac12\Pr(S_+=S_-)`),
  p('Test rows should resemble future data and be independent of training. Mean imputation is most defensible when values are missing completely at random; it shrinks variance.') ] },
 { id: 'examples', title: 'Worked example and visual', kind: 'concepts', blocks: [
  { t: 'example', title: 'A confusion matrix', problem: 'TP 40, FP 10, FN 20, TN 30.', given: ['100 test cases'], formula: r`F_1=2TP/(2TP+FP+FN)`, steps: ['Accuracy = 70/100', 'Precision = 40/50 = 0.8', 'Recall = 40/60 ≈ 0.666667', 'F1 = 80/110 ≈ 0.727273'], answer: 'accuracy 0.7, F1 0.727', interpretation: 'One number hides the balance of error types.' },
  { t: 'chart', chart: { title: 'Metrics compared', xLabel: 'metric (1 precision, 2 recall, 3 F1)', yLabel: 'value', caption: 'From the matrix above.', yMin: 0, series: [{ name: 'value', kind: 'bar', pts: [[1, 0.8], [2, 2 / 3], [3, 8 / 11]] }] } } ] },
 { id: 'limits', title: 'Limitations and applications', kind: 'applications', blocks: [
  p('AUC ignores calibration and error costs, and can look good under heavy class imbalance. Choose thresholds on validation data, not test data. These checks apply to screening, fraud review and other classifiers.') ] },
 lab('Move the threshold, noise and missing fraction. The threshold changes the matrix but not AUC. The lab does not do scaling or cross-validation.'),
 practice('Changing the threshold changes', ['AUC', 'the confusion matrix', 'the training labels'], 1, 'AUC summarises all thresholds.', 'With no predicted positives, what is precision?', 'Undefined: 0 divided by 0.', ['Fawcett, T. (2006). An introduction to ROC analysis. Pattern Recognition Letters, 27(8), 861–874. https://doi.org/10.1016/j.patrec.2005.10.010', 'Kaufman, S., Rosset, S., Perlich, C. and Stitelman, O. (2012). Leakage in data mining. ACM Transactions on Knowledge Discovery from Data, 6(4). https://doi.org/10.1145/2382577.2382579']) ] }
export default content

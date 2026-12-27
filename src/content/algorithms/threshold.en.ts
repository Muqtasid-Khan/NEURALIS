import { p, eq, def, list, example, quiz, exercises, refs, chart, r, planet } from './helpers'

export default planet({ id: 'threshold', title: 'Classification Threshold Explorer', subtitle: 'Costs, metrics and the decision cut-off', intro: 'How the cut-off on a predicted probability trades one kind of error for another.' }, [

 { id: 'theory', title: 'Theory and mathematics', kind: 'math', blocks: [
  p(r`Objectives: derive the cost-optimal threshold, compute the confusion-matrix metrics and explain their trade-offs. Prerequisites: conditional probability and Logistic Regression.`),
  def('Decision rule', r`Given a score $\hat p(x)\approx P(Y=1\mid x)$, predict 1 when $\hat p(x)\ge t$. The threshold $t$ is chosen after fitting.`),
  eq('Metrics', r`\text{precision}=\frac{TP}{TP+FP},\quad \text{recall}=\frac{TP}{TP+FN},\quad \text{FPR}=\frac{FP}{FP+TN},\quad F_1=\frac{2TP}{2TP+FP+FN}`),
  p(r`Derivation. Let $p=P(Y=1\mid x)$ and let correct decisions cost 0. Predicting 1 has expected cost $(1-p)c_{FP}$; predicting 0 costs $p\,c_{FN}$. Predict 1 when the first is no larger:`),
  eq('Bayes threshold', r`(1-p)c_{FP}\le p\,c_{FN}\iff p\ge t^*=\frac{c_{FP}}{c_{FP}+c_{FN}}`),
  p(r`This needs calibrated probabilities and known costs. Raising $t$ cannot increase recall or FPR; precision usually rises but need not. The ROC curve plots recall against FPR over all $t$.`),
 ] },
 { id: 'practice', title: 'Worked example and practice', kind: 'practice', blocks: [
  example('Metrics at one threshold', 'Evaluate a classifier on 200 cases.', ['TP = 40', 'FP = 10', 'FN = 20', 'TN = 130'], r`\text{precision, recall, FPR, } F_1`, [r`Precision $=40/50=0.800$`, r`Recall $=40/60=0.667$`, r`FPR $=10/140=0.071$`, r`$F_1=80/110=0.727$`, r`Accuracy $=170/200=0.850$`], 'Precision 0.800, recall 0.667, F1 0.727', 'Accuracy looks high although one positive in three is missed.'),
  chart({ title: 'Expected cost of each decision', xLabel: 'P(Y=1|x)', yLabel: 'expected cost', caption: 'The lines cross at the optimal threshold.', params: [{ id: 'k', label: 'c_FN / c_FP', min: 1, max: 9, step: 1, init: 4 }], build: v => [{ name: 'predict 1', pts: [[0, 1], [1, 0]] }, { name: 'predict 0', pts: [[0, 0], [1, v.k]] }] }),
  list(['Using 0.5 automatically when the two errors cost different amounts.', 'Tuning the threshold on the test set.', 'Reading uncalibrated scores as probabilities.']),
  p(r`Revision: $t^*=c_{FP}/(c_{FP}+c_{FN})$. Choose $t$ on validation data. Next: compare models in the Model Comparison Workbench.`),
  quiz([{ q: 'If a false negative costs 4 and a false positive costs 1, what is the optimal threshold?', options: ['0.2', '0.25', '0.5', '0.8'], correct: 0, why: '1/(1+4) = 0.2.' }, { q: 'Raising the threshold can never do what?', options: ['Increase recall', 'Increase precision', 'Lower the false positive rate', 'Lower accuracy'], correct: 0, why: 'The set of predicted positives only shrinks.' }]),
  exercises([{ level: 'intermediate', q: 'TP = 30, FP = 30, FN = 10. Find precision, recall and F1.', answer: 'Precision 0.5, recall 0.75, F1 = 60/100 = 0.6.' }]),
  refs(['Fawcett, T. (2006). An introduction to ROC analysis. Pattern Recognition Letters, 27(8), 861–874. https://doi.org/10.1016/j.patrec.2005.10.010', 'Elkan, C. (2001). The foundations of cost-sensitive learning. Proceedings of the 17th International Joint Conference on Artificial Intelligence (IJCAI), 973–978.']),
 ] },
])

import { p, eq, def, example, quiz, exercises, refs, chart, r, planet, rocPoints } from './helpers'

export default planet({ id: 'performance-sim', title: 'Performance Analysis Simulator', subtitle: 'Judge a classifier across every threshold', intro: 'Judge a classifier across every threshold.' }, [
 { id: 'theory', title: 'Theory and mathematics', kind: 'math', blocks: [
  def('ROC curve', r`The true positive rate plotted against the false positive rate as the threshold varies.`),
  p(r`The area under the empirical ROC curve equals the fraction of positive-negative pairs in which the positive scores higher, counting ties as one half.`),
  eq('ROC curve', r`AUC=\frac{1}{n_+n_-}\sum_{i\in+}\sum_{j\in-}(\mathbf 1[s_i>s_j]+\tfrac12\mathbf 1[s_i=s_j])`),
 ] },
 { id: 'practice', title: 'Worked example and practice', kind: 'practice', blocks: [
  example('Count the pairs', 'Positive scores 0.9, 0.6, 0.4; negative scores 0.7, 0.3, 0.2, 0.1.', ['3 positives', '4 negatives'], r`AUC=\text{correct pairs}/(n_+n_-)`, [r`0.9 beats 4 negatives`, r`0.6 and 0.4 each beat 3`], 'AUC = 10/12 = 0.833', 'A random positive outranks a random negative in 10 of 12 pairs.'),
  chart({ title: 'Operating point', xLabel: 'FPR', yLabel: 'TPR', caption: 'Move the threshold along the curve.', params: [{ id: 't', label: 'threshold', min: 0, max: 1, step: 0.05, init: 0.5 }], build: v => [{ name: 'ROC', pts: rocPoints([0.9, 0.6, 0.4], [0.7, 0.3, 0.2, 0.1]) }, { name: 'you', kind: 'scatter', pts: [[[0.7,0.3,0.2,0.1].filter(s => s>=v.t).length/4,[0.9,0.6,0.4].filter(s => s>=v.t).length/3]] }] }),
  quiz([{ q: 'What AUC does random ranking give on average?', options: ['0.5','0','1','0.25'], correct: 0, why: 'Each pair is ordered correctly half the time.' }]),
  exercises([{ level: 'basic', q: 'Find TPR and FPR at threshold 0.5.', answer: 'TPR = 2/3 and FPR = 1/4.' }]),
  refs(['Fawcett, T. (2006). An introduction to ROC analysis. Pattern Recognition Letters, 27(8), 861–874. https://doi.org/10.1016/j.patrec.2005.10.010']),
 ] },
])

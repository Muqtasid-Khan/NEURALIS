import { p, eq, def, list, example, quiz, exercises, refs, chart, r, planet } from './helpers'

export default planet({ id: 'noise-experiments', title: 'Dataset Noise Experiments', subtitle: 'Measure how noisy data affects estimates and scores', intro: 'Measure how noisy data affects estimates and scores.' }, [
 { id: 'theory', title: 'Theory and mathematics', kind: 'math', blocks: [
  p(r`Objectives: separate feature, target and label noise and quantify their effects. Prerequisites: probability and variance.`),
  def('Label noise', r`A recorded class that differs from the true class.`),
  p(r`For two classes, suppose labels flip with probability $\rho$ independently of the classifier’s correctness. A recorded match happens when the model is right and the label is kept, or wrong and the label flips.`),
  eq('Observed accuracy', r`A_{obs}=A(1-\rho)+(1-A)\rho`),
  p(r`Independence often fails in real data, where hard cases are mislabelled more. More data reduces random error but not systematic bias. Application: auditing annotated datasets.`),
 ] },
 { id: 'practice', title: 'Worked example and practice', kind: 'practice', blocks: [
  example('Noisy labels', 'True accuracy 0.9, flip rate 0.1.', ['A = 0.9', 'rho = 0.1'], r`A(1-\rho)+(1-A)\rho`, [r`$0.81+0.01$`], '0.82', 'A good model looks worse.'), example('Averaging', 'Noise sd 6, 9 independent readings.', ['sigma = 6', 'n = 9'], r`SE=\sigma/\sqrt n`, [r`$6/3$`], '2', 'Averaging reduces random noise.'), example('Slope uncertainty', 'Regression with noise variance 4 and Sxx = 100.', ['fixed x, independent errors'], r`SE(b)=\sigma/\sqrt{S_{xx}}`, [r`$2/10$`], '0.2', 'Wider spread in x gives a steadier slope.'),
  chart({ title: 'Observed accuracy under label noise', xLabel: 'flip rate', yLabel: 'observed accuracy', caption: 'At flip rate 0.5 the labels carry no information.', params: [{ id: 'a', label: 'true accuracy', min: 0.5, max: 1, step: 0.05, init: 0.9 }], build: v => [{ name: 'observed', pts: Array.from({ length: 11 }, (_, i): [number, number] => [i / 20, v.a * (1 - i / 20) + (1 - v.a) * i / 20]) }] }),
  quiz([{ q: 'What does more data not remove?', options: ['Systematic bias', 'Sampling variance', 'Random averaging error', 'Standard error'], correct: 0, why: 'Bias does not average out.' }, { q: 'Observed accuracy at rho = 0.5 is what?', options: ['0.5', '0', '1', 'A'], correct: 0, why: 'The formula reduces to 0.5.' }]),
  exercises([{ level: 'intermediate', q: 'If observed accuracy is 0.74 and rho = 0.1, find A.', answer: '(0.74 - 0.1) / 0.8 = 0.8.' }]),
  refs(['Frénay, B. and Verleysen, M. (2014). Classification in the presence of label noise: a survey. IEEE Transactions on Neural Networks and Learning Systems, 25(5), 845–869. https://doi.org/10.1109/TNNLS.2013.2292894']),
 ] },
])

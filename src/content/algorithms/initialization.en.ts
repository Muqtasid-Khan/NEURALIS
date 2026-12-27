import { p, eq, def, example, quiz, exercises, refs, chart, r, planet } from './helpers'

export default planet({ id: 'initialization', title: 'Initialization Experiments', subtitle: 'How starting weights control signal size and symmetry', intro: 'How starting weights control signal size and symmetry.' }, [
 { id: 'theory', title: 'Theory and mathematics', kind: 'math', blocks: [
  def('Fan-in', r`The number n of inputs to a unit.`),
  p(r`Let z be the sum of n independent products of independent inputs and zero-mean weights. For ReLU units with symmetric pre-activations, the second moment is half the previous variance, so He initialization uses 2/n.`),
  eq('Fan-in', r`\mathrm{Var}(z)=n\,\mathrm{Var}(w)\,E[x^2]`),
 ] },
 { id: 'practice', title: 'Worked example and practice', kind: 'practice', blocks: [
  example('Width 256', 'Choose the weight standard deviation.', ['n = 256'], r`\sigma_w=\sqrt{g/n}`, [r`Linear, g=1: sigma=0.0625`, r`ReLU, g=2: sigma=0.0884`], '0.0625 for linear, 0.0884 for ReLU', 'With standard deviation 1 the variance would grow 256-fold per linear layer.'),
  chart({ title: 'Signal variance through layers', xLabel: 'layer', yLabel: 'variance', caption: 'A per-layer factor other than 1 shrinks or explodes.', params: [{ id: 'g', label: 'n Var(w)', min: 0.5, max: 1.5, step: 0.1, init: 0.8 }], build: v => [{ name: 'variance', pts: Array.from({ length: 11 }, (_, L): [number, number] => [L,v.g**L]) }] }),
  quiz([{ q: 'Why not start all weights at the same value?', options: ['Units stay identical','Loss becomes negative','Inputs vanish','It forces overfitting'], correct: 0, why: 'Symmetric units get identical updates.' }]),
  exercises([{ level: 'intermediate', q: 'If n Var(w) = 0.5, what is the variance factor after 10 linear layers?', answer: '0.5^10 = 1/1024.' }]),
  refs(['X. Glorot and Y. Bengio, AISTATS, 2010; K. He et al., Delving deep into rectifiers, ICCV, 2015 (not verified online).']),
 ] },
])

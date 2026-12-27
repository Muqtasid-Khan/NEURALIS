import { p, eq, def, example, quiz, exercises, refs, chart, r, planet } from './helpers'

export default planet({ id: 'initialization', title: 'Initialization Experiments', subtitle: 'How starting weights control signal size and symmetry', intro: 'How starting weights control signal size and symmetry.' }, [
 { id: 'theory', title: 'Theory and mathematics', kind: 'math', blocks: [
  def('Fan-in', r`The number n of inputs to a unit.`),
  p(r`Let $z=\sum_{i=1}^n w_ix_i$. Assume the weights are independent, have mean zero and a common variance, and are independent of the inputs, and every input has the same second moment $E[x^2]$. Cross terms vanish because $E[w_iw_j]=0$, giving the formula below. A linear layer with zero-mean inputs keeps variance when $\mathrm{Var}(w)=1/n$.`),
  p(r`If the previous pre-activation $u$ is symmetric about zero and $x=\max(0,u)$, then $E[x^2]=\mathrm{Var}(u)/2$, so He initialization uses $\mathrm{Var}(w)=2/n$. Hidden units with identical incoming and outgoing weights receive identical gradients and stay identical under plain gradient descent.`),
  eq('Fan-in', r`\mathrm{Var}(z)=n\,\mathrm{Var}(w)\,E[x^2]`),
 ] },
 { id: 'practice', title: 'Worked example and practice', kind: 'practice', blocks: [
  example('Width 256', 'Choose the weight standard deviation.', ['n = 256'], r`\sigma_w=\sqrt{g/n}`, [r`Linear, g=1: sigma=0.0625`, r`ReLU, g=2: sigma=0.0884`], '0.0625 for linear, 0.0884 for ReLU', 'With standard deviation 1 the variance would grow 256-fold per linear layer.'),
  chart({ title: 'Signal variance through layers', xLabel: 'layer', yLabel: 'variance', caption: 'A per-layer factor other than 1 shrinks or explodes.', params: [{ id: 'g', label: 'n Var(w)', min: 0.5, max: 1.5, step: 0.1, init: 0.8 }], build: v => [{ name: 'variance', pts: Array.from({ length: 11 }, (_, L): [number, number] => [L,v.g**L]) }] }),
  quiz([{ q: 'Why not start all weights at the same value?', options: ['Units stay identical','Loss becomes negative','Inputs vanish','It forces overfitting'], correct: 0, why: 'Symmetric units get identical updates.' }]),
  exercises([{ level: 'intermediate', q: 'If n Var(w) = 0.5, what is the variance factor after 10 linear layers?', answer: '0.5^10 = 1/1024.' }]),
  refs(['Glorot, X. and Bengio, Y. (2010). Understanding the difficulty of training deep feedforward neural networks. AISTATS, PMLR 9, 249–256. https://proceedings.mlr.press/v9/glorot10a.html', 'He, K., Zhang, X., Ren, S. and Sun, J. (2015). Delving deep into rectifiers: surpassing human-level performance on ImageNet classification. ICCV, 1026–1034. https://doi.org/10.1109/ICCV.2015.123']),
 ] },
])

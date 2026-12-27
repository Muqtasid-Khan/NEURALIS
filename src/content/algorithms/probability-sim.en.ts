import { p, eq, def, list, example, quiz, exercises, refs, chart, r, planet } from './helpers'

export default planet({ id: 'probability-sim', title: 'Probability Simulator', subtitle: 'Monte Carlo estimates and their error', intro: 'Estimating probabilities by repeated random trials, and measuring the error.' }, [

 { id: 'theory', title: 'Theory and mathematics', kind: 'math', blocks: [
  p(r`Objectives: build a Monte Carlo estimator, derive its standard error and choose a sample size. Prerequisites: Probability Theory and Statistics.`),
  def('Monte Carlo estimator', r`For independent trials with $I_i=1$ when event $A$ occurs, $\hat p_n=\frac1n\sum_{i=1}^n I_i$.`),
  p(r`Derivation. $E[I_i]=p$ and $\mathrm{Var}(I_i)=p-p^2$. By linearity $E[\hat p_n]=p$, and by independence:`),
  eq('Standard error', r`\mathrm{Var}(\hat p_n)=\frac{p(1-p)}{n},\qquad SE=\sqrt{\frac{p(1-p)}{n}}`),
  p(r`Chebyshev gives $P(|\hat p_n-p|\ge\varepsilon)\le p(1-p)/(n\varepsilon^2)\to0$, proving the weak law of large numbers here. The central limit theorem gives the approximate 95% interval $\hat p_n\pm1.96\,SE$, which is poor when $np$ or $n(1-p)$ is small.`),
 ] },
 { id: 'practice', title: 'Worked example and practice', kind: 'practice', blocks: [
  example('Two dice', 'Estimate P(sum = 7). Find the error at n = 600 and the n needed for a half-width of 0.01.', ['p = 1/6', 'n = 600'], r`SE=\sqrt{p(1-p)/n}`, [r`$p(1-p)=5/36$`, r`$SE=\sqrt{(5/36)/600}=0.0152$`, r`$1.96\,SE=0.0298$`, r`$n\ge1.96^2(5/36)/0.01^2=5335.6$`], 'Half-width 0.030 at n = 600; 5336 trials for 0.01', 'Halving the error needs about four times as many trials.'),
  chart({ title: 'Standard error against number of trials', xLabel: 'n', yLabel: 'SE', caption: 'The error falls like one over the square root of n.', params: [{ id: 'q', label: 'true probability', min: 0.05, max: 0.5, step: 0.05, init: 0.15 }], build: v => [{ name: 'SE', pts: Array.from({ length: 20 }, (_, i): [number, number] => [100 * (i + 1), Math.sqrt(v.q * (1 - v.q) / (100 * (i + 1)))]) }] }),
  list(['Believing a run of failures makes success due.', 'Expecting the count, not the proportion, to approach its expectation.', 'Treating one simulation result as exact.']),
  p(r`Revision: unbiased, $SE\propto n^{-1/2}$. Next: Overfitting and Underfitting Simulator.`),
  quiz([{ q: 'To halve the standard error, multiply n by what?', options: ['4', '2', '8', '16'], correct: 0, why: 'SE is proportional to 1/√n.' }, { q: 'Which p gives the largest standard error at fixed n?', options: ['0.5', '0.1', '0.9', '1'], correct: 0, why: 'p(1−p) peaks at 0.5.' }]),
  exercises([{ level: 'basic', q: 'Find SE for p = 0.5 and n = 100.', answer: 'sqrt(0.25/100) = 0.05.' }]),
  refs(['L. Wasserman, All of Statistics, Springer, 2004.']),
 ] },
])

import { p, eq, def, list, example, quiz, exercises, refs, chart, r, planet } from './helpers'

export default planet({ id: 'healthcare', title: "Healthcare Demonstrations", subtitle: "Read a screening result correctly", intro: "Read a screening result correctly." }, [
 { id: 'theory', title: 'Theory and mathematics', kind: 'math', blocks: [
  p(r`The problem: Read a screening result correctly. All numbers here are synthetic and illustrative.`),
  def("Positive predictive value", r`The probability of the condition given a positive test.`),
  p(r`Apply Bayes’ theorem: divide true positives by all positives, where prevalence is $\pi$, sensitivity $s$ and specificity $c$.`),
  eq("Positive predictive value", r`PPV=\frac{s\pi}{s\pi+(1-c)(1-\pi)}`),
  p(r`Sensitivity and specificity can differ between populations. This is a teaching model, not medical advice; real use needs clinical validation, consent and privacy safeguards.`),
 ] },
 { id: 'practice', title: 'Worked example and practice', kind: 'practice', blocks: [
  example("Rare condition", "Find PPV for prevalence 1%.", ["s = 0.90","c = 0.95"], r`PPV`, [r`0.009/(0.009+0.0495)=0.154`], "About 15%", "Most positives are false, so confirmation testing is needed."),
  chart({ title: "Prevalence changes PPV", xLabel: "prevalence", yLabel: "PPV", caption: "Read a screening result correctly", params: [{ id: 'c', label: "specificity", min: 0.8, max: 0.99, step: 0.01, init: 0.95 }], build: v => [{ name: "PPV", pts: Array.from({length:10},(_,i):[number,number]=>[(i+1)/100,0.9*(i+1)/100/(0.9*(i+1)/100+(1-v.c)*(1-(i+1)/100))]) }] }),
  quiz([{ q: "What raises PPV most directly for a rare condition?", options: ["Higher specificity","A larger font","Lower prevalence","Lower sensitivity"], correct: 0, why: "It removes false positives." }]),
  exercises([{ level: 'intermediate', q: "Find PPV when c = 0.99, keeping other values.", answer: "0.009/(0.009+0.0099) = 0.476." }]),
  refs(["Altman, D. G. and Bland, J. M. (1994). Diagnostic tests 2: predictive values. BMJ, 309(6947), 102. https://doi.org/10.1136/bmj.309.6947.102"]),
 ] },
])

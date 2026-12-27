import { p, eq, def, list, example, quiz, exercises, refs, chart, r, planet } from './helpers'

export default planet({ id: 'business', title: "Business Intelligence", subtitle: "Decide whom to contact to retain customers", intro: "Decide whom to contact to retain customers." }, [
 { id: 'theory', title: 'Theory and mathematics', kind: 'math', blocks: [
  p(r`The problem: Decide whom to contact to retain customers. All numbers here are synthetic and illustrative.`),
  def("Expected profit", r`Probability-weighted gain minus cost.`),
  p(r`Let $p$ be churn probability, $s$ the chance that contact saves a churner, $V$ the saved value and $C$ the contact cost. Contact when expected profit is positive.`),
  eq("Expected profit", r`psV-C>0\iff p>\frac{C}{sV}`),
  p(r`The rule needs calibrated $p$. Estimate $s$ with a randomised trial, since some customers stay anyway and contact may annoy others.`),
 ] },
 { id: 'practice', title: 'Worked example and practice', kind: 'practice', blocks: [
  example("Threshold", "V = 200, s = 0.3, C = 15.", ["currency units"], r`p>C/(sV)`, [r`15/60=0.25`], "Contact when p > 0.25", "The cut-off follows from money, not from 0.5."),
  chart({ title: "Profit per contact", xLabel: "churn probability", yLabel: "expected profit", caption: "Decide whom to contact to retain customers", params: [{ id: 'c', label: "contact cost", min: 5, max: 40, step: 5, init: 15 }], build: v => [{ name: "expected profit", pts: Array.from({length:11},(_,i):[number,number]=>[i/10,60*i/10-v.c]) }] }),
  quiz([{ q: "What happens to the threshold if contact cost rises?", options: ["It rises","It falls","It stays 0.5","It becomes negative"], correct: 0, why: "C is in the numerator." }]),
  exercises([{ level: 'intermediate', q: "Find the expected profit at p = 0.5.", answer: "0.5 x 60 - 15 = 15." }]),
  refs(["Elkan, C. (2001). The foundations of cost-sensitive learning. Proceedings of the 17th International Joint Conference on Artificial Intelligence (IJCAI), 973–978."]),
 ] },
])

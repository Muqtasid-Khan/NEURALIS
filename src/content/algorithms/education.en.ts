import { p, eq, def, list, example, quiz, exercises, refs, chart, r, planet } from './helpers'

export default planet({ id: 'education', title: "Education Applications", subtitle: "Estimate pass probability to offer support", intro: "Estimate pass probability to offer support." }, [
 { id: 'theory', title: 'Theory and mathematics', kind: 'math', blocks: [
  p(r`The problem: Estimate pass probability to offer support. All numbers here are synthetic and illustrative.`),
  def("Logistic model", r`A sigmoid applied to a linear score of study hours $h$.`),
  p(r`The model assumes the log-odds of passing are linear in $h$. The coefficients here are chosen for illustration, not fitted to real students.`),
  eq("Logistic model", r`p(h)=\frac{1}{1+e^{-(b_0+b_1h)}}`),
  p(r`Hours are associated with results but the model does not prove cause. Use predictions to offer support, never to deny opportunity, and check errors across groups.`),
 ] },
 { id: 'practice', title: 'Worked example and practice', kind: 'practice', blocks: [
  example("Ten hours", "Take b0 = -4 and b1 = 0.5.", ["h = 10"], r`p(10)`, [r`p=1/(1+e^{-1})=0.731`], "0.731", "The 0.5 boundary is at 8 hours."),
  chart({ title: "Pass probability", xLabel: "study hours", yLabel: "probability", caption: "Estimate pass probability to offer support", params: [{ id: 'b', label: "slope b1", min: 0.1, max: 1, step: 0.1, init: 0.5 }], build: v => [{ name: "probability", pts: Array.from({length:11},(_,i):[number,number]=>[2*i,1/(1+Math.exp(4-v.b*2*i))]) }] }),
  quiz([{ q: "What does b1 > 0 mean?", options: ["Odds rise with hours","Hours cause passing","p is linear","Everyone passes"], correct: 0, why: "The log-odds increase." }]),
  exercises([{ level: 'intermediate', q: "Where is p = 0.5 when b1 = 0.4?", answer: "At h = 10." }]),
  refs(["James, G., Witten, D., Hastie, T., Tibshirani, R. and Taylor, J. (2023). An Introduction to Statistical Learning: with Applications in Python. Springer. https://www.statlearning.com/"]),
 ] },
])

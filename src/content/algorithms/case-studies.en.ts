import { p, eq, def, list, example, quiz, exercises, refs, chart, r, planet } from './helpers'

export default planet({ id: 'case-studies', title: "Real-world ML Case Studies", subtitle: "Compare a demand forecast using two error measures", intro: "Compare a demand forecast using two error measures." }, [
 { id: 'theory', title: 'Theory and mathematics', kind: 'math', blocks: [
  p(r`The problem: Compare a demand forecast using two error measures. All numbers here are synthetic and illustrative.`),
  def("Error measures", r`MAE averages absolute errors; RMSE takes the root of the mean squared error.`),
  p(r`Define the target, split by time, compare against a simple baseline, then choose the metric that matches the cost of a miss. Squaring gives large errors more weight.`),
  eq("Error measures", r`MAE=\frac1n\sum|e_i|,\qquad RMSE=\sqrt{\frac1n\sum e_i^2}`),
  p(r`Four points cannot validate a system. Monitor drift after deployment and keep a person able to override unusual forecasts.`),
 ] },
 { id: 'practice', title: 'Worked example and practice', kind: 'practice', blocks: [
  example("One large miss", "Actual 10, 12, 14, 40; forecast 11, 11, 15, 30.", ["4 periods"], r`MAE,\;RMSE`, [r`MAE=13/4=3.25,\quad RMSE=\sqrt{103/4}=5.07`], "MAE 3.25, RMSE 5.07", "RMSE reacts more strongly to the miss."),
  chart({ title: "Effect of the largest error", xLabel: "largest error", yLabel: "score", caption: "Compare a demand forecast using two error measures", params: [{ id: 'a', label: "other errors", min: 0, max: 5, step: 1, init: 1 }], build: v => [{ name: "score", pts: Array.from({length:11},(_,i):[number,number]=>[2*i,(3*v.a+2*i)/4]) }, { name: "RMSE", pts: Array.from({length:11},(_,i):[number,number]=>[2*i,Math.sqrt((3*v.a**2+(2*i)**2)/4)]) }] }),
  quiz([{ q: "Which metric penalises large errors more?", options: ["RMSE","MAE","Both equally","Neither"], correct: 0, why: "Errors are squared." }]),
  exercises([{ level: 'intermediate', q: "Find MAE and RMSE if all four errors equal 2.", answer: "Both equal 2." }]),
  refs(["Hyndman, R. J. and Athanasopoulos, G. (2021). Forecasting: Principles and Practice, 3rd ed. OTexts. https://otexts.com/fpp3/"]),
 ] },
])

import { p, eq, list, code, quiz, exercises, refs, chart, planet } from './helpers'

export default planet({ id: "python-lab", title: "Interactive Python Laboratory", subtitle: "Experiment with gradient descent step sizes", intro: "Experiment with gradient descent step sizes" }, [
 { id: 'math', title: 'Objectives and mathematics', kind: 'math', blocks: [
  p("Objectives: predict a result, run the script locally, change eta and explain the difference. Prerequisites: Learning Rate Experiments."),
  eq('Model', "w_{k+1}=w_k-\\eta\\,2(w_k-3)\\;\\Rightarrow\\;w_k-3=(1-2\\eta)^k(w_0-3)"),
  p("The objective is $(w-3)^2$. The closed form shows convergence exactly when $0<\\eta<1$ (for nonoptimal initialization). Predict each printed value before running it."),
 ] },
 { id: 'code', title: 'Python, experiment and practice', kind: 'practice', blocks: [
  p('This site does not run Python. Copy the example to run it yourself; the output shown is a reference output.'),
  code('python', "for eta in (0.1, 0.5, 1.1):\n    w = 0.0\n    for _ in range(10):\n        w -= eta * 2 * (w - 3)\n    print(eta, round(w, 4))"),
  code('text', "0.1 2.6779\n0.5 3.0\n1.1 -15.5752", 'Reference output'),
  list(["Common mistake: judging convergence from a single step."]),
  chart({ title: "Ten iterations", xLabel: "iteration", yLabel: "w", caption: 'Computed in the browser from the formula, not by running Python.', params: [{ id: "e", label: "eta", min: 0.05, max: 0.95, step: 0.05, init: 0.1 }], build: v => [{ name: "w", pts: Array.from({length:11},(_,i):[number,number]=>[i,3-3*(1-2*v.e)**i]) }] }),
  quiz([{ q: "Which eta reaches 3 in one step?", options: ["0.5","0.1","1","1.1"], correct: 0, why: "The factor 1 - 2 eta is zero." }]),
  exercises([{ level: 'intermediate', q: "Edit the script for eta = 1 from w = 0. What happens?", answer: "w alternates between 6 and 0 and never converges." }]),
  refs(["Python Software Foundation. The Python Tutorial. Python 3 documentation. https://docs.python.org/3/tutorial/"]),
 ] },
])

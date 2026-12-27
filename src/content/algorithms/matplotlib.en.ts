import { p, eq, list, code, quiz, exercises, refs, chart, planet } from './helpers'

export default planet({ id: "matplotlib", title: "Matplotlib", subtitle: "Plot a function and its derivative honestly", intro: "Plot a function and its derivative honestly" }, [
 { id: 'math', title: 'Objectives and mathematics', kind: 'math', blocks: [
  p("Objectives: sample a function, label axes and save a figure. Prerequisites: derivatives."),
  eq('Model', "f(x)=x^2,\\qquad f'(x)=2x"),
  p("A plot joins finitely many samples $(x_k,f(x_k))$, so a coarse grid can hide features. The tangent at $a$ is $y=a^2+2a(x-a)$."),
 ] },
 { id: 'code', title: 'Python, experiment and practice', kind: 'practice', blocks: [
  p('This site does not run Python. Copy the example to run it yourself; the output shown is a reference output.'),
  code('python', "import numpy as np\nimport matplotlib.pyplot as plt\nx = np.linspace(-2, 2, 5)\nfig, ax = plt.subplots()\nax.plot(x, x**2, label='f')\nax.plot(x, 2*x, label=\"f'\")\nax.set(xlabel='x', ylabel='value')\nax.legend()\nfig.savefig('plot.png')\nprint(x)\nprint(x**2)"),
  code('text', "[-2. -1.  0.  1.  2.]\n[4. 1. 0. 1. 4.]", 'Reference output'),
  list(["Common mistake: leaving axes unlabelled."]),
  chart({ title: "Tangent to x squared", xLabel: "x", yLabel: "y", caption: 'Computed in the browser from the formula, not by running Python.', params: [{ id: "a", label: "point a", min: -2, max: 2, step: 0.5, init: 1 }], build: v => [{ name: "y", pts: Array.from({length:9},(_,i):[number,number]=>[i/2-2,v.a*v.a+2*v.a*(i/2-2-v.a)]) }] }),
  quiz([{ q: "What is the slope of x squared at 1?", options: ["2","1","0","4"], correct: 0, why: "f'(1) = 2." }]),
  exercises([{ level: 'intermediate', q: "Why use more than 5 points in linspace?", answer: "To draw the curve smoothly; five points give straight segments." }]),
  refs(["Matplotlib developers. Quick start guide. Matplotlib documentation. https://matplotlib.org/stable/users/explain/quick_start.html"]),
 ] },
])

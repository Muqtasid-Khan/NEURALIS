import { p, eq, list, code, quiz, exercises, refs, chart, planet } from './helpers'

export default planet({ id: "model-implementation", title: "Model Implementation", subtitle: "Implement linear regression by gradient descent", intro: "Implement linear regression by gradient descent" }, [
 { id: 'math', title: 'Objectives and mathematics', kind: 'math', blocks: [
  p("Objectives: derive the gradient and check code against the exact solution. Prerequisites: Gradient Descent and NumPy."),
  eq('Model', "J(w)=\\frac1{2n}\\lVert Xw-y\\rVert^2,\\qquad\\nabla J=\\frac1nX^{\\top}(Xw-y),\\qquad w\\leftarrow w-\\eta\\nabla J"),
  p("$X$ has a column of ones for the intercept, $y$ holds targets and $\\eta$ is the step. Differentiating the squared norm gives $X^{\\top}$ times the residual. For this convex objective a small enough $\\eta$ converges."),
 ] },
 { id: 'code', title: 'Python, experiment and practice', kind: 'practice', blocks: [
  p('This site does not run Python. Copy the example to run it yourself; the output shown is a reference output.'),
  code('python', "import numpy as np\nX = np.c_[np.ones(4), [1, 2, 3, 4]]\ny = np.array([2, 3, 5, 6])\nw = np.zeros(2)\nfor _ in range(5000):\n    w -= 0.1 * X.T @ (X @ w - y) / len(y)\nprint(w.round(3))\nprint(np.linalg.lstsq(X, y, rcond=None)[0].round(3))"),
  code('text', "[0.5 1.4]\n[0.5 1.4]", 'Reference output'),
  list(["Common mistake: omitting the intercept column or using too large a step."]),
  chart({ title: "Cost against slope (intercept 0.5)", xLabel: "slope", yLabel: "J", caption: 'Computed in the browser from the formula, not by running Python.', params: [{ id: "b", label: "largest slope", min: 2, max: 3, step: 0.2, init: 2.6 }], build: v => [{ name: "J", pts: Array.from({length:11},(_,i):[number,number]=>{const b=v.b*i/10;return [b,[1,2,3,4].reduce((s,x,k)=>s+(0.5+b*x-[2,3,5,6][k])**2,0)/8]}) }] }),
  quiz([{ q: "What shape is the gradient here?", options: ["(2,)","(4,)","(4, 2)","scalar"], correct: 0, why: "One component per weight." }]),
  exercises([{ level: 'intermediate', q: "Why compare with lstsq?", answer: "It gives the exact least-squares answer as an independent check." }]),
  refs(["Boyd, S. and Vandenberghe, L. (2004). Convex Optimization. Cambridge University Press. https://doi.org/10.1017/CBO9780511804441"]),
 ] },
])

import { p, eq, list, code, quiz, exercises, refs, chart, planet } from './helpers'

export default planet({ id: "numpy", title: "NumPy", subtitle: "Compute linear algebra on whole arrays", intro: "Compute linear algebra on whole arrays" }, [
 { id: 'math', title: 'Objectives and mathematics', kind: 'math', blocks: [
  p("Objectives: use shapes, matrix products and axis reductions. Prerequisites: Vectors and Matrices."),
  eq('Model', "\\hat y=Xw,\\qquad X\\in\\mathbb R^{n\\times d},\\ w\\in\\mathbb R^{d},\\ \\hat y\\in\\mathbb R^{n}"),
  p("Row $i$ of $X$ is one sample, so $\\hat y_i=\\sum_j X_{ij}w_j$. The operator @ performs this product. The inner dimensions must agree; * is elementwise."),
 ] },
 { id: 'code', title: 'Python, experiment and practice', kind: 'practice', blocks: [
  p('This site does not run Python. Copy the example to run it yourself; the output shown is a reference output.'),
  code('python', "import numpy as np\nX = np.array([[1.0, 2.0], [3.0, 4.0], [5.0, 6.0]])\nw = np.array([0.5, 1.0])\nprint(X.shape, w.shape)\nprint(X @ w)\nprint(X.mean(axis=0))"),
  code('text', "(3, 2) (2,)\n[2.5 5.5 8.5]\n[3. 4.]", 'Reference output'),
  list(["Common mistake: using * when a matrix product is intended."]),
  chart({ title: "Prediction for the sample (1, 2)", xLabel: "second weight", yLabel: "prediction", caption: 'Computed in the browser from the formula, not by running Python.', params: [{ id: "a", label: "first weight", min: 0, max: 3, step: 0.5, init: 0.5 }], build: v => [{ name: "prediction", pts: Array.from({length:9},(_,i):[number,number]=>[i/2,v.a+2*(i/2)]) }] }),
  quiz([{ q: "Which axis gives one mean per column?", options: ["axis=0","axis=1","axis=2","none"], correct: 0, why: "axis=0 collapses the rows." }]),
  exercises([{ level: 'intermediate', q: "What is the shape of X.T @ X here?", answer: "(2, 2)." }]),
  refs(["NumPy developers. NumPy: the absolute basics for beginners. NumPy documentation. https://numpy.org/doc/stable/user/absolute_beginners.html"]),
 ] },
])

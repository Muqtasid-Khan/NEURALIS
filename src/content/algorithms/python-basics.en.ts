import { p, eq, list, code, quiz, exercises, refs, chart, planet } from './helpers'

export default planet({ id: "python-basics", title: "Python Fundamentals for ML", subtitle: "Turn summation formulas into loops and functions", intro: "Turn summation formulas into loops and functions" }, [
 { id: 'math', title: 'Objectives and mathematics', kind: 'math', blocks: [
  p("Objectives: use variables, lists, loops and functions to compute a mean and variance. Prerequisites: summation notation."),
  eq('Model', "\\bar x=\\frac1n\\sum_{i=1}^n x_i,\\qquad s^2=\\frac1{n-1}\\sum_{i=1}^n(x_i-\\bar x)^2"),
  p("$x_i$ is an observation and $n$ the count. Each $\\sum$ becomes sum() over a generator. Dividing by $n-1$ corrects the bias from estimating the mean, assuming independent observations; it needs $n\\ge2$."),
 ] },
 { id: 'code', title: 'Python, experiment and practice', kind: 'practice', blocks: [
  p('This site does not run Python. Copy the example to run it yourself; the output shown is a reference output.'),
  code('python', "def mean(x):\n    return sum(x) / len(x)\n\ndef sample_var(x):\n    m = mean(x)\n    return sum((v - m) ** 2 for v in x) / (len(x) - 1)\n\ndata = [2, 4, 6, 8]\nprint(mean(data))\nprint(round(sample_var(data), 3))"),
  code('text', "5.0\n6.667", 'Reference output'),
  list(["Common mistake: writing ^ for a power; Python uses **."]),
  chart({ title: "Variance grows with the square of spread", xLabel: "scale factor", yLabel: "variance", caption: 'Computed in the browser from the formula, not by running Python.', params: [{ id: "c", label: "largest scale", min: 1, max: 5, step: 1, init: 3 }], build: v => [{ name: "variance", pts: Array.from({length:11},(_,i):[number,number]=>[v.c*i/10,(v.c*i/10)**2*20/3]) }] }),
  quiz([{ q: "What is range(3)?", options: ["0, 1, 2","1, 2, 3","0, 1, 2, 3","3"], correct: 0, why: "The stop value is excluded." }]),
  exercises([{ level: 'intermediate', q: "Add 10 to every value. What happens to the mean and variance?", answer: "The mean rises by 10; the variance is unchanged." }]),
  refs(["Python Software Foundation. The Python Tutorial. Python 3 documentation. https://docs.python.org/3/tutorial/"]),
 ] },
])

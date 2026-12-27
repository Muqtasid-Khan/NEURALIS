import { p, eq, list, code, quiz, exercises, refs, chart, planet } from './helpers'

export default planet({ id: "code-examples", title: "Code Examples", subtitle: "A leak-free kNN pipeline in scikit-learn", intro: "A leak-free kNN pipeline in scikit-learn" }, [
 { id: 'math', title: 'Objectives and mathematics', kind: 'math', blocks: [
  p("Objectives: split, scale and classify without leakage. Prerequisites: kNN and Feature Scaling Experiments."),
  eq('Model', "z_j=\\frac{x_j-\\mu_j}{\\sigma_j},\\qquad d(z,z')=\\sqrt{\\sum_j(z_j-z'_j)^2}"),
  p("$\\mu_j$ and $\\sigma_j$ come from the training split. The Pipeline guarantees this: fit learns them and the neighbours, and score reuses them. One split gives a noisy estimate."),
 ] },
 { id: 'code', title: 'Python, experiment and practice', kind: 'practice', blocks: [
  p('This site does not run Python. Copy the example to run it yourself; the output shown is a reference output.'),
  code('python', "from sklearn.datasets import load_iris\nfrom sklearn.model_selection import train_test_split\nfrom sklearn.pipeline import make_pipeline\nfrom sklearn.preprocessing import StandardScaler\nfrom sklearn.neighbors import KNeighborsClassifier\nX, y = load_iris(return_X_y=True)\nXtr, Xte, ytr, yte = train_test_split(X, y, test_size=0.3, random_state=0, stratify=y)\nm = make_pipeline(StandardScaler(), KNeighborsClassifier(5)).fit(Xtr, ytr)\nprint(len(Xtr), len(Xte))\nprint(round(m.score(Xte, yte), 3))"),
  code('text', "105 45\n0.978", 'Reference output'),
  list(["Common mistake: fitting the scaler on all data before splitting."]),
  chart({ title: "Uncertainty of an accuracy estimate", xLabel: "test size", yLabel: "standard error", caption: 'Computed in the browser from the formula, not by running Python.', params: [{ id: "a", label: "accuracy", min: 0.5, max: 0.95, step: 0.05, init: 0.9 }], build: v => [{ name: "standard error", pts: Array.from({length:10},(_,i):[number,number]=>[20*(i+1),Math.sqrt(v.a*(1-v.a)/(20*(i+1)))]) }] }),
  quiz([{ q: "What does fit on a pipeline learn from?", options: ["Training data only","All data","Test data","Labels of the test set"], correct: 0, why: "Only what is passed to fit." }]),
  exercises([{ level: 'intermediate', q: "What does stratify=y do?", answer: "It keeps class proportions similar in both splits." }]),
  refs(["scikit-learn developers. Pipelines and composite estimators. scikit-learn User Guide. https://scikit-learn.org/stable/modules/compose.html"]),
 ] },
])

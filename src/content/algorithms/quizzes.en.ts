import { p, eq, quiz, exercises, refs, planet } from './helpers'

export default planet({ id: 'quizzes', title: "Interactive Quizzes", subtitle: "Interpret model results", intro: "Interpret model results." }, [
 { id: 'method', title: 'How to use this assessment', kind: 'math', blocks: [ p("Use exam mode to hide explanations until you submit. Revise Performance Analysis Simulator for missed items."), eq('Key result', "F_1=\\frac{2TP}{2TP+FP+FN}") ] },
 { id: 'practice', title: 'Questions', kind: 'practice', blocks: [
  quiz([{ q: "95% of cases are negative. A model predicting all negative has what recall?", options: ["0", "0.95", "1", "0.05"], correct: 0, why: "Accuracy 0.95 hides that no positive is found." },{ q: "Low training error and high validation error suggest what?", options: ["Overfitting", "Underfitting", "Perfect fit", "No variance"], correct: 0, why: "Underfitting would raise training error too." }]),
  exercises([{ level: 'intermediate', q: "TP = 8, FP = 2, FN = 4. Find F1. (3 decimals)", answer: "16 / (16 + 2 + 4) = 0.727.", value: 0.7273, tol: 0.001 }]),
  refs(['James, G., Witten, D., Hastie, T., Tibshirani, R. and Taylor, J. (2023). An Introduction to Statistical Learning: with Applications in Python. Springer. https://www.statlearning.com/']),
 ] },
])

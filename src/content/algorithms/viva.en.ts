import { p, eq, quiz, exercises, refs, planet } from './helpers'

export default planet({ id: 'viva', title: "Viva Preparation", subtitle: "Explain ideas aloud and handle follow-ups", intro: "Explain ideas aloud and handle follow-ups." }, [
 { id: 'method', title: 'How to use this assessment', kind: 'math', blocks: [ p("Answer aloud first, then compare with the model answer and attempt the follow-up."), eq('Key result', "Av=\\lambda v,\\ v\\ne0") ] },
 { id: 'practice', title: 'Questions', kind: 'practice', blocks: [
  quiz([{ q: "Which matrix gives PCA its directions?", options: ["The covariance matrix", "The identity matrix", "The confusion matrix", "The label vector"], correct: 0, why: "Its eigenvectors are the principal axes." }]),
  exercises([{ level: 'intermediate', q: "Why centre data before PCA? Follow-up: does scaling matter?", answer: "Centring measures spread about the mean. Scaling matters because large units dominate variance." },{ level: 'intermediate', q: "Why does L1 regularisation give zeros? Follow-up: compare L2.", answer: "The L1 constraint has corners on the axes where optima often lie. L2 shrinks smoothly and rarely gives exact zeros." }]),
  refs(['James, G., Witten, D., Hastie, T., Tibshirani, R. and Taylor, J. (2023). An Introduction to Statistical Learning: with Applications in Python. Springer. https://www.statlearning.com/']),
 ] },
])

import { p, eq, quiz, exercises, refs, planet } from './helpers'

export default planet({ id: 'mcq', title: "MCQ Assessment", subtitle: "Test concepts and catch common confusions", intro: "Test concepts and catch common confusions." }, [
 { id: 'method', title: 'How to use this assessment', kind: 'math', blocks: [ p("Answer before reading the explanation. Each explanation names the likely mistake. Revise Probability Theory, Vectors and Matrices or Gradient Descent if needed."), eq('Key result', "\\mathrm{Var}(aX+b)=a^2\\mathrm{Var}(X)") ] },
 { id: 'practice', title: 'Questions', kind: 'practice', blocks: [
  quiz([{ q: "Var(3X + 2) equals what, if Var(X) = 4?", options: ["36", "12", "14", "38"], correct: 0, why: "Square the factor 3; the shift 2 has no effect." },{ q: "In which direction does a small gradient descent step move?", options: ["Against the gradient", "Along the gradient", "At right angles to it", "Towards the origin"], correct: 0, why: "The gradient points to steepest increase." },{ q: "What does P(A | B) condition on?", options: ["B has occurred", "A has occurred", "Both are independent", "B is impossible"], correct: 0, why: "Swapping A and B is the inverse fallacy." }]),
  exercises([{ level: 'intermediate', q: "Find the determinant of the matrix with rows (2,1) and (1,2). (3 decimals)", answer: "4 - 1 = 3.", value: 3, tol: 0.001 },{ level: 'intermediate', q: "Find the largest eigenvalue of that matrix. (3 decimals)", answer: "Eigenvalues solve (2 - t)^2 = 1, so t = 1 or 3.", value: 3, tol: 0.001 }]),
  refs(['James, G., Witten, D., Hastie, T., Tibshirani, R. and Taylor, J. (2023). An Introduction to Statistical Learning: with Applications in Python. Springer. https://www.statlearning.com/']),
 ] },
])

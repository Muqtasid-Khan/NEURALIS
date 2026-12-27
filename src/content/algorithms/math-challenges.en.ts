import { p, eq, quiz, exercises, refs, planet } from './helpers'

export default planet({ id: 'math-challenges', title: "Mathematical Challenges", subtitle: "Combine calculus, linear algebra and statistics", intro: "Combine calculus, linear algebra and statistics." }, [
 { id: 'method', title: 'How to use this assessment', kind: 'math', blocks: [ p("Derive before you calculate. Hints: differentiate the sigmoid, find covariance eigenvalues, and maximise the log-likelihood."), eq('Key result', "\\sigma'(z)=\\sigma(z)(1-\\sigma(z))") ] },
 { id: 'practice', title: 'Questions', kind: 'practice', blocks: [
  quiz([{ q: "A differentiable convex function has zero gradient at w. What is w?", options: ["A global minimum", "A maximum", "A saddle point", "Only a local minimum"], correct: 0, why: "Convexity rules out the other cases." }]),
  exercises([{ level: 'intermediate', q: "Evaluate the sigmoid derivative at 0. (3 decimals)", answer: "0.5 times 0.5 = 0.25.", value: 0.25, tol: 0.001 },{ level: 'intermediate', q: "Covariance rows are (3,1) and (1,3). Find the variance fraction of the first principal component. (3 decimals)", answer: "Eigenvalues 4 and 2, so 4/6 = 0.667.", value: 0.6667, tol: 0.001 },{ level: 'intermediate', q: "7 successes in 10 Bernoulli trials. Find the maximum likelihood estimate of p. (3 decimals)", answer: "Set 7/p - 3/(1-p) = 0, so p = 0.7.", value: 0.7, tol: 0.001 }]),
  refs(['James, G., Witten, D., Hastie, T., Tibshirani, R. and Taylor, J. (2023). An Introduction to Statistical Learning: with Applications in Python. Springer. https://www.statlearning.com/']),
 ] },
])

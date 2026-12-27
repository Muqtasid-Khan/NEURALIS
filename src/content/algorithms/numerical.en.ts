import { p, eq, quiz, exercises, refs, planet } from './helpers'

export default planet({ id: 'numerical', title: "Numerical Exercises", subtitle: "Calculate, round and check", intro: "Calculate, round and check." }, [
 { id: 'method', title: 'How to use this assessment', kind: 'math', blocks: [ p("Keep full precision while working and round only the final value to 3 decimals. The tolerance is 0.001."), eq('Key result', "P(D\\mid +)=\\frac{P(+\\mid D)P(D)}{P(+)}") ] },
 { id: 'practice', title: 'Questions', kind: 'practice', blocks: [
  quiz([{ q: "Which divisor gives the unbiased sample variance?", options: ["n - 1", "n", "n + 1", "2n"], correct: 0, why: "Dividing by n underestimates on average." }]),
  exercises([{ level: 'intermediate', q: "Prevalence 0.01, sensitivity 0.9, specificity 0.95. Find P(disease | positive). (3 decimals)", answer: "0.009 / (0.009 + 0.0495) = 0.154.", value: 0.1538, tol: 0.001 },{ level: 'intermediate', q: "Find the least-squares slope for (1,2), (2,4), (3,5). (3 decimals)", answer: "Sxy = 3, Sxx = 2, slope 1.5.", value: 1.5, tol: 0.001 },{ level: 'intermediate', q: "Find the sample variance of 2, 4, 9. (3 decimals)", answer: "Mean 5; squares 9 + 1 + 16 = 26; 26 / 2 = 13.", value: 13.0, tol: 0.001 }]),
  refs(['James, G., Witten, D., Hastie, T., Tibshirani, R. and Taylor, J. (2023). An Introduction to Statistical Learning: with Applications in Python. Springer. https://www.statlearning.com/']),
 ] },
])

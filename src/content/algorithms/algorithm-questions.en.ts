import { p, eq, quiz, exercises, refs, planet } from './helpers'

export default planet({ id: 'algorithm-questions', title: "Algorithm Questions", subtitle: "Trace algorithms one step at a time", intro: "Trace algorithms one step at a time." }, [
 { id: 'method', title: 'How to use this assessment', kind: 'math', blocks: [ p("Write each intermediate state before the answer. Revise k-Means Clustering, Gradient Descent and Decision Trees."), eq('Key result', "G=1-\\sum_c p_c^2") ] },
 { id: 'practice', title: 'Questions', kind: 'practice', blocks: [
  quiz([{ q: "What are the two repeating steps of k-means?", options: ["Assign, then update means", "Split, then prune", "Sample, then vote", "Project, then rotate"], correct: 0, why: "Tree and forest steps are different algorithms." }]),
  exercises([{ level: 'intermediate', q: "Minimise (w - 3)^2 from w = 0 with step 0.25. Find w after two updates. (3 decimals)", answer: "w1 = 1.5, then w2 = 2.25.", value: 2.25, tol: 0.001 },{ level: 'intermediate', q: "A node has 3 of one class and 1 of another. Find its Gini impurity. (3 decimals)", answer: "1 - 0.5625 - 0.0625 = 0.375.", value: 0.375, tol: 0.001 },{ level: 'intermediate', q: "Find the centroid of the cluster 1, 2, 6. (3 decimals)", answer: "The mean is 3.", value: 3.0, tol: 0.001 }]),
  refs(['James, G., Witten, D., Hastie, T., Tibshirani, R. and Taylor, J. (2023). An Introduction to Statistical Learning: with Applications in Python. Springer. https://www.statlearning.com/']),
 ] },
])

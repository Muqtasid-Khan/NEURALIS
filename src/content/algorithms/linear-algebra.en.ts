import type { PlanetContent, Block } from '../types'
const r = String.raw
const p = (text: string): Block => ({ t: 'p', text })
const e = (label: string, tex: string): Block => ({ t: 'eq', label, tex })
const content: PlanetContent = { id: 'linear-algebra', language: 'en', title: 'Linear Algebra', subtitle: 'Vectors, maps, projections and eigenvectors', intro: 'The language of data matrices. This planet has worked examples and a chart, but no laboratory.', chapters: [
 { id: 'idea', title: 'Vectors, matrices and maps', kind: 'fundamentals', blocks: [
  p('Objectives: solve a linear system, project a vector and find eigenvalues. Prerequisite: school algebra.'),
  p('A data set with n rows and d features is an $n\\times d$ matrix X. A matrix A is a linear map: it satisfies $A(au+bv)=aAu+bAv$. Its column space holds every output Ax; the rank is that space’s dimension, and the null space holds inputs sent to zero.'),
  e('Rank-nullity for an m by n matrix', r`\operatorname{rank}A+\dim\operatorname{null}A=n`) ] },
 { id: 'math', title: 'Projection and decompositions', kind: 'math', blocks: [
  p('To project b onto the columns of A, the residual $b-A\\hat x$ must be orthogonal to every column.'),
  e('Normal equations', r`A^{\top}(b-A\hat x)=0\ \Rightarrow\ A^{\top}A\hat x=A^{\top}b`),
  p('The solution is unique when the columns are independent. An eigenvector keeps its line under A. A real symmetric matrix has orthonormal eigenvectors.'),
  e('Eigen, spectral and singular value decompositions', r`Av=\lambda v,\qquad A=Q\Lambda Q^{\top}\ (A=A^{\top}),\qquad A=U\Sigma V^{\top}`),
  p('The singular value decomposition exists for every real matrix. These ideas drive least squares and PCA.') ] },
 { id: 'examples', title: 'Worked examples', kind: 'concepts', blocks: [
  { t: 'example', title: 'Eigenvalues and a system', problem: 'For A with rows (2,1) and (1,2), find eigenpairs and solve Ax = (4,5).', given: ['A is symmetric'], formula: r`\det(A-\lambda I)=0`, steps: ['(2 - λ)² - 1 = 0 gives λ = 3 and 1', 'Eigenvectors are (1,1) and (1,-1), which are orthogonal', 'det A = 3, so x = ((2×4 - 5)/3, (2×5 - 4)/3)'], answer: 'x = (1, 2)', interpretation: 'Check: 2 + 2 = 4 and 1 + 4 = 5.' },
  { t: 'example', title: 'Projection', problem: 'Project b = (3,1) onto a = (1,1).', given: ['one spanning vector'], formula: r`\hat b=\frac{a^{\top}b}{a^{\top}a}a`, steps: ['aᵀb = 4 and aᵀa = 2', 'The projection is 2a = (2,2)', 'The residual (1,-1) has zero dot product with a'], answer: '(2, 2)', interpretation: 'This is the closest point to b on the line.' },
  { t: 'chart', chart: { title: 'Orthogonal projection', xLabel: 'first coordinate', yLabel: 'second coordinate', caption: 'The residual joins b to its projection at a right angle.', square: true, xMin: 0, xMax: 4, yMin: 0, yMax: 4, series: [{ name: 'line of a', pts: [[0, 0], [4, 4]] }, { name: 'b', pts: [[0, 0], [3, 1]] }, { name: 'residual', pts: [[2, 2], [3, 1]], dashed: true }] } } ] },
 { id: 'practice', title: 'Practice and references', kind: 'practice', blocks: [
  { t: 'quiz', items: [{ q: 'When are the normal equations uniquely solvable?', options: ['Always', 'When the columns are independent', 'Only for square A'], correct: 1, why: 'Then AᵀA is invertible.' }] },
  { t: 'exercises', items: [{ level: 'basic', q: 'What is the rank of the matrix with rows (1,2) and (2,4)?', answer: '1, since the second row is twice the first.' }] },
  { t: 'refs', items: ['Strang, G. (2016). Introduction to Linear Algebra, 5th ed. Wellesley-Cambridge Press.', 'Deisenroth, M. P., Faisal, A. A. and Ong, C. S. (2020). Mathematics for Machine Learning. Cambridge University Press. https://mml-book.github.io'] } ] } ] }
export default content

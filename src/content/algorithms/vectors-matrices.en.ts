import type { PlanetContent, Block } from '../types'
const r = String.raw
const p = (text: string): Block => ({ t: 'p', text })
const e = (label: string, tex: string): Block => ({ t: 'eq', label, tex })
const ball = (f: (c: number, s: number) => number) => Array.from({ length: 73 }, (_, i): [number, number] => { const a = i * Math.PI / 36, c = Math.cos(a), s = Math.sin(a), n = f(c, s); return [c / n, s / n] })
const content: PlanetContent = { id: 'vectors-matrices', language: 'en', title: 'Vectors and Matrices', subtitle: 'Operations, norms and geometry', intro: 'The arithmetic behind feature data. This planet has worked examples and a chart, but no laboratory.', chapters: [
 { id: 'idea', title: 'Operations', kind: 'fundamentals', blocks: [
  p('Objectives: measure length and angle and multiply matrices. Prerequisite: coordinates.'),
  p('Vectors add and scale component by component. An m by n matrix times an n by k matrix is m by k.'),
  e('Matrix product', r`(AB)_{ij}=\sum_{k}A_{ik}B_{kj}`),
  p('Multiplication is associative but generally not commutative, and $(AB)^{\\top}=B^{\\top}A^{\\top}$.') ] },
 { id: 'math', title: 'Norms and angles', kind: 'math', blocks: [
  e('Norms', r`\lVert x\rVert_1=\sum_i|x_i|,\quad\lVert x\rVert_2=\sqrt{x^{\top}x},\quad\lVert x\rVert_\infty=\max_i|x_i|`),
  p('For $v\\ne0$ put $t=u^{\\top}v/\\lVert v\\rVert_2^2$. Expanding $\\lVert u-tv\\rVert_2^2\\ge0$ gives Cauchy-Schwarz, which makes the cosine lie between -1 and 1.'),
  e('Cauchy-Schwarz and angle', r`|u^{\top}v|\le\lVert u\rVert_2\lVert v\rVert_2,\qquad\cos\theta=\frac{u^{\top}v}{\lVert u\rVert_2\lVert v\rVert_2}`),
  p('A square matrix is invertible exactly when its determinant is non-zero. To solve a system numerically, use a solver rather than forming the inverse.') ] },
 { id: 'examples', title: 'Worked examples', kind: 'concepts', blocks: [
  { t: 'example', title: 'Length and similarity', problem: 'Compare u = (3,4) and v = (4,3).', given: ['two vectors'], formula: r`\cos\theta=u^{\top}v/(\lVert u\rVert\lVert v\rVert)`, steps: ['For u the norms are L1 = 7, L2 = 5, max = 4', 'The dot product is 24', 'cos θ = 24/25 = 0.96'], answer: 'θ ≈ 16.2602 degrees', interpretation: 'Cosine similarity ignores length.' },
  { t: 'example', title: 'Order matters', problem: 'A has rows (1,2), (3,4); B swaps coordinates.', given: ['B has rows (0,1), (1,0)'], formula: r`AB\ne BA`, steps: ['AB has rows (2,1), (4,3): columns swapped', 'BA has rows (3,4), (1,2): rows swapped', 'det A = -2, inverse rows (-2, 1), (1.5, -0.5)'], answer: 'AB differs from BA', interpretation: 'The side of multiplication decides what is permuted.' },
  { t: 'chart', chart: { title: 'Unit balls of three norms', xLabel: 'first coordinate', yLabel: 'second coordinate', caption: 'All points at distance 1: diamond, circle and square.', square: true, xMin: -1.2, xMax: 1.2, yMin: -1.2, yMax: 1.2, series: [{ name: 'L1', pts: ball((c, s) => Math.abs(c) + Math.abs(s)) }, { name: 'L2', pts: ball(() => 1) }, { name: 'max', pts: ball((c, s) => Math.max(Math.abs(c), Math.abs(s))) }] } } ] },
 { id: 'practice', title: 'Practice and references', kind: 'practice', blocks: [
  { t: 'quiz', items: [{ q: 'Orthogonal vectors have dot product', options: ['1', '0', '-1'], correct: 1, why: 'Their angle is 90 degrees.' }] },
  { t: 'exercises', items: [{ level: 'basic', q: 'Shape of a 2 by 3 times a 3 by 5 matrix?', answer: '2 by 5.' }] },
  { t: 'refs', items: ['Strang, G. (2016). Introduction to Linear Algebra, 5th ed. Wellesley-Cambridge Press.', 'Deisenroth, M. P., Faisal, A. A. and Ong, C. S. (2020). Mathematics for Machine Learning, chapters 2 and 3. https://mml-book.github.io'] } ] } ] }
export default content

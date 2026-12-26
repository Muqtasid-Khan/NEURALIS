import type { PlanetContent, Block } from '../types'
const r = String.raw
const p = (text: string): Block => ({ t: 'p', text })
const e = (label: string, tex: string): Block => ({ t: 'eq', label, tex })
const lab = (text: string): PlanetContent['chapters'][number] => ({ id: 'lab', title: 'Laboratory (synthetic demonstration)', kind: 'lab', blocks: [p(text), { t: 'lab' }] })
const practice = (q: string, options: string[], correct: number, why: string, ex: string, answer: string, refs: string[]): PlanetContent['chapters'][number] => ({ id: 'practice', title: 'Practice and references', kind: 'practice', blocks: [{ t: 'quiz', items: [{ q, options, correct, why }] }, { t: 'exercises', items: [{ level: 'basic', q: ex, answer }] }, { t: 'refs', items: refs }] })
const content: PlanetContent = { id: 'dimred-studio', language: 'en', title: 'Dimensionality Reduction Studio', subtitle: 'Compare linear projections', intro: 'Test any direction against the PCA optimum and see what one number cannot keep.', chapters: [
 { id: 'idea', title: 'Intuition', kind: 'fundamentals', blocks: [p('Objectives: compute retained variance and recognise a failure case. Prerequisite: PCA.'), p('Projection replaces each point by its shadow on a line.')] },
 { id: 'math', title: 'Derivation', kind: 'math', blocks: [
  e('Variance along a unit vector', r`\operatorname{Var}(v^{\top}x)=v^{\top}\Sigma v`),
  p('Write v in the orthonormal eigenvectors of Σ with coefficients $c_j$, where $\\sum c_j^2=1$. Then the variance is $\\sum c_j^2\\lambda_j\\le\\lambda_1$, with equality along the first eigenvector.'),
  e('Retained share and error', r`\rho(v)=\frac{v^{\top}\Sigma v}{\operatorname{tr}\Sigma},\qquad E(v)=\operatorname{tr}\Sigma-v^{\top}\Sigma v`),
  p('It assumes that variance is a useful measure of information and that structure is close to linear.')] },
 { id: 'examples', title: 'Worked example and visual', kind: 'concepts', blocks: [
  { t: 'example', title: 'A poor direction', problem: 'Points (-2,-1), (-1,-2), (1,2), (2,1) projected on the x axis.', given: ['total variance 20/3'], formula: r`\rho=\Sigma_{11}/\operatorname{tr}\Sigma`, steps: ['x variance is 10/3', 'Share = 0.5', 'PCA keeps 0.9'], answer: '0.5 against 0.9', interpretation: 'The direction matters.' },
  { t: 'chart', chart: { title: 'Share by direction', xLabel: 'direction (degrees)', yLabel: 'share', caption: 'For the four points.', yMin: 0, series: [{ name: 'share', pts: Array.from({ length: 37 }, (_, i): [number, number] => [i * 5, 0.5 + 0.4 * Math.sin(i * Math.PI / 18)]) }] } }] },
 { id: 'limits', title: 'Limitations and applications', kind: 'applications', blocks: [p('A ring has nearly equal variance in all directions, so no line preserves it: nonlinear coordinates such as the angle would be needed. High variance need not help prediction. Uses include compression and exploratory plots.')] },
 lab('Rotate the direction, add noise and switch between a line-shaped cloud and a ring.'),
 practice('The largest share is attained along', ['any direction', 'the first eigenvector', 'the x axis'], 1, 'It gives the largest eigenvalue.', 'For eigenvalues 3 and 1, what is the smallest share?', '0.25.', ['Jolliffe, I. T. and Cadima, J. (2016). Principal component analysis: a review and recent developments. Philosophical Transactions of the Royal Society A, 374, 20150202. https://doi.org/10.1098/rsta.2015.0202', 'Cunningham, J. P. and Ghahramani, Z. (2015). Linear dimensionality reduction. Journal of Machine Learning Research, 16, 2859–2900.']) ] }
export default content

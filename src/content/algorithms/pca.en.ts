import type { PlanetContent, Block } from '../types'
const r = String.raw
const p = (text: string): Block => ({ t: 'p', text })
const e = (label: string, tex: string): Block => ({ t: 'eq', label, tex })
const l = (...items: string[]): Block => ({ t: 'list', items })
const content: PlanetContent = { id: 'pca', language: 'en', title: 'Principal Component Analysis', subtitle: 'Directions of greatest variance', intro: 'Derive principal directions from the covariance matrix and measure what a projection loses.', chapters: [
 { id: 'idea', title: 'Centre and measure spread', kind: 'fundamentals', blocks: [
  p('Objectives: derive, project and reconstruct. Prerequisites: matrices, eigenvalues and variance.'),
  p('For observations $x_i$ with mean $\\bar x$, PCA works with centred data.'),
  e('Sample covariance', r`\Sigma=\frac1{n-1}\sum_{i=1}^{n}(x_i-\bar x)(x_i-\bar x)^{\top}`) ] },
 { id: 'math', title: 'Derivation, variance and reconstruction', kind: 'math', blocks: [
  p('The variance of the projection onto a unit vector v is $v^{\\top}\\Sigma v$. Maximise it subject to $v^{\\top}v=1$.'),
  e('Stationary condition of the Lagrangian', r`\nabla_v\left[v^{\top}\Sigma v-\lambda(v^{\top}v-1)\right]=0\ \Rightarrow\ \Sigma v=\lambda v`),
  p('The variance equals λ, so the first component takes the largest eigenvalue. Later components are orthogonal to earlier ones; a symmetric matrix has such a basis. The sign of each eigenvector is arbitrary.'),
  e('Explained variance and projection onto m components', r`\rho_m=\frac{\sum_{j\le m}\lambda_j}{\sum_{j\le d}\lambda_j},\qquad \hat x_i=\bar x+V_mV_m^{\top}(x_i-\bar x)`),
  e('Information lost', r`\frac1{n-1}\sum_i\lVert x_i-\hat x_i\rVert^2=\sum_{j>m}\lambda_j`) ] },
 { id: 'example', title: 'Worked example', kind: 'concepts', blocks: [
  { t: 'example', title: 'Four points', problem: 'Reduce (-2,-1), (-1,-2), (1,2), (2,1) to one dimension.', given: ['mean (0,0)', 'n = 4'], formula: r`\det(\Sigma-\lambda I)=0`, steps: ['Variances are 10/3 and covariance 8/3', 'Eigenvalues 10/3 ± 8/3 give 6 and 2/3', 'v1 = (1,1)/√2; explained variance 6/(20/3) = 0.9', 'Reconstructions are (-1.5,-1.5) twice and (1.5,1.5) twice', 'Each squared error is 0.5; 2/3 after dividing by n - 1'], answer: '90% retained; reconstruction error 2/3', interpretation: 'The error equals the discarded eigenvalue.' } ] },
 { id: 'use', title: 'Scaling, limits and uses', kind: 'applications', blocks: [
  l('Standardise when units or scales are not comparable; this analyses correlations. Keep raw scale when variance in common units matters. Fit on training data only.', 'PCA is linear, sensitive to outliers, and high variance need not predict the target.', 'Components mix variables, so interpret loadings cautiously.', 'Uses include compression, visualisation and noise reduction. Removing sensitive columns does not remove their correlates.') ] },
 { id: 'lab', title: 'Laboratory (synthetic data)', kind: 'lab', blocks: [ p('A seeded synthetic 3D cloud. Step through centring, principal axes, projection to a plane or line and reconstruction. Change size, correlation, noise and retained components, and read the covariance matrix, eigenpairs, variance ratios and error.'), { t: 'lab' } ] },
 { id: 'practice', title: 'Practice and references', kind: 'practice', blocks: [
  { t: 'quiz', items: [{ q: 'If both eigenvalues are equal, PC1 is', options: ['unique', 'not unique', 'zero'], correct: 1, why: 'Every direction has the same variance.' }] },
  { t: 'exercises', items: [{ level: 'basic', q: 'Eigenvalues 9 and 1: share of PC1?', answer: '0.9.' }] },
  { t: 'refs', items: ['Pearson, K. (1901). On lines and planes of closest fit to systems of points in space. Philosophical Magazine, 2(11), 559–572. https://doi.org/10.1080/14786440109462720', 'Jolliffe, I. T. and Cadima, J. (2016). Principal component analysis: a review and recent developments. Philosophical Transactions of the Royal Society A, 374, 20150202. https://doi.org/10.1098/rsta.2015.0202'] } ] } ] }
export default content

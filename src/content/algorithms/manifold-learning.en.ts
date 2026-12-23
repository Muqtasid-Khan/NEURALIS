import type { PlanetContent, Block } from '../types'
const r = String.raw
const p = (text: string): Block => ({ t: 'p', text })
const e = (label: string, tex: string): Block => ({ t: 'eq', label, tex })
const l = (...items: string[]): Block => ({ t: 'list', items })
const content: PlanetContent = { id: 'manifold-learning', language: 'en', title: 'Manifold Learning', subtitle: 'MDS, Isomap and Locally Linear Embedding', intro: 'A theory-first guide to unrolling curved data. This planet has no laboratory and the project does not implement these methods.', chapters: [
 { id: 'idea', title: 'The manifold hypothesis', kind: 'fundamentals', blocks: [
  p('Objectives: compare global and local embeddings. Prerequisites: PCA, eigendecomposition and graphs.'),
  p('The hypothesis is that data in many dimensions lie near a surface with fewer intrinsic dimensions. A Swiss roll is a 2D sheet in 3D space. PCA projects linearly, so it can lay separate layers on top of each other.') ] },
 { id: 'mds', title: 'Classical MDS', kind: 'math', blocks: [
  p('Let $D^{(2)}$ hold squared distances and $J=I-\\frac1n 11^{\\top}$. For centred coordinates X, $D^{(2)}_{ij}=B_{ii}+B_{jj}-2B_{ij}$ with $B=XX^{\\top}$. Multiplying by J on both sides removes the row and column terms.'),
  e('Double centring', r`B=-\tfrac12JD^{(2)}J,\qquad B=V\Lambda V^{\top},\qquad Y=V_m\Lambda_m^{1/2}`),
  p('Use the largest positive eigenvalues. Non-Euclidean distances can produce negative ones.'),
  { t: 'example', title: 'Three points on a line', problem: 'Recover positions from distances of points at 0, 1, 3.', given: ['distances 1, 3, 2'], formula: r`B=-\tfrac12JD^{(2)}J`, steps: ['Centred positions are -4/3, -1/3, 5/3', 'B is the outer product of that vector', 'Its only non-zero eigenvalue is 42/9'], answer: 'One coordinate, up to sign and translation', interpretation: 'Distances cannot fix orientation or position.' } ] },
 { id: 'isomap', title: 'Isomap', kind: 'concepts', blocks: [
  { t: 'code', lang: 'text', code: 'join each point to near neighbours (k nearest or within radius)\nweight edges by length\ncompute all shortest-path distances\napply classical MDS to them' },
  { t: 'example', title: 'Semicircle', problem: 'Five points at 45° steps on a unit semicircle, joined within radius 1.', given: ['adjacent chord 2 sin 22.5° = 0.765367'], formula: r`d_G(a,b)=\min_{\text{paths}}\sum\text{edge lengths}`, steps: ['Straight-line distance between the ends is 2', 'Shortest graph path uses four chords: 3.061467', 'The arc length is π = 3.141593'], answer: 'The graph path is far closer to the arc', interpretation: 'A radius large enough to skip across the curve creates shortcuts.' } ] },
 { id: 'lle', title: 'Locally Linear Embedding', kind: 'advanced', blocks: [
  p('First write each point as a weighted combination of its neighbours N(i).'),
  e('Weights', r`\min_W\sum_i\Big\lVert x_i-\sum_{j\in N(i)}W_{ij}x_j\Big\rVert^2,\qquad\sum_jW_{ij}=1`),
  p('Then keep W fixed and find low-dimensional points that it reconstructs best.'),
  e('Embedding', r`\min_Y\sum_i\Big\lVert y_i-\sum_jW_{ij}y_j\Big\rVert^2,\quad\sum_iy_i=0,\ \ \tfrac1nY^{\top}Y=I`),
  p('The solution uses the smallest eigenvectors of $(I-W)^{\\top}(I-W)$, skipping the constant one, when the graph is connected. With more neighbours than input dimensions, regularisation is usually needed.'),
  { t: 'example', title: 'One point, two neighbours', problem: 'Reconstruct 2 from 1 and 4.', given: ['weights sum to 1'], formula: r`w_1+4w_2=2`, steps: ['Substitute w1 = 1 - w2', '1 + 3 w2 = 2'], answer: 'w1 = 2/3, w2 = 1/3', interpretation: 'The weights survive translation and scaling.' } ] },
 { id: 'compare', title: 'Comparison and cautions', kind: 'applications', blocks: [
  { t: 'table', caption: 'What each method tries to preserve', head: ['Method', 'Preserves', 'Main risk'], rows: [['PCA', 'Variance, linearly', 'Folded structure'], ['Classical MDS', 'Inner products from distances', 'Straight-line shortcuts'], ['Isomap', 'Graph geodesics, global', 'Shortcut or missing edges'], ['LLE', 'Local reconstruction weights', 'Global distances distorted']] },
  l('Too few neighbours can disconnect the graph; too many can short-circuit it. Noise and uneven sampling hurt, so try several sizes.', 'Uses include exploring images, motion and other high-dimensional measurements. Axes, gaps and cluster sizes need not be meaningful.') ] },
 { id: 'practice', title: 'Practice and references', kind: 'practice', blocks: [
  { t: 'quiz', items: [{ q: 'Which method uses shortest graph paths?', options: ['PCA', 'Isomap', 'LLE'], correct: 1, why: 'It approximates geodesics, then applies MDS.' }] },
  { t: 'exercises', items: [{ level: 'intermediate', q: 'Why can a disconnected graph break Isomap?', answer: 'Some path distances are infinite, so one common embedding is undefined.' }] },
  { t: 'refs', items: ['Torgerson, W. S. (1952). Multidimensional scaling: I. Theory and method. Psychometrika, 17, 401–419. https://doi.org/10.1007/BF02288916', 'Tenenbaum, J. B., de Silva, V. and Langford, J. C. (2000). A global geometric framework for nonlinear dimensionality reduction. Science, 290, 2319–2323. https://doi.org/10.1126/science.290.5500.2319', 'Roweis, S. T. and Saul, L. K. (2000). Nonlinear dimensionality reduction by locally linear embedding. Science, 290, 2323–2326. https://doi.org/10.1126/science.290.5500.2323'] } ] } ] }
export default content

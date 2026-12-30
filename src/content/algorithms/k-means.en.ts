import type { PlanetContent, Block } from '../types'
const r = String.raw
const p = (text: string): Block => ({ t: 'p', text })
const e = (label: string, tex: string): Block => ({ t: 'eq', label, tex })
const l = (...items: string[]): Block => ({ t: 'list', items })
const content: PlanetContent = { id: 'k-means', language: 'en', title: 'k-Means Clustering', subtitle: 'Lloyd’s algorithm and within-cluster squared distance', intro: 'Group unlabelled points around k centres and prove why each step cannot make the fit worse.', chapters: [
 { id: 'idea', title: 'Objective and algorithm', kind: 'fundamentals', blocks: [
  p('Objectives: run Lloyd’s algorithm, explain its convergence and judge when it fails. Prerequisites: vectors, means and Euclidean distance.'),
  p('Clustering is unsupervised: there are no labels. We have points $x_i$, a chosen number of clusters k, assignments $z_i$ and centroids $\\mu_j$.'),
  e('Inertia (within-cluster sum of squares)', r`J(z,\mu)=\sum_{i=1}^{n}\lVert x_i-\mu_{z_i}\rVert^2`),
  { t: 'code', lang: 'text', code: 'pick k distinct observations as centroids; assign each point\nrepeat:\n  move each centroid to the mean of its points\n  (an empty cluster keeps its old centroid)\n  reassign each point to the nearest centroid\nuntil centroids stop moving', caption: 'One iteration costs O(nkd) for d features.' } ] },
 { id: 'proof', title: 'Why inertia does not increase', kind: 'math', blocks: [
  p('Assignment: with centroids fixed, the nearest centroid minimises each term separately. Update: for a cluster of m points with mean $\\bar x$,'),
  e('Mean minimises squared distance', r`\sum_{i}\lVert x_i-c\rVert^2=\sum_i\lVert x_i-\bar x\rVert^2+m\lVert\bar x-c\rVert^2`),
  p('so the mean is the best centre. Neither step increases J, and there are finitely many partitions, so exact Lloyd iterations with consistent tie-breaking stop. The result can be a local solution, not the global minimum.') ] },
 { id: 'example', title: 'Worked example', kind: 'concepts', blocks: [
  { t: 'example', title: 'Five numbers, k = 2', problem: 'Cluster 1, 2.001, 4, 10, 12 from initial centroids 1 and 2.', given: ['assign each point to its nearest initial centroid'], formula: r`\mu_j=\frac1{|C_j|}\sum_{i\in C_j}x_i`, steps: ['With centres 1 and 2, assign {1} and {2.001,4,10,12}: J = 168.000001 ≈ 168.', 'Move the centres to their cluster means 1 and 7.00025: J = 67.990001. Reassign to {1,2.001,4} and {10,12}: J = 43.998001 ≈ 44.', 'Move the centres to 2.333667 and 11: J = 6.666001 ≈ 6.67.', 'The next assignment is unchanged, so the algorithm has converged.'], answer: 'Clusters {1,2.001,4} and {10,12}', interpretation: 'The objective is non-increasing; 168, 44 and 6.67 are rounded checkpoints, with an intermediate centroid-update value of about 67.99.' },
  { t: 'code', lang: 'python', code: 'import numpy as np\\nX = np.array([1, 2.001, 4, 10, 12.0])[:, None]\\nmu = X[[0, 1]].copy()\\nwhile True:\\n    labels = ((X[:, None, :] - mu) ** 2).sum(-1).argmin(1)\\n    new = np.array([X[labels == j].mean(0) if (labels == j).any() else mu[j] for j in range(len(mu))])\\n    if np.allclose(new, mu):\\n        break\\n    mu = new\\nJ = ((X - mu[labels]) ** 2).sum()\\nprint(mu.ravel(), labels, J)', caption: 'NumPy version of the worked example above.' } ] },
 { id: 'limits', title: 'Choosing k, failures and alternatives', kind: 'advanced', blocks: [
  l('Different initial centroids can give different results; compare several seeds. k-means++ spreads initial centres but is not used here.', 'Scale features fitted on training data, since large units dominate distance. Outliers pull means.', 'Inertia generally falls as k grows, so it cannot pick k alone. The elbow can be vague.', 'Elongated, unequal-density or ring-shaped groups are poorly served.'),
  { t: 'table', caption: 'Clustering methods', head: ['Method', 'Needs', 'Character'], rows: [['k-means', 'k', 'Compact centroid-based groups'], ['Hierarchical', 'linkage rule', 'Nested tree that can be cut at any level'], ['DBSCAN', 'radius and minimum points', 'Density shapes and noise; struggles with very uneven density']] },
  p('Uses include colour quantisation, grouping customers for exploration and compressing data. Clusters are not proof of real categories.') ] },
 { id: 'lab', title: 'Laboratory (synthetic data)', kind: 'lab', blocks: [ p('Uses seeded Gaussian blobs. Change k, seed and spread, then Step, Run to end or Reset. There is no k-means++, silhouette score or automatic choice of k.'), { t: 'lab' } ] },
 { id: 'practice', title: 'Practice and references', kind: 'practice', blocks: [
  { t: 'quiz', items: [{ q: 'What does convergence guarantee?', options: ['The global minimum', 'Stable centroids, possibly a local solution', 'The correct k'], correct: 1, why: 'Lloyd only improves from its starting point.' }] },
  { t: 'exercises', items: [{ level: 'basic', q: 'Find the centroid of (0,0), (2,4).', answer: '(1,2).' }, { level: 'intermediate', q: 'Why is J = 0 at k = n uninformative?', answer: 'Every point can be its own centre.' }] },
  { t: 'refs', items: ['Lloyd, S. P. (1982). Least squares quantization in PCM. IEEE Transactions on Information Theory, 28(2), 129–137. https://doi.org/10.1109/TIT.1982.1056489', 'Ester, M., Kriegel, H.-P., Sander, J. and Xu, X. (1996). A density-based algorithm for discovering clusters in large spatial databases with noise. KDD-96, 226–231.'] } ] } ] }
export default content

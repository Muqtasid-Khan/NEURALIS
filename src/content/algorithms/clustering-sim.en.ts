import { p, eq, def, list, example, quiz, exercises, refs, chart, r, planet } from './helpers'

export default planet({ id: 'clustering-sim', title: 'Clustering Simulator', subtitle: 'Watch k-means assign points and move centroids', intro: 'Watch k-means assign points and move centroids.' }, [
 { id: 'theory', title: 'Theory and mathematics', kind: 'math', blocks: [
  p(r`Objectives: run Lloyd’s algorithm by hand and explain why it stops. Prerequisites: distance and means.`),
  def('Within-cluster sum of squares', r`$J=\sum_j\sum_{x_i\in C_j}\lVert x_i-\mu_j\rVert^2$.`),
  p(r`Alternate two steps. Assignment picks the nearest centroid, which cannot increase $J$. For a fixed cluster, the gradient $-2\sum(x_i-\mu)$ vanishes at the mean, so the update cannot increase $J$. With finitely many partitions and consistent tie-breaking, the algorithm stops.`),
  eq('Centroid update', r`\mu_j=\frac1{|C_j|}\sum_{x_i\in C_j}x_i`),
  p(r`Limitations: it may stop at a local minimum, depends on initialization and scaling, and suits compact, similarly spread clusters. Application: grouping customers by spending.`),
 ] },
 { id: 'practice', title: 'Worked example and practice', kind: 'practice', blocks: [
  example('One dimension', 'Cluster 1, 2, 3, 10, 11, 12 with k = 2 from centroids 1 and 2.', ['k = 2'], r`\mu_j=\text{mean of }C_j`, [r`Clusters $\{1\}$ and $\{2,3,10,11,12\}$; means $1,\;7.6$`, r`Clusters $\{1,2,3\}$ and $\{10,11,12\}$; means $2,\;11$`, r`No assignment changes, $J=2+2=4$`], 'Centroids 2 and 11', 'A poor start was repaired here, which is not guaranteed in general.'),
  chart({ title: 'Cost of a centroid', xLabel: 'centroid', yLabel: 'sum of squares for 1, 2, 3', caption: 'The minimum is at the mean, 2.', params: [{ id: 'm', label: 'your centroid', min: 0, max: 4, step: 0.5, init: 1 }], build: v => [{ name: 'J', pts: Array.from({ length: 9 }, (_, i): [number, number] => [i / 2, 3 * (i / 2 - 2) ** 2 + 2]) }, { name: 'choice', kind: 'scatter', pts: [[v.m, 3 * (v.m - 2) ** 2 + 2]] }] }),
  quiz([{ q: 'What does Lloyd iteration guarantee?', options: ['J never increases', 'The global minimum', 'Equal cluster sizes', 'The correct k'], correct: 0, why: 'Both steps cannot raise J.' }, { q: 'Why scale features first?', options: ['Distances depend on units', 'Means need integers', 'It fixes k', 'It removes all outliers'], correct: 0, why: 'Large-unit features dominate distance.' }]),
  exercises([{ level: 'intermediate', q: 'Run k-means on 0, 4, 10 from centroids 0 and 10.', answer: 'Clusters {0,4} and {10}, centroids 2 and 10, J = 8.' }]),
  refs(['James, G., Witten, D., Hastie, T., Tibshirani, R. and Taylor, J. (2023). An Introduction to Statistical Learning: with Applications in Python. Springer. https://www.statlearning.com/']),
 ] },
])

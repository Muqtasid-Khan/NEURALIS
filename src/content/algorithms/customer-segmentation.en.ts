import type { PlanetContent, Block } from '../types'
const r = String.raw
const p = (text: string): Block => ({ t: 'p', text })
const e = (label: string, tex: string): Block => ({ t: 'eq', label, tex })
const lab = (text: string): PlanetContent['chapters'][number] => ({ id: 'lab', title: 'Laboratory (synthetic demonstration)', kind: 'lab', blocks: [p(text), { t: 'lab' }] })
const practice = (q: string, options: string[], correct: number, why: string, ex: string, answer: string, refs: string[]): PlanetContent['chapters'][number] => ({ id: 'practice', title: 'Practice and references', kind: 'practice', blocks: [{ t: 'quiz', items: [{ q, options, correct, why }] }, { t: 'exercises', items: [{ level: 'basic', q: ex, answer }] }, { t: 'refs', items: refs }] })
const content: PlanetContent = { id: 'customer-segmentation', language: 'en', title: 'Customer Segmentation Studio', subtitle: 'Clustering standardised behaviour', intro: 'Group synthetic customers by monthly spend and visits and describe the groups cautiously.', chapters: [
 { id: 'idea', title: 'From features to segments', kind: 'fundamentals', blocks: [
  p('Objectives: standardise features, cluster them and interpret centroids. Prerequisites: mean, standard deviation and k-Means.'),
  p('There are no true labels. Segments depend on the features, their scaling and k.') ] },
 { id: 'math', title: 'Scaling and objective', kind: 'math', blocks: [
  e('Standardisation and inertia', r`z_j=\frac{x_j-\mu_j}{\sigma_j},\qquad J=\sum_i\lVert z_i-c_{a_i}\rVert^2`),
  p('For fixed assignments, setting the derivative of J with respect to a centroid to zero, $-2\\sum(z_i-c)=0$, gives the cluster mean. For fixed centroids each point takes the nearest one. A centroid returns to original units through $x_j=\\mu_j+\\sigma_jc_j$.') ] },
 { id: 'examples', title: 'Worked example and visual', kind: 'concepts', blocks: [
  { t: 'example', title: 'Assign a customer', problem: 'Spend 70 (mean 50, sd 10), visits 4 (mean 6, sd 2). Centroids (1,1) and (1,-1).', given: ['coordinates are standardised'], formula: r`d^2=(z_1-c_1)^2+(z_2-c_2)^2`, steps: ['z = (2, -1)', 'Squared distances are 5 and 1'], answer: 'Segment 2', interpretation: 'Higher spend with fewer visits than average.' },
  { t: 'chart', chart: { title: 'The assignment', xLabel: 'spend z', yLabel: 'visits z', caption: 'The customer is nearer the second centroid.', series: [{ name: 'centroids', kind: 'scatter', pts: [[1, 1], [1, -1]] }, { name: 'customer', kind: 'scatter', pts: [[2, -1]] }] } },
  p('Check stability across seeds and whether a segment leads to a useful action. Avoid sensitive attributes and their proxies.') ] },
 lab('Adjust k, spread, seed and a new customer. Centroids are shown in original units.'),
 practice('Why standardise here?', ['So spend and visits have comparable scale', 'To create labels', 'To choose k'], 0, 'Otherwise the larger unit dominates distance.', 'Convert z = 1.5 with mean 50 and sd 10.', '65.', ['Lloyd, S. P. (1982). Least squares quantization in PCM. IEEE Transactions on Information Theory, 28(2), 129–137. https://doi.org/10.1109/TIT.1982.1056489']) ] }
export default content

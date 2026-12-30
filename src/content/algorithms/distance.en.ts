import { p, h3, eq, def, note, list, table, example, code, quiz, exercises, refs, lab, chart, details, r, planet } from './helpers'
import type { PlanetContent, Series } from '../types'

const rng = (seed: number) => { let s = seed >>> 0; return () => { s = (Math.imul(1664525, s) + 1013904223) >>> 0; return s / 4294967296 } }
const norm = (v: number[]) => Math.hypot(...v)
/** Concentration of distances: relative spread (max − min)/min over n random neighbours as dimension d grows (seeded, synthetic). */
function spread(d: number, n = 40, seed = 7): number {
  const g = rng(seed); const gauss = () => Math.sqrt(-2 * Math.log(Math.max(g(), 1e-12))) * Math.cos(2 * Math.PI * g())
  const ds: number[] = []
  for (let k = 0; k < n; k++) { let s = 0; for (let j = 0; j < d; j++) { const x = gauss(); s += x * x } ds.push(Math.sqrt(s)) }
  const lo = Math.min(...ds), hi = Math.max(...ds); return (hi - lo) / lo
}


const chapters = [
  { id: 'foundations', title: 'The Geometry of Similarity', kind: 'fundamentals' as const, blocks: [
    p(r`A similarity between two examples is a number that says how close they are. Almost every learning algorithm begins with such a number: k-nearest neighbours votes among the closest training points, k-means assigns each point to the nearest centre, support vector machines compare inner products, and retrieval and recommendation systems rank items by similarity. The choice of measure is therefore a modelling decision, not a detail.`),
    def('Metric', r`A distance $d$ on a set $U$ is a metric when for all $u,v,w\in U$: (i) $d(u,v)\ge0$ and $d(u,v)=0$ only if $u=v$ (identity); (ii) $d(u,v)=d(v,u)$ (symmetry); (iii) $d(u,w)\le d(u,v)+d(v,w)$ (triangle inequality).`),
    def('Norm and induced distance', r`A norm $\lVert\cdot\rVert$ is a real-valued function on a vector space with $\lVert x\rVert\ge0$, $\lVert x\rVert=0$ only for $x=0$, $\lVert\lambda x\rVert=|\lambda|\lVert x\rVert$ and $\lVert x+y\rVert\le\lVert x\rVert+\lVert y\rVert$. Every norm induces the distance $d(u,v)=\lVert u-v\rVert$; every translation-invariant metric on a vector space comes from a norm.`),
    p(r`Similarity measures called "cosine similarity" and "Pearson correlation" are not metrics — the self-similarity of the zero vector is undefined and the triangle inequality fails. They are still useful: cosine similarity measures the angle between directions and ignores length, which is what you want when magnitude reflects text length or sampling noise rather than meaning. Distance $1-\cos$ is not a metric for arbitrary vectors because it violates the triangle inequality, but it becomes one after normalising all vectors to unit length (then it is the chord distance).`),
    note('info', 'Scope of this planet', r`We treat $\mathbb R^d$ with numeric coordinates, binary and categorical vectors, and probability distributions. Every distance shown in the lab is implemented in the same file as the programme's nearest-neighbour code (Minkowski family, Chebyshev, cosine, correlation) and is verified by unit tests.`),
  ] },
  { id: 'families', title: 'The Minkowski Family and Its Shape', kind: 'concepts' as const, blocks: [
    h3('L1, L2 and L∞ distances'),
    p(r`The Minkowski distance of order $p\ge1$ between $u,v\in\mathbb R^d$ is $d_p(u,v)=\big(\sum_{j=1}^d|u_j-v_j|^p\big)^{1/p}$. The three special cases dominate applications: $p=2$ is the Euclidean distance (ordinary straight-line length), $p=1$ is the Manhattan or city-block distance (sum of absolute coordinate differences), and the limit $p\to\infty$ is the Chebyshev distance $\max_j|u_j-v_j|$.`),
    eq('Minkowski family', r`d_1(u,v)=\sum_j|u_j-v_j|,\qquad d_2(u,v)=\Big(\sum_j(u_j-v_j)^2\Big)^{1/2},\qquad d_\infty(u,v)=\max_j|u_j-v_j|`),
    p(r`For any $p\ge1$ the function $d_p$ is a norm. For $0<p<1$ the triangle inequality fails — the "unit ball" is not convex — but the corresponding $p$-power distance $d_p^p=\sum|u_j-v_j|^p$ is still used in statistics as a divergence and in sparse coding. The inequalities $d_\infty\le d_2\le d_1\le\sqrt d\,d_\infty$ mean that changing the norm can alter the ranking of two candidates when the coordinates have very different magnitudes.`),
    h3('Unit balls and why the choice of p matters'),
    table('Unit ball shapes and typical uses', ['Norm', 'Unit ball', 'Uses'], [
      ['L1 (Manhattan)', 'Diamond {|x|+|y| ≤ 1}', 'Robust to outliers, sparse models, grid movement'],
      ['L2 (Euclidean)', 'Circle / hypersphere', 'Geometric distance, ridge, least squares'],
      ['L∞ (Chebyshev)', 'Square {max|x|,|y| ≤ 1}', 'Game boards, worst-case differences, tolerance bands'],
      ['Lp, 1 < p < 2', 'Rounded diamond', 'Interpolation between L1 and L2'],
      ['p < 1', 'Non-convex star', 'Feature selection and sparsity (not a metric)'],
    ]),
    example('Comparing three norms',
      'Compute the L1, L2 and L∞ distances between u = (2, 1) and v = (−0.5, 0.8) and verify the inequalities d∞ ≤ d2 ≤ d1.',
      ['difference vector d = u − v = (2.5, 0.2)'],
      r`d_1=\sum|d_j|=2.5+0.2=2.7,\quad d_2=\sqrt{2.5^2+0.2^2}=\sqrt{6.29}\approx2.508,\quad d_\infty=\max(2.5,0.2)=2.5`,
      ['Absolute differences: 2.5 and 0.2.', 'Sum: 2.7.', r`Square sum $6.25+0.04=6.29$; square root $\approx2.50799$.`, 'Maximum: 2.5.', r`Ordering $2.5\le2.508\le2.7$ matches $d_\infty\le d_2\le d_1$.`],
      r`$d_1=2.7$, $d_2\approx2.508$, $d_\infty=2.5$: the three norms rank close pairs differently only when the coordinates have comparable size.`,
      r`When one coordinate dominates (0.2 versus 2.5) the three norms nearly agree; L1 is larger by the contribution of the small coordinate and L∞ ignores it entirely.`),
    p(r`**Why the triangle inequality matters.** It guarantees that a nearest-neighbour classifier that perceives distance through a graph or a tree still respects the shortest path, that the greedy choice in a metric k-centre problem cannot be beaten by a factor, and that exact nearest-neighbour search with triangle-inequality pruning (metric trees, cover trees, VP-trees) is correct.`),
    chart({ title: 'Distance concentration: nearest and farthest neighbours look alike in high dimensions', xLabel: 'dimension d', yLabel: '(max − min) / min of ‖x − z_j‖₂', caption: 'Relative spread of the Euclidean distances from a query to 40 seeded standard-normal neighbours in d dimensions. The spread falls toward 0 like 1/√d: in high dimensions every neighbour is almost equally far away.', series: [{ name: 'relative spread (one seeded sample)', pts: Array.from({ length: 30 }, (_, i) => [5 + 5 * i, spread(5 + 5 * i)] as [number, number]), kind: 'line' }] }),
    ] },
  { id: 'similarity', title: 'Cosine Similarity, Correlation and Set Similarity', kind: 'math' as const, blocks: [
    eq('Cosine similarity and distance', r`\cos(u,v)=\frac{u^{\top}v}{\lVert u\rVert_2\lVert v\rVert_2},\qquad d_{\cos}(u,v)=1-\cos(u,v)`),
    p(r`Cosine similarity is the cosine of the angle between the two vectors and lies in $[-1,1]$. It ignores magnitude: $(1,2)$ and $(10,20)$ have cosine similarity 1. It is undefined when either vector is zero, and because the angle only depends on the direction, it is the default for bag-of-words vectors, embeddings, and any feature where the overall scale is arbitrary. For $n$-dimensional vectors the cosine similarity relates to the Euclidean distance on unit-normalised vectors through the chord identity $\lVert u/\lVert u\rVert-v/\lVert v\rVert\rVert_2^2=2(1-\cos(u,v))$.`),
    eq('Pearson correlation as centred cosine', r`r(u,v)=\frac{\sum_j(u_j-\bar u)(v_j-\bar v)}{\sqrt{\sum_j(u_j-\bar u)^2\sum_j(v_j-\bar v)^2}}=\cos(u-\bar u\mathbf 1,\;v-\bar v\mathbf 1)`),
    p(r`Subtracting the mean of each vector before taking the cosine removes the "level" of the signal and measures only whether the two profiles rise and fall together. Pearson's $r$ is therefore a centred cosine similarity; the correlation distance $1-r$ is a metric on centred vectors (it equals half the squared Euclidean distance between the unit-normalised centred vectors). It is undefined when either vector is constant.`),
    h3('Binary and set similarity'),
    p(r`For binary vectors the shared count can be weighted by presence rather than magnitude. Let $a$ be the number of positions where $u_j=v_j=1$, $b$ where $u_j=1,v_j=0$, and $c$ where $u_j=0,v_j=1$. The Jaccard coefficient of the two sets is $a/(a+b+c)$; the Sorensen–Dice coefficient is $2a/(2a+b+c)$; the simple overlap (count of positions where both are non-zero) is the inner product $a$. Jaccard distance $1-J$ is a metric on sets. The Tanimoto coefficient used in chemoinformatics is identical to the Jaccard coefficient on binary fingerprints.`),
    table('Similarity measures at a glance', ['Measure', 'Range', 'Invariant to', 'Not invariant to'], [
      ['Euclidean distance', '$[0,\\infty)$', 'Translation', 'Scaling of features'],
      ['Cosine similarity', '$[-1,1]$', 'Positive scaling, rotation', 'Magnitude'],
      ['Pearson correlation', '$[-1,1]$', 'Positive or negative offset and scale', 'Nonlinear rescaling'],
      ['Jaccard similarity', '$[0,1]$', 'Duplication of set elements', 'Set cardinality'],
      ['Hamming distance', '$0..d$', 'Permutation of coordinates', 'Anything else'],
      ['Tanimoto / Jaccard on bits', '$[0,1]$', 'Duplicate bits', 'Magnitude of binary weights'],
    ]),
    example('Cosine similarity ignores length',
      'Compute the cosine similarity and Euclidean distance between a = (1, 2) and b = (10, 20), and between a and c = (2, 1).',
      ['a = (1, 2), b = (10, 20), c = (2, 1)'],
      r`\cos(a,b)=\frac{10+40}{\sqrt5\cdot\sqrt{500}}=\frac{50}{50}=1,\qquad \cos(a,c)=\frac{2+2}{5}=0.8`,
      [r`$a^{\top}b=1\cdot10+2\cdot20=50$; $\lVert a\rVert=\sqrt5$, $\lVert b\rVert=\sqrt{500}=10\sqrt5$, so $\cos(a,b)=50/50=1$.`, r`Euclidean $\lVert a-b\rVert=\sqrt{9^2+18^2}=\sqrt{405}\approx20.12$ — very far apart despite cosine similarity 1.`, r`$a^{\top}c=4$; $\lVert c\rVert=\sqrt5$; $\cos(a,c)=4/5=0.8$.`, r`Euclidean $\lVert a-c\rVert=\sqrt{1+1}=\sqrt2\approx1.414$.`],
      r`Cosines: $\cos(a,b)=1$, $\cos(a,c)=0.8$; Euclidean distances: $20.12$ and $1.41$.`,
      r`Cosine says $a$ and $b$ point in exactly the same direction; Euclidean says they are far apart. The correct choice depends on whether magnitude carries meaning.`),
    p(r`**Normalisation in practice.** Text embeddings are usually L2-normalised before an inner-product search so that the inner product equals the cosine similarity and the retrieval index (for example HNSW or an inverted file on dot products) returns the right ranking. Whether to centre features before computing cosine similarity is a modelling question: centring removes the common level, which may or may not be noise.`),
  ] },
  { id: 'whitening', title: 'Feature Scaling, Mahalanobis Distance and Curse of Dimensionality', kind: 'advanced' as const, blocks: [
    p(r`**Scale dependence.** $\lVert x\rVert_2$ treats one unit of each coordinate as equal. A feature measured in millimetres (range 0–1000) overwhelms a feature in metres (range 0–1) even when both carry similar information. Standardising each feature to zero mean and unit variance makes distances comparable across features; this is the most common preprocessing step before k-NN or k-means.`),
    eq('Standardised features and Mahalanobis distance', r`z_{ij}=\frac{x_{ij}-\bar x_j}{s_j},\qquad d_M(x,y)=\sqrt{(x-y)^{\top}S^{-1}(x-y)}`),
    p(r`The Mahalanobis distance uses the sample covariance $S$ of the data to weight directions: a difference along a direction of small variance counts more than the same difference along a direction of large variance. It is equivalent to Euclidean distance after whitening, $S^{-1/2}(x-y)$, and reduces to Euclidean distance when $S=I$. It is a metric when $S$ is positive definite; if two features are perfectly collinear $S$ is singular and must be regularised or a pseudoinverse used.`),
    eq('Curse of dimensionality for L2 distances', r`\frac{\max_j\lVert x-z_j\rVert-\min_j\lVert x-z_j\rVert}{\min_j\lVert x-z_j\rVert}\to0\quad\text{as }d\to\infty\text{ (concentration of distances)}`),
    p(r`In high dimensions Euclidean distances between points concentrate: for $d$ independent coordinates the squared distance has mean proportional to $d$ and standard deviation proportional to $\sqrt d$, so the relative spread shrinks like $1/\sqrt d$. The nearest and farthest neighbours become nearly equally distant, so distance-based methods lose discriminative power; the phenomenon is called the curse of dimensionality. Contrasts are sharper when data lie on a low-dimensional manifold, which is why dimension reduction and metric learning can restore the usefulness of a distance.`),
    example('Mahalanobis versus Euclidean',
      'For a bivariate Gaussian with covariance S = [[4, 1], [1, 0.25]] (perfect correlation, singular), explain why the Mahalanobis distance is undefined, then compute it for S = [[4, 0.5], [0.5, 0.25]] at the difference vector (2, 0).',
      ['S = [[4, 0.5], [0.5, 0.25]], delta = (2, 0)'],
      r`d_M^2=\delta^{\top}S^{-1}\delta,\qquad 4\cdot0.25-0.5^2=0.75`,
      [r`$\det S=1-0.25=0.75$; $S^{-1}=\frac{1}{0.75}\begin{pmatrix}0.25&-0.5\\-0.5&4\end{pmatrix}$.`, r`$S^{-1}\delta=\frac{1}{0.75}(0.5,-1)=(0.6667,\,-1.3333)$.`, r`$d_M^2=2\cdot0.6667=1.3333$, $d_M\approx1.1547$.`, 'Euclidean norm of delta is 2, so the covariance reduces the distance in the direction of the large-variance axis.'],
      r`$d_M\approx1.155$ versus Euclidean $2$. For the singular covariance the inverse does not exist, so the Mahalanobis distance is undefined (use a pseudoinverse or ridge).`,
      r`Whitening by $S^{-1/2}$ makes the level sets of the distance ellipses: directions in which the data vary a lot cost less per unit difference.`),
  ] },
  { id: 'applications', title: 'Applications, Pitfalls and Limitations', kind: 'applications' as const, blocks: [
    chart({ title: 'Worked example: as the Minkowski order p grows, d_p(u, v) decreases toward d∞', xLabel: 'order p', yLabel: 'distance d_p(u, v)', caption: 'For u = (2, 1) and v = (−0.5, 0.8) the difference vector is (2.5, 0.2). d_p falls from 4.11 at p = 0.5 through 2.7 at p = 1 toward the Chebyshev value 2.5 as p → ∞; the L∞ limit is shown as a horizontal dashed line.', series: [{ name: 'd_p(u, v)', pts: Array.from({ length: 60 }, (_, i) => { const p = 0.5 + i * 0.15; return [p, Math.pow(Math.pow(2.5, p) + Math.pow(0.2, p), 1 / p)] as [number, number] }), kind: 'line' }, { name: 'd∞ = 2.5', pts: [[0.5, 2.5], [9.5, 2.5]], kind: 'line', dashed: true }, { name: 'd₂ = 2.508', pts: [[0.5, Math.sqrt(6.29)], [9.5, Math.sqrt(6.29)]], kind: 'line', dashed: true }] }),
    p(r`**Nearest-neighbour models.** k-NN classification, k-means clustering, k-means++, DBSCAN and local outlier factor are all defined entirely by a distance. Curse-of-dimensionality reasoning explains why they degrade on raw high-dimensional inputs and why learned or normalised metrics help.`),
    p(r`**Retrieval and recommender systems.** Approximate nearest-neighbour indices (inverted files, HNSW, product quantisation) are built for cosine or inner-product similarity. They trade recall for speed; the metric used at index build time must match the one used at query time.`),
    p(r`**Kernels.** The Gaussian RBF kernel $k(x,y)=\exp(-\gamma\lVert x-y\rVert^2)$ is a similarity derived from squared Euclidean distance; the exponent must be tuned to the scale of the data, $\gamma\sim1/d$.`),
    p(r`**Statistical distances.** Between probability distributions, KL divergence and total variation are not symmetric metrics; the Wasserstein distance is a metric and is used in optimal transport and generative modelling. Hellinger distance is a symmetric metric on distributions.`),
    list([
      'Pitfall: mixing features in different units without standardising. The result depends on the choice of unit and is not reproducible.',
      'Pitfall: using cosine similarity on data whose centroid is meaningful (for example counts of a rare event) discards the level information.',
      'Pitfall: computing distances in a space with hundreds of irrelevant coordinates. Irrelevant dimensions dilute the differences that matter.',
      'Limitation: a distance is a model assumption. A learned metric (for example Mahalanobis with a learned scale) can encode which directions matter, but needs labelled or pairwise data.',
      'Numerical note: computing $\lVert u-v\rVert^2$ as $\lVert u\rVert^2+\lVert v\rVert^2-2u^{\top}v$ loses precision for close points; subtract the vectors first.',
    ]),
    note('warn', 'Zero vectors and constant features', r`Cosine similarity is undefined for the zero vector and Pearson correlation for a constant vector. Production code must either exclude such inputs or return a documented default; our implementation throws an error so the failure is never silent.`),
  ] },
  { id: 'lab', title: 'Interactive Lab: Geometry of Norms', kind: 'lab' as const, blocks: [
    p(r`The laboratory lets you drag two points A and B and switches between Euclidean, Manhattan, Chebyshev and Minkowski distances. It draws the unit ball of the chosen norm, the set of points equidistant from A and B and compares what happens to the ranking of candidate neighbours as p changes. It also shows the effect of feature standardisation on nearest neighbours in a synthetic data set.`),
    list([
      'Start with Euclidean; move A and B until the segment crosses the unit circle; note how the distance changes.',
      'Switch to Manhattan and observe that the unit ball becomes a diamond and the equidistant set degrades into a polygon.',
      'Choose Minkowski with p = 0.5: the triangle inequality should be violated; find two points for which the direct distance exceeds the detour through the origin.',
      'Compute cos(A, B) and 1 − cos(A, B) with A = (1, 0) and B = (0, 1) and B = (2, 0); note the difference between angle and length.',
      'Use the p-sweep plot to find a p at which the two candidate neighbours swap rank.',
    ], true),
    lab(),
    note('info', 'What the lab computes', r`Every quantity is recomputed from the coordinates: the unit ball is the curve $\{x/\lVert x\rVert : \lVert x\rVert=1\}$, the equidistant set is the level curve $d(P,A)-d(P,B)=0$, and the p-sweep evaluates $d_p$ for $p\in[0.5,5]$. The standardisation table uses a fixed synthetic sample and shows the nearest-neighbour index before and after z-score standardisation.`),
  ] },
  { id: 'practice', title: 'Knowledge Check, Exercises and Academic Library', kind: 'practice' as const, blocks: [
    quiz([
      { q: 'Which inequality holds for $u=(3,4)$ and $v=(0,0)$?', options: ['$d_1<d_2<d_\\infty$', '$d_1\\ge d_2\\ge d_\\infty$', '$d_1=d_\\infty$', '$d_2>d_1$'], correct: 1, why: 'General bound: d∞ ≤ d2 ≤ d1.' },
      { q: 'The cosine similarity of (1, 2) and (2, 4) is', options: ['0', '0.5', '1', 'undefined'], correct: 2, why: 'The vectors are positive scalar multiples, so the angle is 0 and the cosine is 1.' },
      { q: 'The length of the difference between (1,2) and (2,1) in Manhattan distance is', options: ['√2', '2', '0', '4'], correct: 1, why: '|1−2|+|2−1| = 1+1 = 2.' },
      { q: 'Pearson correlation equals cosine similarity', options: ['on the raw vectors', 'on the mean-centred vectors', 'only for non-negative data', 'never'], correct: 1, why: 'r is the cosine of the centred vectors.' },
      { q: 'Which distance is NOT a metric for general vectors?', options: ['Euclidean', 'Manhattan', '1 − cos(u, v)', 'Chebyshev'], correct: 2, why: '1 − cos fails the triangle inequality for non-unit vectors.' },
      { q: 'The Jaccard coefficient of sets {1,2,3} and {2,3,4} is', options: ['1/2', '2/5', '2/3', '1/3'], correct: 0, why: 'Intersection size 2, union size 4, so 2/4 = 1/2.' },
      { q: 'Standardising features before k-NN primarily addresses', options: ['overfitting', 'scale dependence of Euclidean distance', 'class imbalance', 'nonlinearity'], correct: 1, why: 'Without standardisation a feature with a large range dominates the sum of squares.' },
      { q: 'In high dimensions the ratio (max distance − min distance)/min distance for random points tends to', options: ['1', '0', 'infinity', '0.5'], correct: 1, why: 'Concentration of distances: relative spread shrinks like 1/√d.' },
    ]),
    exercises([
      { level: 'basic', q: 'Compute L1, L2 and L∞ distances between (1, 0, 2) and (0, 3, 1).', answer: r`Differences (1, −3, 1): $d_1=5$, $d_2=\sqrt{11}\approx3.317$, $d_\infty=3$.` },
      { level: 'basic', q: 'For u = (1, 1, 1) and v = (1, 0, −1), compute the cosine similarity.', answer: r`$u^{\top}v=0$, so the cosine is 0 (orthogonal).` },
      { level: 'intermediate', q: 'Show that the cosine similarity of u and v equals the cosine similarity of au and bv for any a, b > 0.', answer: 'Both numerator and denominator are multiplied by ab > 0, so the ratio is unchanged.' },
      { level: 'intermediate', q: 'The vectors (1, 0), (1, 1), (0, 1) are compared with the query (0.9, 0.1). Rank the three by Euclidean distance and by cosine similarity.', answer: 'Euclidean: (1,0) 0.14, (1,1) 0.91, (0,1) 1.27. Cosine: (1,0) 0.994, (1,1) 0.781, (0,1) 0.110. Same ranking, with different gaps.' },
      { level: 'intermediate', q: 'What is the Mahalanobis distance of (2, 0) when S = I?', answer: r`$d_M^2=4$, $d_M=2$, equal to the Euclidean distance.` },
      { level: 'challenge', q: 'Prove that d_p for p ≥ 1 satisfies the triangle inequality (state the Minkowski inequality).', hint: 'Minkowski inequality for sums.', answer: r`Minkowski's inequality states $(\sum|a_j+b_j|^p)^{1/p}\le(\sum|a_j|^p)^{1/p}+(\sum|b_j|^p)^{1/p}$. Taking $a_j=u_j-w_j$, $b_j=w_j-v_j$ gives the triangle inequality.` },
      { level: 'challenge', q: 'Find an explicit counterexample showing that 1 − cos is not a triangle inequality. Hint: take u = (1, 0), v = (1, ε), w = (0, 1) with small ε.', answer: r`With $\varepsilon=0.1$: $\cos(u,v)\approx0.995$, $\cos(v,w)\approx0.0995$, $\cos(u,w)=0$; then $d(u,w)=1$ while $d(u,v)+d(v,w)\approx0.005+0.9005=0.9055<1$.` },
    ]),
    refs([
      'Deza, M. M. and Deza, E. (2016). Encyclopedia of Distances (4th ed.). Springer. A comprehensive catalogue of distance measures with axioms. ISBN 978-3-662-52843-3.',
      'Aggarwal, C. C., Hinneburg, A. and Keim, D. A. (2001). On the surprising behavior of distance metrics in high dimensional space. ICDT 2001, LNCS 1973, 420-434. https://doi.org/10.1007/3-540-44503-X_27',
      'Leskovec, J., Rajaraman, A. and Ullman, J. D. (2020). Mining of Massive Datasets (3rd ed.). Cambridge University Press. Chapter 3 on similarity search and locality-sensitive hashing (Jaccard, cosine). http://www.mmds.org/',
      'Hastie, T., Tibshirani, R. and Friedman, J. (2009). The Elements of Statistical Learning (2nd ed.). Springer. Section 2.5 on nearest-neighbour methods and the curse of dimensionality. ISBN 978-0-387-84857-0.',
      'Beyer, K., Goldstein, J., Ramakrishnan, R. and Shaft, U. (1999). When is "nearest neighbor" meaningful? ICDT 1999, 217-235. https://doi.org/10.1007/3-540-49257-7_15',
      'scikit-learn user guide: Pairwise metrics, affinities and kernels. https://scikit-learn.org/stable/modules/metrics.html',
    ]),
  ] },
]

const content: PlanetContent = planet({
  id: 'distance', title: 'Distance and Similarity', subtitle: 'Norms, angles, correlations and the geometry that defines neighborhoods',
  intro: r`Every neighbourhood model is only as good as its notion of closeness. This planet covers the Minkowski family of norms, cosine and correlation similarity, set overlaps, Mahalanobis distance, why feature scaling changes results, and what goes wrong with distances in high dimensions — with a geometry lab where you can drag two points and watch the unit ball change shape.`,
}, chapters)
export default content

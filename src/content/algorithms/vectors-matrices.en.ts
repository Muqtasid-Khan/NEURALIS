import { p, h3, eq, def, note, list, table, example, code, quiz, exercises, refs, chart, r, planet } from './helpers'

const ball = (f: (c: number, s: number) => number) => Array.from({ length: 73 }, (_, i): [number, number] => { const a = i * Math.PI / 36, c = Math.cos(a), s = Math.sin(a), n = f(c, s); return [c / n, s / n] })

export default planet({
  id: 'vectors-matrices',
  title: 'Vectors and Matrices',
  subtitle: 'Operations, norms, angles and the geometry of feature data',
  intro: 'Vectors and matrices are the arithmetic behind feature data. This guide develops operations, norms, inner products, matrix transformations and their geometric meaning, with worked calculations and a visual comparison of norm balls.',
}, [
  { id: 'idea', title: 'Vectors, matrices and operations', kind: 'fundamentals', blocks: [
    p(r`A vector $x\in\mathbb{R}^d$ is an ordered list of $d$ real numbers. Geometrically it is a point or an arrow from the origin. A matrix $A\in\mathbb{R}^{m\times n}$ is a rectangular array with $m$ rows and $n$ columns; it acts on a vector $x\in\mathbb{R}^n$ to produce $Ax\in\mathbb{R}^m$.`),
    p('Vectors add and scale component by component. An $m\\times n$ matrix times an $n\\times k$ matrix is $m\\times k$. The inner product of two vectors is a scalar; the outer product of two vectors is a matrix.'),
    eq('Matrix product', r`(AB)_{ij}=\sum_{k=1}^{n}A_{ik}B_{kj}`),
    p(r`Multiplication is associative, $(AB)C=A(BC)$, and distributes over addition, but it is generally **not commutative**: $AB\ne BA$. The transpose reverses the order, $(AB)^{\top}=B^{\top}A^{\top}$, and the identity matrix $I$ satisfies $AI=IA=A$.`),
    table('Matrix operations and their meaning', ['Operation', 'Definition', 'Geometric reading'], [
      ['Transpose $A^{\\top}$', 'Swap rows and columns', 'Reflects the map across the main diagonal'],
      ['Inverse $A^{-1}$', '$A^{-1}A=AA^{-1}=I$', 'Undoes the linear map when it is invertible'],
      ['Determinant $\\det A$', 'Signed volume scale factor', 'Zero exactly when the map collapses a dimension'],
      ['Trace $\\operatorname{tr} A$', 'Sum of diagonal entries', 'Sum of eigenvalues; invariant under cyclic products'],
      ['Rank', 'Dimension of the column space', 'Number of independent output directions'],
    ]),
    note('info', 'Index convention', r`$a_{ij}$ always means row $i$, column $j$. In $Ax$, the $i$-th output is the dot product of row $i$ of $A$ with $x$. In $AB$, column $j$ of $B$ is transformed by $A$.`),
  ] },

  { id: 'operations', title: 'Matrix multiplication, inverses and determinants', kind: 'math', blocks: [
    p(r`The product $AB$ represents composition: first apply $B$, then $A$. This is why the inner dimensions must match and why order matters. A square matrix $A$ is invertible exactly when $\det(A)\ne0$, equivalently when its columns are linearly independent. For a $2\times2$ matrix, the inverse and determinant have closed forms.`),
    eq('Inverse and determinant of a 2 by 2 matrix', r`A=\begin{pmatrix}a&b\\c&d\end{pmatrix},\quad \det A=ad-bc,\quad A^{-1}=\frac1{ad-bc}\begin{pmatrix}d&-b\\-c&a\end{pmatrix}\quad(\det A\ne0)`),
    example('Order matters', 'Let $A=\\begin{pmatrix}1&2\\\\3&4\\end{pmatrix}$ and let $B$ swap coordinates. Compare $AB$ and $BA$, and compute $A^{-1}$.', ['$B=\\begin{pmatrix}0&1\\\\1&0\\end{pmatrix}$', '$\\det A=1\\cdot4-2\\cdot3=-2$'], r`AB\ne BA`, [
      r`$AB=\begin{pmatrix}1&2\\3&4\end{pmatrix}\begin{pmatrix}0&1\\1&0\end{pmatrix}=\begin{pmatrix}2&1\\4&3\end{pmatrix}$: the columns are swapped.`,
      r`$BA=\begin{pmatrix}0&1\\1&0\end{pmatrix}\begin{pmatrix}1&2\\3&4\end{pmatrix}=\begin{pmatrix}3&4\\1&2\end{pmatrix}$: the rows are swapped.`,
      r`$\det A=4-6=-2$, so $A^{-1}=\frac1{-2}\begin{pmatrix}4&-2\\-3&1\end{pmatrix}=\begin{pmatrix}-2&1\\1.5&-0.5\end{pmatrix}$.`,
      r`Check: row 1 of $A^{-1}$ times columns of $A$ gives $-2(1)+1(3)=1$ and $-2(2)+1(4)=0$.`,
    ], '$AB$ swaps columns while $BA$ swaps rows; $A^{-1}=\\begin{pmatrix}-2&1\\\\1.5&-0.5\\end{pmatrix}$', 'The side of multiplication decides what is permuted. Inverses exist only when the determinant is nonzero.'),
    p(r`For larger matrices, never compute the inverse to solve a system. Gaussian elimination or an LU factorisation solves $Ax=b$ in $O(n^3)$ operations and is more stable. The determinant is useful for theory and for checking singularity in small matrices, but it is a poor numerical test for large ones.`),
    h3('Block multiplication and rank-one structure'),
    p(r`Matrices can be partitioned into blocks, and multiplication works blockwise when the shapes match. A rank-one matrix is an outer product $uv^{\top}$: every column is a multiple of $u$. The identity $AB=\sum_{k=1}^{n}a_{:k}b_{k:}^{\top}$ writes a product as a sum of $n$ rank-one matrices, a view used in low-rank approximation and recommender systems.`),
  ] },

  { id: 'geometry', title: 'Geometric interpretation: projections and orthogonality', kind: 'concepts', blocks: [
    p(r`A matrix is more than a table of numbers: it is a linear map. Rotation, reflection, scaling and projection all act by matrix multiplication, and the columns of $A$ are the images of the standard basis vectors. Orthogonality is the geometric test for the shortest distance and for independent information.`),
    def('Orthogonal projection onto a line', r`For a nonzero vector $a$, the projection of $b$ onto the line spanned by $a$ is $\operatorname{proj}_a(b)=\frac{a^{\top}b}{a^{\top}a}\,a$. The residual $b-\operatorname{proj}_a(b)$ is orthogonal to $a$, so the projection is the closest point to $b$ on that line.`),
    example('Projection of a vector onto a line', 'Project $b=(3,4)$ onto the line spanned by $a=(1,1)$ and verify that the residual is orthogonal to $a$.', ['$a=(1,1)$', '$b=(3,4)$', '$a^{\\top}a=2$', '$a^{\\top}b=7$'], r`\operatorname{proj}_a(b)=\frac{a^{\top}b}{a^{\top}a}a`, [
      r`Coefficient: $\frac{a^{\top}b}{a^{\top}a}=\frac{3+4}{2}=3.5$.`,
      r`Projection: $3.5\,(1,1)=(3.5,3.5)$.`,
      r`Residual: $b-\operatorname{proj}_a(b)=(3-3.5,\,4-3.5)=(-0.5,0.5)$.`,
      r`Orthogonality check: $a^{\top}(-0.5,0.5)=-0.5+0.5=0$.`,
    ], '$\operatorname{proj}_a(b)=(3.5,3.5)$ with orthogonal residual $(-0.5,0.5)$', 'The projection is the foot of the perpendicular from $b$ to the line; the residual records the part of $b$ that the line cannot represent.'),
    p(r`The same calculation in higher dimensions is the normal equation for least squares: projecting $y$ onto the column space of a design matrix $X$ gives fitted values $\hat y=X(X^{\top}X)^{-1}X^{\top}y$. Geometry and algebra describe the same operation.`),
    note('info', 'Reading a matrix geometrically', r`Rows describe linear measurements of the input, columns describe where the basis vectors go, the null space collects directions that the map sends to zero, and the column space collects all attainable outputs. Rank is the dimension of the column space and also the number of independent measurements.`),
  ] },

  { id: 'norms', title: 'Norms, inner products and angles', kind: 'math', blocks: [
    p(r`A norm measures the length of a vector. The three most common norms on $\mathbb{R}^d$ are the $\ell_1$, $\ell_2$ and $\ell_\infty$ norms. They agree on some vectors and disagree on others, which changes which points are considered close.`),
    eq('Three standard norms', r`\lVert x\rVert_1=\sum_{i=1}^{d}|x_i|,\qquad \lVert x\rVert_2=\sqrt{x^{\top}x}=\Big(\sum_{i=1}^{d}x_i^2\Big)^{1/2},\qquad \lVert x\rVert_\infty=\max_{1\le i\le d}|x_i|`),
    p(r`Every norm satisfies positivity, homogeneity $\lVert cx\rVert=|c|\lVert x\rVert$, and the triangle inequality $\lVert x+y\rVert\le\lVert x\rVert+\lVert y\rVert$. The Euclidean norm comes from the inner product $u^{\top}v=\sum_i u_iv_i$, which also defines angles.`),
    h3('Proof of Cauchy–Schwarz'),
    p(r`If $v=0$ both sides are zero. Otherwise put $t=u^{\top}v/\lVert v\rVert_2^2$ and expand the nonnegative squared norm $\lVert u-tv\rVert_2^2\ge0$: $0\le\lVert u\rVert_2^2-2t(u^{\top}v)+t^2\lVert v\rVert_2^2=\lVert u\rVert_2^2-(u^{\top}v)^2/\lVert v\rVert_2^2$. Rearranging gives $(u^{\top}v)^2\le\lVert u\rVert_2^2\lVert v\rVert_2^2$. Equality holds exactly when $u$ and $v$ are linearly dependent.`),
    eq('Cauchy–Schwarz and angle', r`|u^{\top}v|\le\lVert u\rVert_2\lVert v\rVert_2,\qquad \cos\theta=\frac{u^{\top}v}{\lVert u\rVert_2\lVert v\rVert_2}\in[-1,1]`),
    p(r`Cosine similarity compares direction rather than magnitude. It is invariant to positive scaling of either vector, which is useful for text embeddings and high-dimensional feature vectors. It is not a metric: the cosine distance $1-\cos\theta$ does not always satisfy the triangle inequality.`),
    example('Length and similarity', 'Compare $u=(3,4)$ and $v=(4,3)$ under the three norms and compute the angle between them.', ['$u=(3,4)$, $v=(4,3)$', 'both have the same multiset of coordinates'], r`\cos\theta=\frac{u^{\top}v}{\lVert u\rVert_2\lVert v\rVert_2}`, [
      r`For $u$: $\lVert u\rVert_1=3+4=7$, $\lVert u\rVert_2=\sqrt{9+16}=5$, $\lVert u\rVert_\infty=\max(3,4)=4$. The same values hold for $v$.`,
      r`The dot product is $u^{\top}v=3\cdot4+4\cdot3=24$.`,
      r`Therefore $\cos\theta=24/(5\cdot5)=24/25=0.96$.`,
      r`$\theta=\arccos(0.96)\approx16.2602^\circ$ (0.283794 radians).`,
    ], '$\\theta\\approx16.2602^\\circ$, cosine similarity 0.96', 'Cosine similarity ignores length; both vectors have length 5 and point in nearly the same direction.'),
    { t: 'chart', chart: { title: 'Unit balls of three norms', xLabel: 'first coordinate', yLabel: 'second coordinate', caption: 'All points at distance 1 from the origin: diamond (ℓ1), circle (ℓ2) and square (ℓ∞).', square: true, xMin: -1.2, xMax: 1.2, yMin: -1.2, yMax: 1.2, series: [{ name: 'L1', pts: ball((c, s) => Math.abs(c) + Math.abs(s)) }, { name: 'L2', pts: ball(() => 1) }, { name: 'max', pts: ball((c, s) => Math.max(Math.abs(c), Math.abs(s))) }] } },
    p(r`The shape of the unit ball controls regularisation. The $\ell_1$ ball has corners on the coordinate axes, so sparse solutions occur when a linear constraint touches a corner; this is the geometric reason the lasso can set coefficients to zero. The $\ell_2$ ball is strictly convex, so ridge regression shrinks coefficients smoothly without forcing exact zeros.`),
    note('warn', 'Not every distance is a norm', r`Cosine distance, Jaccard distance and the Mahalanobis distance are useful dissimilarities but do not all satisfy the norm axioms. Check the axioms before using triangle-inequality-based algorithms.`),
  ] },

  { id: 'advanced', title: 'Eigenstructure, definiteness and matrix calculus', kind: 'advanced', blocks: [
    p(r`The trace and determinant of a $2\times2$ matrix determine its eigenvalues through $\lambda^2-(\operatorname{tr}A)\lambda+\det A=0$. For symmetric matrices, eigenvalues are real and eigenvectors can be chosen orthonormal. A symmetric matrix is positive definite if all eigenvalues are positive, equivalently if $x^{\top}Ax>0$ for every nonzero $x$.`),
    eq('Quadratic form and gradient', r`f(x)=\tfrac12x^{\top}Qx+c^{\top}x,\qquad \nabla f(x)=Qx+c,\qquad \nabla^2 f(x)=Q\ (Q=Q^{\top})`),
    p(r`If $Q$ is positive definite, $f$ is strictly convex and has the unique minimiser $x^*=-Q^{-1}c$. If $Q$ has both positive and negative eigenvalues, $x^*$ is a saddle. This classification is used throughout optimisation and statistics: the covariance matrix is positive semidefinite, the Hessian of a convex loss is positive semidefinite, and ridge regression adds $\lambda I$ to make it positive definite.`),
    example('Classifying a quadratic form', 'Classify $f(x)=x_1^2-4x_1x_2+x_2^2$ at the origin.', ['$Q=\\begin{pmatrix}2&-4\\\\-4&2\\end{pmatrix}$'], r`\det(Q-\lambda I)=0`, [
      r`The characteristic equation is $(2-\lambda)^2-16=0$, so $2-\lambda=\pm4$.`,
      r`The eigenvalues are $\lambda_1=6$ and $\lambda_2=-2$.`,
      r`The gradient at the origin is zero, but the Hessian has one positive and one negative eigenvalue.`,
      r`Along $(1,1)$ the function is $-2t^2$, while along $(1,-1)$ it is $6t^2$.`,
    ], 'The origin is a saddle point, not a minimum.', 'Indefinite Hessians produce directions of both increase and decrease even at a stationary point.'),
    h3('Orthogonal matrices and projections'),
    p(r`A square matrix $Q$ is orthogonal when $Q^{\top}Q=I$. It preserves lengths and angles: $\lVert Qx\rVert_2=\lVert x\rVert_2$. Orthogonal matrices are ideal for numerical work because they do not amplify rounding errors. Householder reflections and Givens rotations are orthogonal transformations used to compute QR factorisations and eigenvalues.`),
    code('python', `import numpy as np

u = np.array([3.0, 4.0])
v = np.array([4.0, 3.0])
print(np.linalg.norm(u, 1), np.linalg.norm(u, 2), np.linalg.norm(u, np.inf))  # 7.0 5.0 4.0
print(u @ v, (u @ v) / (np.linalg.norm(u) * np.linalg.norm(v)))               # 24.0 0.96

A = np.array([[1.0, 2.0], [3.0, 4.0]])
B = np.array([[0.0, 1.0], [1.0, 0.0]])
print(A @ B)                    # [[2. 1.] [4. 3.]]
print(B @ A)                    # [[3. 4.] [1. 2.]]
print(np.linalg.det(A), np.linalg.inv(A))`, 'Vector norms, cosine similarity and non-commuting matrix products in NumPy.'),
  ] },

  { id: 'applications', title: 'Applications: data, covariance and embeddings', kind: 'applications', blocks: [
    p(r`A dataset is a matrix $X\in\mathbb{R}^{n\times d}$. Centring each column subtracts the feature mean; the sample covariance matrix is $\frac1{n-1}X_c^{\top}X_c$. Its diagonal entries are feature variances and its off-diagonal entries are covariances. The covariance matrix is symmetric positive semidefinite, so its eigenvectors form an orthogonal basis of feature space.`),
    eq('Sample covariance as a matrix product', r`\Sigma=\frac1{n-1}\sum_{i=1}^{n}(x_i-\bar x)(x_i-\bar x)^{\top}=\frac1{n-1}X_c^{\top}X_c`),
    example('Covariance of two features', 'For observations $(1,2)$, $(2,4)$ and $(3,5)$, compute the covariance matrix.', ['$n=3$', '$\\bar x_1=2$, $\\bar x_2=11/3$'], r`\Sigma=\frac1{n-1}X_c^{\top}X_c`, [
      r`Centred first feature: $(-1,0,1)$; centred second feature: $(-5/3,1/3,4/3)$.`,
      r`$\sum (x_{i1}-\bar x_1)^2=1+0+1=2$, so $s_{11}=2/2=1$.`,
      r`$\sum (x_{i2}-\bar x_2)^2=25/9+1/9+16/9=42/9$, so $s_{22}=42/18=7/3$.`,
      r`$\sum (x_{i1}-\bar x_1)(x_{i2}-\bar x_2)=5/3+0+4/3=3$, so $s_{12}=s_{21}=3/2$.`,
    ], '$\\Sigma=\\begin{pmatrix}1&1.5\\\\1.5&7/3\\end{pmatrix}$', 'The positive off-diagonal entry means the two features tend to increase together.'),
    table('Where vector and matrix geometry appears', ['Domain', 'Vector or matrix', 'What it captures'], [
      ['Linear models', 'Feature vector $x$, weight vector $w$', 'Prediction is the inner product $w^{\\top}x$'],
      ['Embeddings', 'Row vector per item', 'Cosine similarity measures semantic direction'],
      ['PCA', 'Covariance matrix $\\Sigma$', 'Eigenvectors are principal directions'],
      ['Graphs', 'Adjacency matrix $A$', 'Powers $A^k$ count walks of length $k$'],
      ['Images', 'Pixel matrix', 'Rank, SVD and convolution structure'],
    ]),
    p(r`In word embeddings, each word is a dense vector and the cosine similarity between two vectors measures relatedness. In graph learning, the adjacency matrix encodes edges and its degree-normalised version propagates information across neighbours. In computer vision, an image is a matrix of pixel intensities and a convolution is a structured linear map.`),
    note('info', 'Practical checklist', r`Before multiplying matrices, check inner dimensions. Before inverting, check conditioning and ask whether a solve suffices. Before comparing vectors, standardise features if units differ. Before interpreting a norm, state which norm you chose and why.`),
  ] },

  { id: 'practice', title: 'Practice and references', kind: 'practice', blocks: [
    quiz([
      { q: 'Orthogonal vectors have dot product:', options: ['1', '0', '-1', 'Their product of lengths'], correct: 1, why: 'The angle is 90 degrees, so the cosine is zero.' },
      { q: 'What is the shape of a 2 by 3 matrix multiplied by a 3 by 5 matrix?', options: ['2 by 5', '3 by 3', '5 by 2', 'The product is undefined'], correct: 0, why: 'The inner dimensions 3 match; the outer dimensions give 2 by 5.' },
      { q: 'For which matrix is $AB=BA$ guaranteed for every B?', options: ['Any square A', 'A scalar multiple of the identity', 'Any invertible A', 'Any symmetric A'], correct: 1, why: 'Scalar multiples of I commute with every matrix of compatible shape.' },
      { q: 'The unit ball of the $\\ell_1$ norm in two dimensions is a:', options: ['Circle', 'Diamond', 'Square', 'Line segment'], correct: 1, why: '$|x_1|+|x_2|\\le1$ is a diamond with vertices on the axes.' },
      { q: 'A symmetric 2 by 2 matrix has trace 4 and determinant 3. Its eigenvalues are:', options: ['2 and 2', '3 and 1', '4 and 3', 'Complex conjugates'], correct: 1, why: '$\\lambda^2-4\\lambda+3=(\\lambda-3)(\\lambda-1)=0$.' },
      { q: 'Cosine similarity is invariant under:', options: ['Adding any vector to both vectors', 'Positive scaling of either vector', 'Rotating only one vector', 'Changing the origin'], correct: 1, why: 'Scaling cancels between the dot product and the product of norms.' },
    ]),
    exercises([
      { level: 'basic', q: 'Shape of a 2 by 3 times a 3 by 5 matrix?', hint: 'Match the inner dimensions.', answer: '2 by 5.' },
      { level: 'basic', q: 'Compute the Euclidean norm of $(6,8)$.', hint: '$\\sqrt{36+64}$.', answer: '10.', value: 10, tol: 0.001 },
      { level: 'intermediate', q: 'Compute the cosine of the angle between $(1,0)$ and $(1,1)$.', hint: 'Dot product is 1; norms are 1 and $\\sqrt2$.', answer: '$1/\\sqrt2\\approx0.7071$.', value: 0.70710678, tol: 0.001 },
      { level: 'intermediate', q: 'Find the determinant of $\\begin{pmatrix}2&3\\\\1&4\\end{pmatrix}$.', hint: '$ad-bc$.', answer: '$8-3=5$.', value: 5, tol: 0.001 },
      { level: 'challenge', q: 'Prove that $\\lVert x\\rVert_2\\le\\lVert x\\rVert_1$ for every real vector x.', hint: 'Square both sides and expand.', answer: '$\\lVert x\\rVert_1^2=\\sum_i x_i^2+2\\sum_{i<j}|x_i||x_j|\\ge\\sum_i x_i^2=\\lVert x\\rVert_2^2$.' },
      { level: 'challenge', q: 'Why does the lasso ($\\ell_1$ penalty) produce sparse coefficients while ridge ($\\ell_2$) does not?', hint: 'Compare the shapes of the unit balls.', answer: 'The $\\ell_1$ ball has corners on the axes, so a level set of the data-fit loss often first touches it at a corner where some coefficients are zero. The $\\ell_2$ ball is smooth and strictly convex, so contact typically occurs at a point with all coordinates nonzero.' },
    ]),
    refs([
      'Strang, G. (2016). Introduction to Linear Algebra, 5th ed. Wellesley-Cambridge Press.',
      'Deisenroth, M. P., Faisal, A. A. and Ong, C. S. (2020). Mathematics for Machine Learning, chapters 2 and 3. Cambridge University Press. https://mml-book.github.io/',
      'Boyd, S. and Vandenberghe, L. (2004). Convex Optimization. Cambridge University Press. https://doi.org/10.1017/CBO9780511804441',
      'Tibshirani, R. (1996). Regression shrinkage and selection via the lasso. Journal of the Royal Statistical Society: Series B, 58(1), 267–288. https://doi.org/10.1111/j.2517-6161.1996.tb02080.x',
    ]),
  ] },
])

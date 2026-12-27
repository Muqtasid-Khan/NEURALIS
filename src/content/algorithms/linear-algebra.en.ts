import { p, h3, eq, def, note, list, table, example, code, quiz, exercises, refs, chart, r, planet } from './helpers'

export default planet({
  id: 'linear-algebra',
  title: 'Linear Algebra',
  subtitle: 'Vector spaces, linear maps, projections, eigenstructure and the SVD',
  intro: 'Linear algebra is the language in which data, models and transformations are written. This guide builds the subject from the geometry of linear maps to projections, the spectral theorem, the singular value decomposition and their use in machine learning.',
}, [
  { id: 'intuition', title: 'Spaces, maps and the column picture', kind: 'fundamentals', blocks: [
    p('A dataset with $n$ observations and $d$ features is an $n\\times d$ matrix $X$. Each column is a feature vector in $\\mathbb{R}^n$; each row is an observation in $\\mathbb{R}^d$. A matrix is also a **linear map**: $A(\\alpha u+\\beta v)=\\alpha Au+\\beta Av$. This double reading—data table and transformation—is the central idea of applied linear algebra.'),
    def('Vector space', r`A set $V$ with addition and scalar multiplication over $\mathbb{R}$ that is closed under both operations and satisfies associativity, commutativity, distributivity, and the existence of a zero vector and additive inverses.`),
    def('Span, independence and basis', r`The span of $v_1,\dots,v_k$ is the set of all linear combinations $\sum_i c_i v_i$. The vectors are linearly independent if $\sum_i c_i v_i=0$ forces every $c_i=0$. A basis is an independent spanning list; every vector then has a unique coordinate representation.`),
    p(r`The **column space** $\operatorname{col}(A)=\{Ax:x\in\mathbb{R}^n\}$ is the set of reachable outputs. The **null space** $\operatorname{null}(A)=\{x:Ax=0\}$ is the set of inputs invisible to the map. Their dimensions are linked by the rank–nullity theorem.`),
    eq('Rank–nullity for an m by n matrix', r`\operatorname{rank}(A)+\dim\operatorname{null}(A)=n`),
    p(r`Rank is the number of pivots in row reduction, equivalently the dimension of the column space. If $\operatorname{rank}(A)<n$, distinct inputs produce the same output and $A$ cannot be inverted.`),
    table('Reading a matrix in three equivalent ways', ['View', 'Object', 'Question it answers'], [
      ['Rows', 'Equations or observations', 'What constraints must each row satisfy?'],
      ['Columns', 'Feature vectors or image vectors', 'Which output directions can be built from the columns?'],
      ['Linear map', 'Function x ↦ Ax', 'How does A stretch, rotate, shear or project space?'],
    ]),
    note('info', 'Notation', r`Matrices are uppercase ($A$), vectors lowercase bold or plain ($x$), entries $a_{ij}$. $A^{\top}$ is transpose, $A^{-1}$ inverse, $\lVert x\rVert_2=\sqrt{x^{\top}x}$ Euclidean norm, and $I$ the identity map.`),
  ] },

  { id: 'systems', title: 'Linear systems and elimination', kind: 'math', blocks: [
    p(r`A linear system $Ax=b$ asks which input $x$ produces output $b$. Gaussian elimination applies invertible row operations to reduce the augmented matrix $[A\mid b]$ to row-echelon form. The solution set is empty, a single point, or an affine subspace of dimension $\dim\operatorname{null}(A)$.`),
    eq('Matrix form of a linear system', r`\begin{aligned}a_{11}x_1+\cdots+a_{1n}x_n&=b_1\\ &\vdots\\ a_{m1}x_1+\cdots+a_{mn}x_n&=b_m\end{aligned}\qquad\Longleftrightarrow\qquad Ax=b`),
    p(r`For a square matrix, $A$ is invertible exactly when $\det(A)\ne0$, equivalently when its columns are independent. The inverse satisfies $AA^{-1}=A^{-1}A=I$. In applications we almost never form $A^{-1}$ explicitly: solving $Ax=b$ by a factorisation is cheaper and more accurate.`),
    example('Solving a 2 by 2 system', 'Solve $2x_1+x_2=4$, $x_1+2x_2=5$.', ['$A=\\begin{pmatrix}2&1\\\\1&2\\end{pmatrix}$', '$\\det(A)=4-1=3$'], r`x=A^{-1}b`, [
      r`The inverse of $\begin{pmatrix}a&b\\c&d\end{pmatrix}$ is $\frac1{ad-bc}\begin{pmatrix}d&-b\\-c&a\end{pmatrix}$, so $A^{-1}=\frac13\begin{pmatrix}2&-1\\-1&2\end{pmatrix}$.`,
      r`$x=\frac13\begin{pmatrix}2&-1\\-1&2\end{pmatrix}\begin{pmatrix}4\\5\end{pmatrix}=\frac13\begin{pmatrix}8-5\\-4+10\end{pmatrix}$.`,
      r`Therefore $x=(1,2)$. Substitution gives $2(1)+2=4$ and $1+2(2)=5$.`,
    ], '$x=(1,2)$', 'The determinant 3 is nonzero, so the two lines meet at exactly one point.'),
    h3('Geometry of three cases'),
    list([
      r`**Unique solution:** the columns of $A$ span the output and are independent; $\det(A)\ne0$ for a square system.`,
      r`**Infinitely many solutions:** the columns are dependent but $b$ lies in their span; free variables parametrise the solution set.`,
      r`**No solution:** $b$ lies outside the column space. Least squares then returns the closest reachable output rather than an exact solution.`,
    ]),
    p(r`For a $3\times3$ system, elimination is still preferable to cofactor expansion. For example, $x_1+x_2+x_3=6$, $2x_1+x_2-x_3=1$, $x_1-x_2+2x_3=5$ reduces to $x_1=1$, $x_2=2$, $x_3=3$; substituting gives $6$, $1$ and $5$. Each pivot eliminates one variable below it, so the cost is $O(n^3)$ arithmetic operations for an $n\times n$ dense matrix.`),
  ] },

  { id: 'projection', title: 'Orthogonality, projection and least squares', kind: 'math', blocks: [
    p(r`The dot product $u^{\top}v=\sum_i u_iv_i$ measures alignment. Vectors are orthogonal when $u^{\top}v=0$. Orthogonal columns make coordinates easy: if $q_1,\dots,q_k$ are orthonormal, the coefficient of $q_i$ in $x$ is $q_i^{\top}x$.`),
    def('Orthogonal projection onto a subspace', r`For a subspace $W$ with orthonormal basis $Q$, the orthogonal projection of $b$ onto $W$ is $\operatorname{proj}_W(b)=QQ^{\top}b$. The residual $b-QQ^{\top}b$ is orthogonal to every vector in $W$.`),
    p(r`When $A$ has independent columns, the projection onto $\operatorname{col}(A)$ is $A(A^{\top}A)^{-1}A^{\top}b$. Writing the projection as $A\hat x$ and requiring the residual $b-A\hat x$ to be orthogonal to every column of $A$ gives the normal equations.`),
    eq('Normal equations and projection matrix', r`A^{\top}(b-A\hat x)=0\quad\Longrightarrow\quad A^{\top}A\hat x=A^{\top}b,\qquad P=A(A^{\top}A)^{-1}A^{\top}`),
    p(r`The matrix $P$ is symmetric and idempotent: $P^{\top}=P$ and $P^2=P$. It keeps the component of $b$ in $\operatorname{col}(A)$ and removes the component in the orthogonal complement. When $A$ has dependent columns, $A^{\top}A$ is singular and $\hat x$ is not unique, although $A\hat x$ still is.`),
    example('Projection onto a line', 'Project $b=(3,1)$ onto the line spanned by $a=(1,1)$ and compute the residual.', ['$a^{\\top}b=3+1=4$', '$a^{\\top}a=1+1=2$'], r`\hat b=\frac{a^{\top}b}{a^{\top}a}\,a`, [
      r`The scalar coefficient is $4/2=2$.`,
      r`The projection is $\hat b=2(1,1)=(2,2)$.`,
      r`The residual is $r=b-\hat b=(3,1)-(2,2)=(1,-1)$.`,
      r`Check orthogonality: $a^{\top}r=1\cdot1+1\cdot(-1)=0$.`,
    ], '$\\hat b=(2,2)$, residual $(1,-1)$', 'The right angle is the geometric content of the normal equations: the error is orthogonal to every direction in the model space.'),
    { t: 'chart', chart: { title: 'Orthogonal projection', xLabel: 'first coordinate', yLabel: 'second coordinate', caption: 'The residual joins b to its projection at a right angle.', square: true, xMin: 0, xMax: 4, yMin: 0, yMax: 4, series: [{ name: 'line spanned by a', pts: [[0, 0], [4, 4]] }, { name: 'b', pts: [[0, 0], [3, 1]] }, { name: 'projection', pts: [[0, 0], [2, 2]] }, { name: 'residual', pts: [[2, 2], [3, 1]], dashed: true }] } },
    p(r`In least squares, $A$ holds the predictors and $b$ the responses. The fitted values $\hat y=A\hat x$ are the projection of $y$ onto the column space of the design matrix. The residual vector is orthogonal to every predictor, which is why including an intercept forces the residuals to sum to zero.`),
  ] },

  { id: 'eigen', title: 'Eigenvalues, spectral theorem and SVD', kind: 'concepts', blocks: [
    p(r`An eigenvector $v\ne0$ of $A$ is a direction that the map does not rotate: $Av=\lambda v$ for a scalar eigenvalue $\lambda$. Eigenvalues solve the characteristic equation $\det(A-\lambda I)=0$. For an $n\times n$ matrix there are $n$ eigenvalues counted with algebraic multiplicity, but eigenvectors may be fewer if the matrix is defective.`),
    eq('Eigenproblem and characteristic polynomial', r`Av=\lambda v,\qquad p_A(\lambda)=\det(A-\lambda I)=0`),
    table('When nice eigenstructure is guaranteed', ['Matrix class', 'Eigenvalues', 'Eigenvectors'], [
      ['Real symmetric ($A^{\\top}=A$)', 'All real', 'Orthonormal basis; $A=Q\\Lambda Q^{\\top}$'],
      ['Positive definite symmetric', 'All positive', 'Orthonormal basis; $x^{\\top}Ax>0$ for $x\\ne0$'],
      ['General square', 'Possibly complex', 'May be defective; not always diagonalisable'],
      ['Rectangular $m\\times n$', 'Not square', 'Use singular values instead'],
    ]),
    p(r`The **spectral theorem** says every real symmetric matrix can be written $A=Q\Lambda Q^{\top}$ with $Q$ orthogonal and $\Lambda$ diagonal. This is the foundation of PCA, spectral clustering and many optimisation results. For a general matrix, the **singular value decomposition** $A=U\Sigma V^{\top}$ always exists: $U$ and $V$ are orthogonal and the singular values $\sigma_i\ge0$ are the square roots of the eigenvalues of $A^{\top}A$.`),
    eq('SVD and best rank-k approximation', r`A=U\Sigma V^{\top}=\sum_{i=1}^{r}\sigma_i u_i v_i^{\top},\qquad A_k=\sum_{i=1}^{k}\sigma_i u_i v_i^{\top}`),
    p(r`The Eckart–Young theorem states that $A_k$ is the best rank-$k$ approximation in both spectral and Frobenius norm. The discarded energy is $\sum_{i>k}\sigma_i^2$. This is why PCA keeps the leading components: they capture the largest variance directions of centred data.`),
    example('Eigenvalues and a linear system', 'For $A=\\begin{pmatrix}2&1\\\\1&2\\end{pmatrix}$, find the eigenpairs and solve $Ax=(4,5)$.', ['$A$ is symmetric', 'trace = 4, determinant = 3'], r`\det(A-\lambda I)=0`, [
      r`$(2-\lambda)^2-1=0$ gives $\lambda_1=3$ and $\lambda_2=1$.`,
      r`For $\lambda_1=3$: $(A-3I)v=0$ gives $-v_1+v_2=0$, so $v_1=(1,1)/\sqrt2$.`,
      r`For $\lambda_2=1$: $(A-I)v=0$ gives $v_1+v_2=0$, so $v_2=(1,-1)/\sqrt2$. The eigenvectors are orthogonal.`,
      r`Using the inverse from the earlier chapter, $x=\frac13(8-5,\,-4+10)=(1,2)$.`,
    ], '$\\lambda_1=3$, $\\lambda_2=1$; solution $x=(1,2)$', 'The eigenvectors are the axes along which the map merely stretches by 3 and 1.'),
    example('Rank-one approximation', 'Approximate $A=\\begin{pmatrix}3&0\\\\0&1\\end{pmatrix}$ by a rank-one matrix.', ['singular values 3 and 1', 'unit singular vectors (1,0) and (0,1)'], r`A_1=\sigma_1u_1v_1^{\top}`, [
      r`Keep the largest singular value $\sigma_1=3$.`,
      r`$A_1=3\begin{pmatrix}1\\0\end{pmatrix}(1,0)=\begin{pmatrix}3&0\\0&0\end{pmatrix}$.`,
      r`The discarded singular value is 1, so $\lVert A-A_1\rVert_F=1$ and the retained energy fraction is $9/(9+1)=0.9$.`,
    ], '$A_1=\\begin{pmatrix}3&0\\\\0&0\\end{pmatrix}$, 90% energy retained', 'Low-rank approximation compresses by keeping the largest singular directions and discarding the rest.'),
  ] },

  { id: 'computation', title: 'Numerical linear algebra in practice', kind: 'advanced', blocks: [
    p(r`Exact formulas such as $A^{-1}$ are useful for theory but fragile in floating point. The **condition number** $\kappa(A)=\lVert A\rVert\,\lVert A^{-1}\rVert$ bounds how much relative errors in $b$ or $A$ can be amplified. For the Euclidean norm, $\kappa_2(A)=\sigma_{\max}/\sigma_{\min}$. A large condition number means the solution is sensitive to tiny perturbations.`),
    eq('Relative error bound for a perturbed right-hand side', r`\frac{\lVert \delta x\rVert}{\lVert x\rVert}\le\kappa(A)\,\frac{\lVert \delta b\rVert}{\lVert b\rVert}`),
    p(r`Forming $A^{\top}A$ squares the condition number: $\kappa(A^{\top}A)=\kappa(A)^2$. Normal equations are therefore fine for well-conditioned small problems but can lose roughly half the available digits for ill-conditioned ones. QR factorisation $A=QR$ with $Q$ orthogonal and $R$ upper triangular solves least squares without squaring $\kappa(A)$; the SVD is even more robust and handles rank deficiency.`),
    code('python', `import numpy as np

A = np.array([[2.0, 1.0], [1.0, 2.0]])
b = np.array([4.0, 5.0])

x_direct = np.linalg.solve(A, b)          # LU factorisation
Q, R = np.linalg.qr(A)                    # QR factorisation
x_qr = np.linalg.solve(R, Q.T @ b)
U, s, Vt = np.linalg.svd(A)               # singular values and vectors

print("solution:", x_direct)               # [1. 2.]
print("singular values:", s)              # [3. 1.]
print("condition number:", np.linalg.cond(A))  # 3.0`, 'Solving a system with LU, QR and SVD in NumPy.'),
    list([
      r`**Assumption matters.** Orthogonal projection assumes an inner product; least squares assumes independent columns for a unique coefficient vector.`,
      r`**Rank deficiency is not a bug.** If two features are collinear, infinitely many coefficient vectors give the same fitted values. Regularisation or a pseudoinverse selects one.`,
      r`**Never invert a matrix just to solve a system.** Use solve, lstsq, QR or SVD.`,
      r`**Scale affects geometry.** Standardising features changes angles, distances and condition numbers.`,
    ]),
    note('warn', 'Common misconception', r`A small determinant does not by itself mean a matrix is numerically singular: $\det(0.1I_{20})=10^{-20}$ is tiny, yet the matrix is perfectly conditioned. Condition number, not determinant, measures sensitivity.`),
  ] },

  { id: 'applications', title: 'Where linear algebra powers machine learning', kind: 'applications', blocks: [
    p(r`Linear algebra is not a prerequisite that is used once and forgotten; it is the operating language of models, data pipelines and optimisation. The table below connects each object to the algorithms that depend on it.`),
    table('Linear-algebra objects in machine learning', ['Object', 'Role', 'Typical methods'], [
      ['Design matrix $X$', 'Rows are observations, columns are features', 'Linear and logistic regression, PCA'],
      ['Projection $P$', 'Closest point in a subspace', 'Least squares, ridge regression, residual analysis'],
      ['Eigen-decomposition', 'Invariant directions and variance', 'PCA, spectral clustering, convergence of iterative methods'],
      ['SVD', 'Optimal low-rank structure', 'Latent semantic analysis, recommender systems, image compression'],
      ['Condition number', 'Numerical sensitivity', 'Feature scaling, preconditioning, choice of solver'],
      ['Positive definiteness', 'Strict convexity of quadratic forms', 'Ridge regression, Gaussian distributions, kernel methods'],
    ]),
    p(r`In a recommender system, the user–item rating matrix is approximately low rank: a few latent factors explain many ratings. Truncated SVD estimates those factors and predicts missing entries. In natural language processing, a term–document matrix is compressed by SVD to reveal latent topics; the same idea underlies PCA on document embeddings. In computer vision, an image is a matrix, and keeping the largest singular values gives a compact reconstruction.`),
    list([
      '**Dimensionality reduction:** centre the data, compute the covariance matrix, and keep eigenvectors with the largest eigenvalues (or compute the SVD of the centred data directly).',
      '**Regularisation:** ridge regression adds $\\lambda I$ to $X^{\\top}X$, improving conditioning and shrinking coefficients.',
      '**Graph algorithms:** the spectrum of a graph Laplacian encodes connectivity; spectral clustering uses its smallest eigenvectors.',
      '**Optimisation:** gradients are linear in the residuals, Hessians are symmetric matrices, and positive definiteness guarantees strict convexity.',
    ]),
    note('info', 'Reading the mathematics', r`When you see $Xw$ in a model, read it as a linear combination of feature columns. When you see $X^{\top}r$, read it as the vector of correlations between features and residuals. When you see $(X^{\top}X)^{-1}$, ask whether the columns are independent and whether the condition number is acceptable.`),
  ] },

  { id: 'practice', title: 'Practice and references', kind: 'practice', blocks: [
    quiz([
      { q: 'When is the normal-equation solution $\\hat x=(A^{\\top}A)^{-1}A^{\\top}b$ unique?', options: ['Always', 'When the columns of A are linearly independent', 'Only when A is square', 'Only when b is in the column space'], correct: 1, why: 'Then $A^{\\top}A$ is invertible; otherwise infinitely many coefficient vectors may give the same projection.' },
      { q: 'A symmetric matrix has eigenvalues 5, 2 and 0. What is its rank?', options: ['0', '1', '2', '3'], correct: 2, why: 'Rank equals the number of nonzero eigenvalues for a diagonalisable symmetric matrix: 5 and 2 are nonzero, 0 is not.' },
      { q: 'What does the residual $b-A\\hat x$ satisfy at the least-squares solution?', options: ['It is parallel to every column of A', 'It is orthogonal to every column of A', 'It equals zero always', 'It is an eigenvector of A'], correct: 1, why: 'The normal equations say $A^{\\top}(b-A\\hat x)=0$, which is exactly orthogonality to the columns.' },
      { q: 'Which factorisation avoids squaring the condition number in least squares?', options: ['Forming $A^{\\top}A$', 'QR or SVD', 'Computing $A^{-1}$', 'Transposing A'], correct: 1, why: 'QR and SVD work with A directly; normal equations square the condition number.' },
      { q: 'If $\\sigma_1=4$, $\\sigma_2=2$ and $\\sigma_3=0$ for a matrix A, what is the best rank-one approximation error in Frobenius norm?', options: ['0', '2', '4', '$\\sqrt{20}$'], correct: 1, why: 'Discarding the singular values after the largest leaves $\\sigma_2=2$ (and 0), so the Frobenius error is 2.' },
      { q: 'The projection matrix $P=A(A^{\\top}A)^{-1}A^{\\top}$ satisfies:', options: ['$P^2=I$', '$P^2=P$ and $P^{\\top}=P$', '$P=0$', '$P^{-1}=P$'], correct: 1, why: 'Projecting twice changes nothing and the orthogonal projection matrix is symmetric.' },
    ]),
    exercises([
      { level: 'basic', q: 'Find the rank of the matrix with rows (1,2) and (2,4).', hint: 'The second row is a multiple of the first.', answer: '1, since the second row is twice the first.', value: 1, tol: 0 },
      { level: 'basic', q: 'Compute the projection scalar coefficient of b = (4,2) onto a = (1,0).', hint: 'Use $(a^{\\top}b)/(a^{\\top}a)$.', answer: '$4/1=4$.', value: 4, tol: 0 },
      { level: 'intermediate', q: 'For A with rows (1,0), (0,1), (1,1), compute the least-squares solution for b = (1,1,2).', hint: 'The third equation is the sum of the first two; the fit is exact.', answer: '$\\hat x=(1,1)$, residual zero.' },
      { level: 'intermediate', q: 'Compute the condition number in the 2-norm of diag(6, 0.5).', hint: 'It is the ratio of largest to smallest singular value.', answer: '$6/0.5=12$.', value: 12, tol: 0.001 },
      { level: 'challenge', q: 'Explain why a matrix with a tiny determinant can still be well conditioned.', hint: 'Consider a scalar multiple of the identity.', answer: 'Condition number is scale-invariant in the sense that $\\kappa(cA)=\\kappa(A)$; for $0.1I_{20}$, all singular values equal 0.1, so $\\kappa=1$ even though $\\det=10^{-20}$.' },
      { level: 'challenge', q: 'A 4 by 3 matrix has rank 2. What is the dimension of its null space, and how many nonzero singular values does it have?', hint: 'Use rank–nullity and the SVD.', answer: 'Nullity $=3-2=1$; exactly two nonzero singular values.' },
    ]),
    refs([
      'Strang, G. (2016). Introduction to Linear Algebra, 5th ed. Wellesley-Cambridge Press.',
      'Deisenroth, M. P., Faisal, A. A. and Ong, C. S. (2020). Mathematics for Machine Learning. Cambridge University Press. https://mml-book.github.io/',
      'Golub, G. H. and Van Loan, C. F. (2013). Matrix Computations, 4th ed. Johns Hopkins University Press.',
      'Trefethen, L. N. and Bau, D. (1997). Numerical Linear Algebra. SIAM.',
      'Eckart, C. and Young, G. (1936). The approximation of one matrix by another of lower rank. Psychometrika, 1(3), 211–218. https://doi.org/10.1007/BF02288367',
    ]),
  ] },
])

# NOESITARA — Mathematical Accuracy Audit

Living audit record for the mathematical content, production kernels and labs on `main`.
It is built in small batches; **only planets that have actually been checked are marked as reviewed**.
Unreviewed planets are listed as such rather than assumed correct.

- Repository: `Muqtasid-Khan/NEURALIS` (NOESITARA), production https://noesitara.vercel.app
- Method: read the guide text, worked examples and lab/kernel source; recompute every numeric claim from a
  **closed-form formula, analytic eigenvalue, central finite difference or a second algorithm**
  (corner enumeration for LPs, direct recursion for gradient descent), never by re-running the same code.
- Independent tests added in batch 1: `src/content/math-accuracy-batch1.test.ts` (34 tests).
- Reproduce: `npx vitest run src/content/math-accuracy-batch1.test.ts --pool=forks --poolOptions.forks.singleFork`

## Batch 1 summary (2026-12-27, branch `fix/math-accuracy-batch-1`)

No production kernel required a change in this batch: every kernel reference check passed against its
independent reference. The corrections below are all in guide text or lab captions.

| # | File | Claim before | Problem | Correction | Evidence |
|---|------|--------------|---------|------------|----------|
| 1 | `src/content/algorithms/distance.en.ts` (exercise, ranking by cosine) | cosine of `(0.9, 0.1)` with `(0, 1)` = **0.078** | arithmetic error; `0.1 / sqrt(0.82) = 0.11043` | **0.110** (ranking unchanged) | independent calculation; test `exercise: cosine and Euclidean rankings` |
| 2 | `src/content/algorithms/distance.en.ts` (Pearson paragraph) | `1 − r` equals half the squared Euclidean distance "between z-scores" | ambiguous/incorrect for unit-variance z-scores (it is half the squared distance between **unit-normalised** centred vectors; otherwise the factor is `n`) | wording corrected to "unit-normalised centred vectors" | definition of Pearson r as centred cosine |
| 3 | `src/components/labs/DistanceLab.tsx` (p-sweep caption) | `d_p(A, B)` and `d_p(A, C)` cross "near p ≈ 1.36" | the root of `d_p(A,B) = d_p(A,C)` is **p = 1.34167** (bisection on the closed-form `d_p`) | **p ≈ 1.34** | test `rank swap between B and C happens near p = 1.342, not 1.36` |
| 4 | `src/content/algorithms/loss-functions.en.ts` (Huber paragraph) | "a single outlier can shift the estimate by at most δ" | false as stated: `ψ` clipped at ±δ bounds the outlier's **contribution to the estimating equation** by δ; the shift of a fitted location is `O(δ/n)` | reworded to bounded contribution / `O(δ/n)` shift | standard M-estimation influence bound; worked Huber example at p = 3 re-verified |
| 5 | `src/content/algorithms/regularization.en.ts` (lab steps) | cubic ridge coefficient "crosses zero near λ ≈ 0.3"; "watch every coefficient shrink" at λ = 1, 5; stagewise "quadratic term stays at zero on this sample" | cubic coefficient crosses at **λ ≈ 0.126**; the quadratic coefficient stays ≈ 0.015 and rises slightly before decaying; the stagewise quadratic enters at **step 43** and ends at **0.15** (alphas ≈ (2.15, 0.15, −0.20) after 120 steps) | all three statements corrected with the actual values | test `regularization guide: stagewise path and ridge crossing`; ridge path computed from `(XᵀX + λI)⁻¹Xᵀy` |
| 6 | `src/content/algorithms/gradient-descent.en.ts` (exercises) | line-search answer contained "θ₁ ≈ (0.9900, −0.0001) — wait, compute θ₁ = …" | leftover drafting text; challenge answer on the `(κ−1)/(κ+1)` factor was garbled | answer rewritten cleanly; Kantorovich argument stated with `α = (r₁²+r₂²)/(λ₁r₁²+λ₂r₂²)` | test `cleans the line-search exercise text`; `exactLineSearch` test |

Checked and **left unchanged** (found correct): the simplex tableau captions in `optimization.en.ts`
(initial `x1 enters, s1 leaves` ratios 4, 6 → `x2 enters, s3 leaves` ratios 6, 3 → `s1 enters, s2 leaves`
ratios 4, 2 → optimal z = 36). The captions describe the pivot performed *on* each displayed tableau; each
caption, each tableau row and the kernel's `simplex()` step notes agree numerically (asserted in the test).

## High-priority topic coverage (batch 1)

| Topic | Where it lives | Status in this batch |
|---|---|---|
| Gradient descent | `optimization.en.ts`, `gradient-descent.en.ts`, `GradientDescentLab`, `GradientStory`, `gdStory.ts`, `foundations.ts` (`gdConstant`, `gdQuadratic`) | **Verified**: worked steps (0.6, 1.08), error factor 0.8, η* = 2/(L+μ), story start (2.4, 1.2), η = 0.3 first step (1.68, −0.24), loss 1.5264, stop at step 16 (‖∇L‖ < 0.01), divergence η = 0.9/0.51; `gdConstant` and `gdQuadratic` checked against closed form |
| Steepest descent with exact line search | `gradient-descent.en.ts` (ill-conditioned example), `foundations.ts` (`exactLineSearch`), `GradientDescentLab` | **Verified**: H = [[1.02, 0.98], [0.98, 1.02]] eigen 2 and 0.04, κ = 50, θ* = (−3, 6), f* = −5.31, α* = 0.500784, θ₁ = (−1.04163, 4.03849), g₁ = (0.07526, −0.08153), g₀ᵀg₁ = 0, f(θ₁) = −5.15634; diag(1, 100) exercise α* = 10001/1000001, θ₁ = (0.989999, −0.000099) |
| Newton's method | `gradient-descent.en.ts`; `GradientDescentLab` "Newton step" = exact line search along −g | **Verified as documented**: exact line search along −∇f equals the Newton step **on a quadratic** (α* = gᵀg / gᵀHg, θ − α*g = θ − H⁻¹g); the test checks one Newton step from (0, 5) lands on (−3, 6). No general Hessian-based Newton solver exists in the repo, and the guide/lab say so |
| Nelder–Mead | — | **Not present** anywhere in `src/` or `docs/` (grep for "Nelder" returns nothing). There is no implementation, lab or guide claim to verify; recorded here as a gap, not silently conflated with the LP simplex method. The LP simplex method (Bland's rule tableau) is a separate algorithm and is covered below |
| Linear programming / graphical method | `optimization.en.ts`, `lp.ts`, `SimplexLab.tsx` | **Verified**: product-mix corners (0,0), (4,0), (4,3), (2,6), (0,6) → z = 0, 12, 27, 36, 30; optimum (2, 6), z = 36, constraints 2 and 3 binding; two-phase example min 2x+3y s.t. x+y ≥ 4, x ≤ 3 → (3, 1), z = 9 |
| Simplex method (tableau) | `optimization.en.ts`, `lp.ts` (`simplex`), `SimplexLab.tsx` | **Verified**: tableau sequence and captions match; kernel `simplex` equals independent corner enumeration on 30 seeded 2-variable LPs; statuses for multiple optima, degeneracy, unbounded and infeasible cases checked; kernel correctly throws on a negative RHS (phase I is not implemented in the lab, only described in the guide) |
| Lagrange multipliers | `optimization.en.ts` | **Verified**: min x²+y² s.t. x+y = 2 → (1, 1), λ = 2, value 2; rectangle half-perimeter 10 → 5 × 5 = 25 |
| KKT conditions | `optimization.en.ts` | **Verified**: min (x−3)² s.t. x ≤ 1 → x = 1, μ = 4, stationarity 2(x−3)+μ = 0, μ ≥ 0, complementarity |
| Hessian classification | `optimization.en.ts`, `calculus.en.ts`, `vectors-matrices.en.ts` | **Verified**: f = x³−3x+y² at (1,0) min f = −2, at (−1,0) saddle f = 2; f = x²−4xy+y² eigen 6, −2 (saddle); f = x²+y²−xy eigen 1, 3 |
| Linear algebra | `linear-algebra.en.ts`, `vectors-matrices.en.ts`, `eigen.en.ts`, `foundations.ts` | **Verified**: 2×2 and 3×3 systems, projection of (3,4) onto (1,1) = (3.5,3.5) with residual (−0.5,0.5), A⁻¹ for [[1,2],[3,4]], covariance [[1, 1.5],[1.5, 7/3]], eigen 3/1, SVD rank-1 error 1, power iteration exercise (x₂ = (5,4)/√41, Rayleigh 122/41), `inverse`, `jacobiEigen` (analytic 3×3 spectrum 2±√2, 2), `powerIteration` |
| Calculus | `calculus.en.ts` | **Verified**: ∇(x²+3xy) at (1,2) = (8,3), directional derivative along (0.6,0.8) = 7.2, chain rule L = (wx−y)² → −4, Jacobian of (xy, x+y) at (2,3) = [[3,2],[1,1]], finite-difference agreement |
| Probability & statistics | `probability.en.ts`, `statistics.en.ts`, `bayes.en.ts`, `foundations.ts` | **Verified**: 8-observation t interval (5 ± 2.364624 × 0.755929 = (3.2126, 6.7874)), z = 2 two-sided p = 0.0455, die variance 35/12 and CLT tail 0.0395, regression slope 0.6 / intercept 2.2 / R² 0.6, screening PPV 0.1538 at sensitivity 90%, FPR 5%, prevalence 1% and 0.0188 after a positive then a negative, `F05` table values, `betainc` |
| Core ML algorithms | `knn`, `naive-bayes`, `linear-regression`, `logistic-regression`, `svm`, `decision-trees`, `random-forests`, `k-means`, `pca`, `manifold-learning`, `loss-functions`, `regularization` guides + `ml/*` | **Verified**: NB scores −3.531025 / −8.849171, posterior 0.995122; OLS 1.9x, MSE 0.175; logistic step β₁ = 0.25, loss 0.650008; k-means checkpoints 168.000001 → 67.990001 → 43.998001 → 6.666001 (kernel `kmStep` moves and reassigns together, so it reports the post-reassignment value); decision-tree Gini 0.2 at x ≤ 3.5 and threshold 3.5 chosen; SVM w = (0.5, 0.5), b = 0, margin 2.828427, primal = dual = 0.25, `svmFit` agrees; PCA covariance eigen 6 and 2/3, 90% explained, reconstruction 2/3; lab identity `reconstruct(p,1).mse = (n−1)/n (λ₂+λ₃)`; backprop gradients equal central finite differences for sigmoid/tanh/relu and linear/sigmoid output; `treeFit`, `forestVote` identities; `forwardStagewise` path |

## Planet-by-planet accuracy record (batch 1 only)

Columns: **Planet** · **Area reviewed** · **Status** · **Corrections in this batch** · **Independent verification** · **Unresolved / not yet verified**.

| Planet | Area reviewed | Status | Corrections in this batch | Independent verification | Unresolved / not yet verified |
|---|---|---|---|---|---|
| `optimization` | LP graphical, simplex tableau, two-phase, Lagrange, KKT, Hessian, GD example | reviewed (batch 1) | none (simplex captions confirmed correct) | simplex vs corner enumeration (30 random LPs), tableau rows vs kernel, statuses, Lagrange/KKT conditions, GD steps | Nelder–Mead absent; Big-M / two-phase not implemented in a kernel or lab (guide example verified by corners) |
| `gradient-descent` | GD, steepest descent, Newton on quadratics, momentum/rate table, exercises | reviewed (batch 1) | exercise answer artifact removed; Kantorovich answer clarified | closed-form quadratic path, exact line search, Newton step, GradientStory path/stop/divergence, GradientDescentLab eigen values and κ | momentum/Nesterov and L-BFGS are discussed only as text (no kernel to test); convergence-rate proofs are literature results not machine-checked |
| `linear-algebra` | systems, projection, eigen/SVD, rank, conditioning, exercises | reviewed (batch 1) | none | `inverse` (A·A⁻¹ = I, solve A x = b), analytic eigenpairs, projection residual | no 3D visual-vector check in this batch |
| `vectors-matrices` | matrix products, inverse, projection, norms, angle, covariance, quadratic form | reviewed (batch 1) | none | all worked numbers recomputed; Jacobi eigen on the saddle Hessian | unit-ball chart data not pixel-checked |
| `eigen` | 2×2 eigen, covariance example, power iteration, Rayleigh quotient | reviewed (batch 1) | none | analytic eigen 3/1, `powerIteration` on [[2,1],[1,2]], Rayleigh 122/41 | Jacobi code in guide is pseudo-code; no line-by-line claim |
| `calculus` | derivatives, gradient, directional, Hessian, Jacobian, chain rule, backprop | reviewed (batch 1) | none | finite differences for gradient/Hessian/Jacobian; worked values | descent-lemma proof is text only |
| `probability` | axioms, Bayes, distributions, CLT, Markov/Chebyshev, KL | reviewed (batch 1) | none | screening PPV, die moments/CLT tail, indicator covariance | simulation labs not statistically re-run in this batch |
| `statistics` | t interval, z-test, regression inference, MLE, CI interpretation | reviewed (batch 1) | none | t interval, F/t critical values, regression sums, CLT tail | assumption-checking guidance is qualitative |
| `distance` | Minkowski family, cosine/Pearson, Mahalanobis, curse of dimensionality | reviewed (batch 1) | exercise cosine 0.078 → 0.110; correlation-distance wording | p-crossing root 1.34167, exercise values, triangle counterexample, Mahalanobis, `minkowski`/`cosine`/`tanimoto` | p-sweep chart data checked at points, not pixel by pixel; lab triangle check only tests ‖A‖+‖B‖ |
| `loss-functions` | squared/absolute/Huber, classification losses, robust location, GD step | reviewed (batch 1) | Huber outlier-shift statement corrected | BCE 0.126928, squared 0.014212, Huber optimum at 3, mean 22, MSE 1522/1883, GD step −9.5/−28.5 → (0.475, 1.425), MSE 0.9646875, OLS 1.9x MSE 0.175; `mseGrad`/`logLossGrad` vs finite differences | no test of the LossLab traced-GD UI path |
| `regularization` | ridge/lasso, forward stagewise, cubic lab path | reviewed (batch 1) | ridge zero crossing λ ≈ 0.13; quadratic coefficient not monotone; stagewise quadratic enters at step 43 with final 0.15 | ridge path from normal equations, stagewise kernel path, Gram condition 26.01 | elastic net and Bayes-prior remarks are text only |
| `linear-regression` | OLS derivation, multiple regression, inference, GD, evaluation | reviewed (batch 1) | none | worked OLS (a = 0.8, b = 1.5, RSS 1.80), second dataset (a = 1.9, b = 0, R² = 0.962667), GD step (1.425, 0.475) via `gdFit`/`mse` | no line-by-line check of the 60-point lab data split (deterministic split verified in `regression.ts` tests elsewhere) |
| `logistic-regression` | logit, cross-entropy, gradient, worked steps | reviewed (batch 1) | none | p = 0.622459, loss 0.474077; one step β₁ = 0.25, new loss 0.650008 | no test of threshold-selection UI |
| `k-means` | objective, proof, five-number example, limits | reviewed (batch 1) | none | J checkpoints 168.000001 / 67.990001 / 43.998001 / 6.666001; `kmStep` sequence and convergence | k-means++ not implemented (guide says so) |
| `svm` | margins, dual, KKT, kernels, SMO, three-point example | reviewed (batch 1) | none | w = (0.5, 0.5), b = 0, width 2.828427, primal = dual = 0.25; `svmFit` linear solution on the same points | SMO maximal-violating-pair heuristic is documented, not proven optimal in the guide |
| `naive-bayes` | Bayes rule, independence, log-space, Gaussian example, smoothing | reviewed (batch 1) | none | scores −3.531025 / −8.849171, posterior 0.995122; Laplace 4/15; priors example | no multinomial/ Bernoulli kernel exists to test |
| `decision-trees` | Gini/entropy, split comparison, threshold example | reviewed (batch 1) | none | Gini 0.5 → 0.2 at 3.5 vs 0.375 at 4.5; entropy gain 0.548795; `treeFit` picks 3.5 and predicts correctly | pruning/importance are text only (guide says not implemented) |
| `random-forests` | variance identity, bootstrap probability, votes | reviewed (batch 1) | none | 0.8⁵ = 0.32768, ρσ² + (1−ρ)σ²/B = 0.37, vote fractions 0.6/0.5; `forestVote` tie rule documented | out-of-bag estimation not implemented |
| `pca` | covariance, eigen, reconstruction, worked example, lab identity | reviewed (batch 1) | none | covariance eigen 6 and 2/3, 90% explained, reconstruction 2/3; `pca3` + `reconstruct` identity for a seeded 80-point cloud; eigen residual | projection animation not visually re-checked in this batch |
| `manifold-learning` | MDS double centring, Isomap geodesic, LLE weights | reviewed (batch 1) | none | MDS eigenvalue 42/9; Isomap 4 chords 3.061467 vs arc π; LLE weights 2/3, 1/3 | methods are not implemented (guide states this) |
| `knn` | metric example, Cover–Hart, weighted vote, subcube | reviewed (earlier pass; re-used) | none | L1/L2/L∞ example, Cover–Hart bounds, `knnStory` ranking/vote | no new batch-1 test added |
| `bayes` | prior odds, LR±, Beta-Binomial, normal-normal | reviewed (earlier pass; re-used) | none | PPV 0.1538, positive-then-negative 0.0188, Beta updates | no new batch-1 test added |
| all other planets (78) | — | **not yet reviewed in this audit** | — | — | data-science guides and `dataprep.ts`/`prep.ts`, FMCG (`fmcg.ts`), predictive maintenance (`predictive.ts`), application guides, Python guides, assessment guides, short placeholder guides, remaining labs and stories, 2D canvas weather maths |

## Known gaps and honest limitations

1. **Nelder–Mead is absent.** No implementation, lab, story or guide in the repository mentions it. The
   earlier project brief listed it as a high-priority optimisation method; this audit records the gap
   explicitly. Nothing was renamed or mapped onto LP simplex.
2. **Two-phase / Big-M** exist only as a worked example in `optimization.en.ts`; `lp.ts` implements
   `{Ax ≤ b, x ≥ 0}` with `b ≥ 0` only and throws on negative right-hand sides. The worked example was
   verified independently by corner enumeration, not by running a phase-I solver.
3. **Newton's method** appears only as "steepest descent with exact line search equals the Newton step on a
   quadratic" in `GradientDescentLab` and the guide. There is no general Hessian-based Newton iteration to test.
4. **Visual math**: chart *data* that is generated by closed-form functions (p-sweep, stagewise path,
   ridge path, gradient story path) was verified numerically; actual rendered pixels were not inspected in
   this batch.
5. **Coverage is partial by design.** 20 planets received a substantive check in batch 1 (plus 2 re-used
   from an earlier pass, 22 total); the remaining 78 planets, the data-science kernels (`datasci.ts` partly
   checked in an earlier pass, `dataprep.ts`, `prep.ts`), `fmcg.ts`, `predictive.ts` and all
   assessment/applied guides are still open. This file will be extended batch by batch; no planet is marked "verified" without its row.
6. **Proofs and literature results** (descent lemma, Kantorovich inequality, Cover–Hart, Stone's theorem,
   Gauss–Markov) are checked for statement consistency with the worked examples, not formalised in a proof
   assistant.

## Proposed next batches (Track A)

- Batch 2: data-science guides (`acquisition`, `scraping`, `representation`, `exploration`, `wrangling`,
  `missing-values`, `outliers`, `feature-engineering`) against `datasci.ts`, `dataprep.ts`, `prep.ts`.
- Batch 3: applied guides (`fmcg-demand`, `predictive-maintenance`, `house-price`, `churn`, `threshold`,
  `learning-rate`, simulations) against `fmcg.ts`, `predictive.ts`, `evaluation.ts`, `apps*.ts`.
- Batch 4: simulation/lab stories (`NeuralStory`, `PcaStory`, `KnnStory`, `GradientStory`) and visual-math
  data for every chart, plus the remaining mathematics labs.
- Batch 5: Python/assessment guides and the 20+ short placeholder guides (content depth review, not only
  arithmetic).

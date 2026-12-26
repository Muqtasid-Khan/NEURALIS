# Viva notes — implemented code only

Prepared 26 December 2026 for NOESITARA at base commit `1280051c` plus the small review fixes and the Batch 11 integration (planets 48–56). These notes describe what is in the repository, not what is planned for later planets. If a claim is not in the code, do not make it in the viva.

## 1. One-minute orientation

- NOESITARA is an English-language machine-learning learning universe: 10 galaxies and 97 planned planets.
- 56 planets currently have an English guide; all 56 are marked `partial`; none is academically verified. 49 planets have an interactive lab (40 pre-Batch-11 labs plus 9 lazy-loaded Batch 11 `ExploreLab` labs). Planets 57–97 (41 planets) have no guide yet.
- The stack is React 18, TypeScript, Vite 5, Three.js/React Three Fiber/Drei for the 3D universe, KaTeX for mathematics, and Vitest for tests. The ML kernels are written from scratch in TypeScript; no ML library is used for the labs.
- The learning content is lazy-loaded through `src/content/registry.ts`. In `src/pages/labs.ts`, the nine Batch 11 `ExploreLab` labs are lazy-loaded; the existing 40 lab entries remain static imports, which is a known bundle-size limitation.

## 2. Implemented algorithms and where to find them

| Topic | Code | What the code actually does | Data and validation in the lab | Honest limitations |
|---|---|---|---|---|
| k-Nearest Neighbours | `src/ml/core.ts` (`knnPredict`), `src/pages/KnnLab.tsx` | Sorts training points by squared Euclidean distance, takes the first `k`, and returns the majority class. A two-class vote tie goes to the class of the nearest selected neighbour. | Seeded two-moons data (`moons`), 70/30 train/test split (`split`), train/test accuracy, and a test-accuracy sweep over `k`. | No Manhattan option, distance weighting, feature scaling, or validation split in the lab. `k` must satisfy `1 <= k <= n`. |
| k-Means | `src/ml/core.ts` (`kmInit`, `kmStep`), `src/pages/KMeansLab.tsx` | Lloyd's algorithm: assign each point to the nearest centroid, move each centroid to its cluster mean, repeat. Empty clusters keep their old centroid. Inertia is the sum of squared distances to assigned centroids. | Seeded Gaussian blobs; controls for `k`, initialisation seed and spread; Step, Run to end and Reset. | No k-means++, silhouette score, automatic choice of `k`, or validation metric. Different seeds can reach different local minima. |
| Linear Regression | `src/ml/more.ts` (`olsFit`, `gdFit`, `mse`, `r2`), `src/ml/regression.ts`, `src/pages/Labs2.tsx` (`LinRegLab`) | Closed-form simple OLS (`a = Sxy/Sxx`, `b = ybar - a*xbar`) and batch gradient descent on MSE from zero coefficients. | Seeded synthetic line `y = 2x + 1 + noise`, 60 points split 60/20/20 into train/validation/test (`split3`); both models fitted on training only; OLS reference and GD trajectory; training, validation and final test MSE/R² reported separately. | Learning rate and step controls are manual rather than cross-validated. Test data are not used to fit coefficients or select settings; divergence is detected and displayed. |
| Logistic Regression | `src/ml/more.ts` (`logFit`, `sigmoid`, `logLoss`), `src/ml/evaluation.ts`, `src/pages/Labs2.tsx` (`LogRegLab`) | Batch gradient descent on binary cross-entropy with a stable sigmoid and log-loss. Coefficients start at zero. | Seeded two-blob data split 60/20/20 into train/validation/test (`split3`); fit on training only; controls for learning rate, epochs, threshold, class gap and seed; validation metrics follow the threshold slider; test accuracy, precision and recall are reported at the validation-selected threshold, plus training log-loss. | Unregularised and binary only. Threshold selection searches a fixed grid (0.05–0.95) for validation accuracy; it is not cross-validated, and the slider does not change the final test metrics. |
| Gaussian Naive Bayes | `src/ml/more.ts` (`nbFit`, `nbLogJoint`, `nbPosterior`), `src/pages/Labs2.tsx` (`NaiveBayesLab`) | Estimates class priors, per-class means and population variances (with `1e-6` added), evaluates Gaussian log-joint scores and normalises with log-sum-exp. | Seeded two-blob data, 70/30 split; controls for separation, spread, seed and query coordinates; class-wise table and held-out accuracy. | Gaussian likelihood only. The lab does not expose class priors, smoothing or other Naive Bayes variants. |
| Support Vector Machines | `src/ml/svm.ts` (`svmFit`, `kernel`, `scores`, `svmData`, `selectKernel`, `svmEvaluation`), `src/pages/SvmLab.tsx` | Soft-margin dual solved by SMO with a maximal-violating-pair step, `0 <= alpha <= C`, linear/polynomial/RBF kernels. Bias is averaged over free support vectors, or taken from the KKT gap midpoint when none are free. | Seeded blobs or circles, 100 points split 60/20/20 into train/validation/test (`split3`); controls for C, gamma, viewed kernel, noise, seed, rotation and zoom; candidate kernels are fitted on training only and ranked by validation accuracy (ties linear, poly, rbf); support vectors, margin, train/validation metrics for the viewed kernel, final test metrics for the validation-selected kernel, a 3D decision surface and a validation comparison. | C and gamma are explored interactively, not cross-validated. The final test metrics depend only on the validation-selected kernel, not the viewed kernel. The lab does not scale features, and outputs are decision values, not calibrated probabilities. |
| Decision Tree and Random Forest | `src/ml/more.ts` (`treeFit`, `treePredict`, `forestFit`, `forestVote`), `src/pages/Labs2.tsx` (`TreeLab`), `src/pages/ForestLab.tsx` | CART-style binary splits chosen by weighted Gini impurity; depth-limited recursion. Random forest draws bootstrap rows and considers one random feature per split, then votes. | Seeded two-moons data; tree depth/noise/seed controls; forest comparison with a single tree. | Tree and forest labs are not part of this review's academic sign-off. Random forest is binary, uses one feature per split, and has no out-of-bag score or feature importance. |
| PCA (2D and 3D) | `src/ml/more.ts` (`pca2`), `src/ml/pca3.ts` (`pca3`, `eigenSym3`, `reconstruct`, `cloud`), `src/components/labs/PcaLab3D.tsx` | 2D closed-form covariance eigenproblem. 3D sample covariance, Jacobi rotations for a symmetric 3×3 matrix, explained-variance ratios, scores, projection and reconstruction. | Seeded synthetic 3D cloud; controls for sample size, shared correlation, noise, retained components, rotation, tilt and zoom; stepped centring → axes → projection → reconstruction; covariance and eigenpair tables. | No feature standardisation in the lab (the data are in the same units). `pca3` lacks a guard for `n < 2`; the lab enforces `n >= 20`, so this is not reachable from the UI. |
| Data science kernels | `src/ml/datasci.ts`, `src/ml/dataprep.ts`, `src/ml/prep.ts` | CSV parsing, robots.txt rules, URL/HTML extraction, encodings, sparse CSR, tensor strides, quantiles/histograms/KDE/ECDF; reshaping and joins; missing-value methods and EM; outlier methods; Box-Cox/Yeo-Johnson, target encoding, binning; scalers, splits and a leakage-free preprocessing pipeline. | Synthetic tables and seeded samples; batch 8 labs compare strategies and show leakage experiments. | These are teaching kernels on synthetic data, not production data pipelines. They are covered by existing numeric tests. |
| Student Performance Predictor | `src/ml/studentExplain.ts`, `src/components/labs/StudentExplainLab.tsx` | Fits OLS on 90 synthetic training students, evaluates on 30 test students, reports MAE/MSE/RMSE/R², breaks a prediction into contributions, and compares two editable profiles. | 90/30 train/test split; Profile A vs Profile B what-if; actual-vs-predicted and residual plots; train/test metric table. | Linear model by construction; three features; 30 test students; predictions outside the slider ranges are unreliable. The lab says it must not be used to judge real students. |
| Other application labs | `src/ml/apps.ts`, `apps2.ts`, `apps3.ts`, `src/pages/AppLabs*.tsx`, `src/components/labs/SegmentStudio.tsx` | Customer segmentation, house price, text classifier, evaluation workbench, churn, dimensionality-reduction studio, face demo and related kernels. | Synthetic or hand-written demonstration data; some labs are reserved for other sessions. | Do not claim real-world datasets or validated predictive performance for these demonstrations. |

## 3. Data

- Core algorithm labs use **synthetic, seeded data generated in the browser**: `moons`, `blobs`, `svmData`, `cloud`, and seeded normal samples. The labs state this in their notes.
- The 3D universe and planet visuals are procedural/Three.js; they are not ML results.
- Batch 8 data-science labs use fixed synthetic tables and seeded generators so that displayed numbers are reproducible. They are not real survey, clinical or financial data.
- The application labs use small synthetic or hand-written examples. Some references in the guides are still unchecked.

## 4. Validation and leakage

- `split(data, testFrac, seed)` in `src/ml/core.ts` shuffles row indices with a seeded generator and returns train/test sets. It is used by the kNN, Naive Bayes and tree/forest labs; the logistic regression, classification simulator, SVM and linear regression labs use `split3` from `src/ml/evaluation.ts` for train/validation/test splits.
- Metrics shown in those labs are computed from the predictions, not hard-coded.
- The **Preprocessing Lab** (`src/ml/prep.ts`, `src/components/labs/PreprocessingLab.tsx`) fits imputation and scaling on training rows only by default, and includes a deliberate fit-on-all-rows comparison plus leakage experiments for feature selection, target encoding, scaling and imputation. This is the clearest place to demonstrate leakage-safe preprocessing.
- **Feature Engineering** includes 5-fold cross-validated R² comparisons for polynomial degree and engineered feature sets.
- Limitations to state honestly:
  - The Linear Regression lab fits on the training split only and reports training, validation and final test MSE/R², but its learning-rate and step controls are manual rather than cross-validated.
  - The Logistic Regression and Classification Simulator labs select the threshold on a validation split and report test metrics only at that fixed threshold; the threshold slider explores validation data, not the test set.
  - The SVM lab selects the kernel by validation accuracy and reports final test metrics only for the validation-selected kernel; C and gamma are still explored interactively rather than cross-validated.
  - Most core labs use a single train/test split, not repeated cross-validation.
  - The Logistic Regression, Classification Simulator, SVM and Linear Regression labs use separate validation splits; other core labs still use a single train/test split.

## 5. What-if and model comparison already present

These are useful to show judges, but they are **existing lab features**, not the pending What-If & Model Comparison Galaxy (planets 64–74, no guides yet):

- **Student Performance Predictor:** two editable student profiles, contribution bars, exact prediction breakdown, train/test metric table, actual-vs-predicted and residual plots.
- **PCA 3D lab:** "What if?" presets ("Features move together", "No shared factor", "Very noisy sensors") and live explained-variance/reconstruction changes.
- **SVM lab:** kernel selection by validation accuracy (linear/poly/RBF) with deterministic tie-break, C and gamma controls, support-vector count, margin, final test metrics for the selected kernel and 3D decision surface.
- **kNN lab:** test-accuracy sweep across `k` on the same split.
- **Logistic Regression lab:** threshold slider exploring validation accuracy/precision/recall, with test metrics fixed at the validation-selected threshold.
- **Linear Regression lab:** OLS reference versus gradient descent under noise, learning rate and step controls, with training, validation and final test MSE/R² reported separately.
- **Scaling / Encoding / Preprocessing labs:** compare preprocessing strategies and show leakage effects.
- **Feature Engineering lab:** cross-validated comparisons of transformations and feature sets.

## 6. Likely viva questions and code-grounded answers

**Q: Why is kNN called lazy?**
A: `knnPredict` stores no fitted coefficient vector; it keeps the training data and computes distances to all training points at prediction time.

**Q: How does your kNN break a vote tie?**
A: `knnPredict` sorts neighbours by squared distance and counts votes. The first class to reach the highest vote count in that sorted order wins, so a two-class tie goes to the class of the nearest neighbour. There is a test for `[1]` and `[-1]` at query `0`.

**Q: Why squared Euclidean distance in the kNN lab?**
A: It produces the same ranking as Euclidean distance because the square root is increasing, and it avoids repeated square roots. The lab notes that it does not offer Manhattan distance or distance weighting.

**Q: What guarantees that k-Means does not increase inertia?**
A: With centroids fixed, assigning each point to the nearest centroid cannot increase its squared distance. With assignments fixed, the mean minimises the sum of squared distances; the guide gives the identity `Σ||x_i − c||² = Σ||x_i − xbar||² + m||xbar − c||²`. `kmStep` implements exactly these two steps.

**Q: Does k-Means guarantee the global optimum?**
A: No. `kmInit` picks distinct observations using a seed; different initialisations can reach different local minima. The lab's seed control and inertia display make this visible. It does not implement k-means++.

**Q: Derive the logistic regression gradient.**
A: With `p_i = σ(z_i)`, `σ'(z) = σ(z)(1 − σ(z))`, and `J = −(1/n) Σ[y_i log p_i + (1−y_i) log(1−p_i)]`, the chain rule gives `∂J/∂z_i = p_i − y_i`. Therefore `∂J/∂β_j = (1/n) Σ(p_i − y_i)x_ij`, which is the update in `logFit`.

**Q: Why is log-sum-exp used in Naive Bayes?**
A: Multiplying many small likelihoods underflows. `nbLogJoint` works with log priors and log densities; `nbPosterior` subtracts the maximum log score before exponentiating and normalising, which avoids overflow/underflow.

**Q: What Naive Bayes variant does the lab use?**
A: Gaussian Naive Bayes, with per-class means and population variances, on two synthetic features. The lab does not expose priors or smoothing; those are covered by the guide's worked examples and table.

**Q: Explain the SVM dual and SMO.**
A: The soft-margin primal is `min ½||w||² + C Σξ_i` subject to `y_i(w·φ(x_i)+b) ≥ 1 − ξ_i`, `ξ_i ≥ 0`. Eliminating `w`, `b` and the slacks gives the dual `max Σα_i − ½ΣΣ α_iα_j y_i y_j K(x_i,x_j)` with `0 ≤ α_i ≤ C` and `Σα_i y_i = 0`. `svmFit` keeps the gradient `G` of the dual, picks the maximal violating pair, updates two multipliers along the constraint direction, clips to `[0, C]`, and stops when the KKT gap is below `tol` or `maxIter` is reached.

**Q: Why does the SVM lab not output probabilities?**
A: The solver returns decision values `f(x)` and a sign prediction. There is no Platt scaling or probability calibration in `svm.ts`.

**Q: What does PCA actually optimise?**
A: The variance of a projection onto a unit vector `v` is `vᵀΣv`. Maximising it subject to `vᵀv = 1` gives `Σv = λv`, so the leading eigenvector is the first principal component. `pca3` computes the sample covariance with `n − 1`, solves it by Jacobi rotations, and orders eigenpairs by decreasing eigenvalue.

**Q: Why does the PCA lab report `(n−1)/n × discarded eigenvalues` as MSE?**
A: `pca3` estimates the covariance with `n − 1` in the denominator, so the reconstruction sum of squares equals `(n − 1) × Σ_{j>m} λ_j`. `reconstruct` divides that sum by `n`, giving `(n−1)/n × Σ_{j>m} λ_j`. The test `src/ml/pca3.test.ts` checks this identity.

**Q: How do you avoid data leakage?**
A: Split first, then fit every preprocessing step on training data only and apply the stored transformation to validation/test data. `PreprocessingLab` does this by default and includes a toggle/experiments that deliberately fit on all rows to show the optimistic bias. The guides also warn against tuning on the test set. The Logistic Regression and Classification Simulator labs select the threshold on validation data and keep test metrics fixed at that threshold. The SVM lab fits each candidate kernel on training data only, selects the kernel by validation accuracy with a deterministic tie-break, and reports final test metrics only for that selected kernel; C and gamma are still interactive controls rather than cross-validated. The Linear Regression lab fits OLS and gradient descent on the training split only and reports training, validation and final test MSE/R² separately; its learning-rate and step controls remain manual.

**Q: What is the difference between a confidence interval and a prediction interval?**
A: In the Linear Regression guide, the confidence interval concerns uncertainty in the estimated conditional mean; the prediction interval is wider because it also includes individual response variation. This is a guide explanation; the current linear regression lab does not compute intervals.

**Q: What is not finished?**
A: 56 of 97 planets have guides, all 56 are `partial`, and 0 are academically verified. 41 planets (57–97) have no guide. Batch 11 added nine very concise guides (48–56) that still need major expansion and academic review. Many guides are below the project's academic depth thresholds; only 13 pass all current numeric structural thresholds. The labs are mostly synthetic demonstrations, not validated real-world applications. No Python execution lab, model-comparison workbench, real-phone pass, screen-reader pass or full keyboard audit is implemented or verified here.

## 7. Claims to avoid in the viva

- Do not say a guide is "complete" or "academically verified"; the registry marks all 56 as `partial`.
- Do not say the labs use real datasets or achieve real-world accuracy.
- Do not say the project implements the What-If, Model Comparison or Python galaxies; those planets are still pending.
- Do not say all labs are lazy-loaded; only the nine Batch 11 `ExploreLab` labs are lazy-loaded, while the existing 40 entries in `src/pages/labs.ts` are static imports.
- Do not say all references were checked; they were not verified in this review.
- Do not say the production build passed on this machine; `tsc --noEmit` passed, but the Vite build could not complete because esbuild ran out of memory in this environment.

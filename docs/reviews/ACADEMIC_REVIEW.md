# Academic review — planets 1–47 (focused pass)

Date: 26 December 2026
Base: `main` at `1280051c` (fresh clone of `https://github.com/Muqtasid-Khan/NEURALIS`).
Working branch: `improve/deepseek-safe-qa`.
Scope: independent verification of the high-traffic guides and their kernels/labs, plus a code-reading pass over the remaining registered guides. No guide status was changed; all 47 guides remain `partial`. This is not the full academic review required to mark a guide complete.

Post-integration count note (26 December 2026): after Batch 11 integration the registry contains 56 guides (all `partial`) and 49 labs. This review covers only planets 1–47; the nine Batch 11 guides (planets 48–56) are very concise and were not academically reviewed here.

## 1. Method

1. Read the guide, its numerical kernel and its lab component for kNN, Naive Bayes, Linear Regression, Logistic Regression, SVM, k-Means and PCA.
2. Recomputed every worked example in those seven guides independently (hand algebra and Node/vite-node scripts), including the chart series where a formula was stated.
3. Ran the existing numeric tests and added focused regression tests in:
   - `src/content/academic-review.test.ts`
   - `src/ml/review.test.ts`
4. Spot-read the remaining short guides (planets 20–25, 44–47, random forests, manifold learning) and sampled chart data from all 47 guides. Charts were checked for stated formulas, not merely for finite coordinates.
5. Did not open or verify reference URLs/DOIs in this pass. References below are marked unchecked, not confirmed.

## 2. Verdict by reviewed planet

| Planet | Guide arithmetic | Kernel / lab code reading | Changes made | Remaining concern |
|---|---|---|---|---|
| 1. kNN | Worked examples and Cover–Hart/Stone statements agree with the stated assumptions. | `knnPredict` tie rule sends a two-class tie to the nearest neighbour's class; seed/split reproduce. | Fixed Euclidean chart values to √2·a; clarified which experiments the embedded lab actually supports. | `knnPredict` does not reject non-finite features (F7). |
| 2. Naive Bayes | Gaussian worked example, prior example, smoothing table and exercises recompute correctly. | `nbFit` uses population variance plus 1e-6, matching the guide's note; `nbPosterior` is stable. | Fixed both additive-smoothing chart series and their caption; described the embedded lab accurately (Gaussian only, no prior/smoothing controls). | Only 2 charts, so `isComplete` is false; status stays `partial`. |
| 3. Linear Regression | OLS examples, gradient step, VIF, Gauss–Markov wording and exercises recompute correctly. | `olsFit`, `gdFit`, `mse`, `r2` match the stated formulas; divergence detection in the lab works. | F10 fix: deterministic 60/20/20 train/validation/test split via `split3`; OLS and gradient descent are fitted on training only and the lab reports training, validation and final test MSE/R² separately. | Learning rate and step controls remain manual rather than cross-validated; no automatic selection uses test data. |
| 4. Logistic Regression | Both worked examples, cross-entropy gradient and threshold statements are correct. | `sigmoid` is branch-stable; `logFit` matches the two-point gradient step. | Corrected the false claim that the lab threshold is fixed at 0.5; mentioned the threshold slider. F8 fix: train/validation/test split, validation-only threshold selection, fixed test metrics at the selected threshold. | None for the threshold protocol; the lab remains unregularised and binary. |
| 5. SVM | Three-point hard-margin example, primal/dual values (both 0.25), margin 2√2 and KKT statements recompute correctly. | SMO passes the worked example; overlapping RBF and `maxIter = 0` cases are finite and reproducible. | F9 fix: each candidate kernel is fitted on training data only and selected by validation accuracy with deterministic tie-break (linear, poly, rbf); final test metrics are reported only for the selected kernel and are independent of the viewed kernel. | C and gamma remain interactive controls rather than being cross-validated; outputs are decision values, not calibrated probabilities. |
| 6. k-Means | Five-number worked example: 168.000001 → 67.990001 → 43.998001 → 6.666001, converged after the next assignment. | `kmInit` picks distinct observations; `kmStep` keeps empty-cluster centroids; inertia is non-increasing. | None. | No k-means++, silhouette or automatic k; the guide and lab already say so. |
| 7. PCA | Four-point example: covariance eigenvalues 6 and 2/3, ratio 0.9, reconstruction error 2/3. | `pca3` sample covariance and population MSE match the lab's `(n−1)/n × discarded eigenvalues` note; `eigenSym3` residuals below 3e-13 on seeded PSD matrices. | None. | `pca3` with one row returns NaN (F6); not reachable from the lab, which enforces n ≥ 20. |

## 3. Findings

Severity reflects impact on a learner or on the rubric; "fixed" means changed on this branch.

### F1 — Naive Bayes smoothing chart plotted wrong probabilities (medium; fixed)

- File: `src/content/algorithms/naive-bayes.en.ts`, `smoothingSeries` and chart at the additive-smoothing section.
- Problem: the x-axis is "Observed successes out of 3 trials". For `k = 0, 1, 2, 3`:
  - no smoothing is `k/3 = 0, 1/3, 2/3, 1`;
  - Laplace (`α = 1`) is `(k+1)/(3+2) = 0.2, 0.4, 0.6, 0.8`.
- Evidence: the old series were `[0, 0], [1, 0], [2, 0.5], [3, 1]` and `[0, 0.2], [1, 0.333], [2, 0.5], [3, 0.667]`. Only the endpoints of the first series and the first point of the second were correct. The caption itself stated `(count + 1)/(3 + 2)`, so the chart contradicted its own caption.
- Fix: both series now use the formulas above; the caption lists the values.
- Guard: `src/content/academic-review.test.ts`.

### F2 — kNN distance chart understated Euclidean distance (low–medium; fixed)

- File: `src/content/algorithms/knn.en.ts`, `distanceCurve` and its chart.
- Problem: for the difference pattern `(a, a)`, Euclidean distance is `√(a² + a²) = √2·a` and Manhattan is `2a`. The Euclidean series was `(a, a)` and Manhattan was `(a, 2a)`.
- Evidence: at `a = 1` the old chart plotted 1 for Euclidean and 2 for Manhattan, while the caption stated `√2 a` and `2a`. The old caption called this a "simplified proportional display", but the y-axis is labelled "Distance".
- Fix: Euclidean points are now `√2·a` for `a = 0..4`; the caption states the values are illustrative and no longer claims a simplified scale.
- Guard: `src/content/academic-review.test.ts`.

### F3 — Logistic Regression guide misdescribed the lab threshold (low; fixed)

- File: `src/content/algorithms/logistic-regression.en.ts`, chapter `deeper` and lab paragraph.
- Problem: the guide said "The laboratory ... uses threshold 0.5", but `src/pages/Labs2.tsx` exposes a threshold slider from 0.05 to 0.95.
- Fix: the guide now says the slider defaults to 0.5 and can be moved for exploration, with the validation-data warning.
- Guard: `src/content/academic-review.test.ts`.

### F4 — Naive Bayes guide experiments did not match the embedded lab (medium; fixed as documentation)

- Files: `src/content/algorithms/naive-bayes.en.ts` lab chapter; `src/pages/Labs2.tsx` `NaiveBayesLab`.
- Problem: the guide asked visitors to change class priors and smoothing `α` in the lab. The lab only exposes class separation, spread, seed and query coordinates; it is Gaussian NB and has no prior or smoothing control.
- Fix: the guide now states exactly what the lab exposes and keeps prior/smoothing calculations as worked-example or pencil-and-paper exercises. No lab functionality was added.
- Note: this was a guide–implementation mismatch, not a mathematical error.

### F5 — kNN guide experiments did not match the embedded lab (low–medium; fixed as documentation)

- Files: `src/content/algorithms/knn.en.ts` lab chapter; `src/pages/KnnLab.tsx`.
- Problem: the guide asked visitors to compare Euclidean and Manhattan distances and enable distance weighting in the lab, while `KnnLab` exposes only k, noise, sample size and seed and uses squared Euclidean distance with uniform voting. The guide already had a note saying the lab lacked these options, so the experiment list contradicted it.
- Fix: the guide now says those two experiments are hand calculations or extensions; the held-out wording matches the lab's test split (there is no separate validation split).
- Note: no lab functionality was added.

### F6 — `pca3` returns NaN for a single observation (low; not fixed)

- File: `src/ml/pca3.ts`, `pca3` (line 31).
- Evidence: `pca3([[1,2,3]])` produces `values`, `ratio` and `reconstruct(...).mse` containing `NaN`, because the sample covariance divides by `n − 1 = 0`. `pca2` already guards `n < 2`; `pca3` does not.
- Impact: not reachable from `PcaLab3D`, whose sample-size slider starts at 20. It is a public kernel function, so future callers could hit it.
- Proposed fix (not applied; shared lab kernel): add `if (X.length < 2 || X.some(r => r.length !== 3 || !r.every(Number.isFinite))) throw new RangeError(...)` at the top of `pca3`, and validate `k` in `reconstruct`.
- Why not fixed: `src/ml/pca3.ts` is shared lab code and is on the safe-side read-only list; the owner should approve touching it.

### F7 — `knnPredict` silently accepts non-finite features (low; not fixed)

- File: `src/ml/core.ts`, `knnPredict` (line 26).
- Evidence: `knnPredict({ X: [[NaN,1],[2,2],[3,3]], y: [0,1,1] }, [1,1], 1)` returns `0` instead of throwing; `knnPredict({ X: [[1,1],[2,2],[3,3]], y: [0,1,1] }, [NaN,1], 1)` also returns a label. `nbFit`, `olsFit` and `pca2` reject non-finite input, so this is inconsistent.
- Impact: malformed input can produce an apparently valid prediction. The lab's sliders cannot create NaN, so the UI is unaffected.
- Proposed fix (not applied; shared lab kernel): reject non-finite training and query coordinates in `knnPredict`.
- Why not fixed: shared kernel; keep the change for owner approval.

### F8 — Logistic Regression lab let visitors tune the threshold on the test split (medium; fixed)

- Files: `src/pages/Labs2.tsx` (`LogRegLab`), `src/ml/explore.ts` (`classification-sim`), `src/ml/evaluation.ts`.
- Problem: `split(...)` created train/test; the threshold slider was applied to `test`, and test accuracy/precision/recall were displayed. Moving the slider to maximise test metrics is test-set tuning, which the guide correctly warns against.
- Fix: `src/ml/evaluation.ts` adds `split3` (deterministic disjoint train/validation/test split), `selectThreshold` (validation-only accuracy maximiser with deterministic tie-break towards 0.5) and `evaluateValidationThreshold` (validation metrics at the slider threshold; test metrics only at the validation-selected threshold, using the shared `confusion` helper). `LogRegLab` fits on training only and shows validation exploration plus test metrics that do not change when the slider moves; the Batch 11 `classification-sim` lab follows the same protocol. Both guides now describe the protocol accurately.
- Guards: `src/ml/evaluation.test.ts` (split sizes, shared `confusion` metrics, validation selection, slider invariance, and proof that test labels/scores cannot change `selected`), `src/content/f8.test.ts`, `src/pages/LogRegLab.test.tsx`.

### F9 — SVM lab compared kernels on test accuracy (low; fixed)

- Files: `src/pages/SvmLab.tsx`, `src/ml/svm.ts` (`selectKernel`, `svmEvaluation`, `svmData`), `src/content/algorithms/svm.en.ts`.
- Problem: the "Kernel comparison" panel reported test accuracy for linear/poly/RBF under the same C and γ. That encouraged test-set selection, even though the lab labelled it exploratory.
- Fix: `svmData` now returns a deterministic 60/20/20 train/validation/test split via `split3`. `selectKernel` fits each candidate kernel on training data only and selects the highest validation accuracy with a deterministic tie-break (fixed order `linear`, `poly`, `rbf`). `svmEvaluation` computes final test metrics only for that selected kernel; the viewed kernel is a separate interactive model, so switching it changes the plotted boundary, support vectors and validation view but not the final test result. The comparison panel reports validation accuracy and marks the selected kernel. The guide and lab note describe the protocol accurately.
- Guards: `src/ml/f9.test.ts` (training-only fits, deterministic tie-break, test-label invariance of kernel selection, final test metrics match the selected kernel, and `svmData` split sizes/disjointness), `src/content/f9.test.ts`, `src/pages/SvmLab.test.tsx`.

### F10 — Linear Regression lab had no held-out evaluation (low–medium; fixed)

- Files: `src/pages/Labs2.tsx` (`LinRegLab`), `src/ml/regression.ts`, `src/content/algorithms/linear-regression.en.ts`.
- Problem: OLS and gradient descent were fitted on all 60 generated points; the displayed MSE and R² were training metrics. The guide correctly said to evaluate on unused observations, but the lab did not demonstrate that part.
- Fix: `src/ml/regression.ts` generates the same seeded line and splits it deterministically 60/20/20 via `split3`. `evaluateRegression` fits OLS and gradient descent on the training split only and computes MSE/R² separately on training, validation and final test sets. The lab displays training, validation and final test metrics in distinct rows for both models, keeps the test split out of fitting and setting selection, and retains manual learning-rate and step controls. No automatic selection was added; any future automatic selection must use validation data.
- Guards: `src/ml/f10.test.ts` (deterministic split sizes/disjointness, training-only fits, changing test labels cannot change fitted coefficients or training/validation metrics, metric identities), `src/content/f10.test.ts`, `src/pages/LinRegLab.test.tsx`.

### F11 — Reserved content ledger is stale about structural checks (low; reserved)

- File: `docs/CONTENT_STATUS.md` (reserved).
- Problem: rows for planets 3–10 say "Structural checks pending" / "mathematical and reference review pending", while `audit()` reports zero structural problems for all 47 registered guides. The ledger is generated/owned elsewhere; it was not edited here.
- Proposed action: regenerate it after Batch 11 merges, and distinguish "zero structural problems" from "passes all numeric thresholds" and "academically verified".

### F12 — Canvas plots have only a generic text alternative (accessibility; not fixed)

- File: `src/components/Plot.tsx` (shared by kNN, Naive Bayes, Linear Regression, Logistic Regression and k-Means labs).
- Problem: `<canvas role="img" aria-label="Scatter plot of the data">` gives no summary of the data, axes or current result. The surrounding `Stat` values and notes carry some of the result, but a screen-reader user cannot inspect the plot itself. The guide charts use `<svg role="img" aria-label={title}>` plus a caption, which is better but still has no data table.
- Status: code-reading only; no screen-reader run. Not fixed because `Plot.tsx` is shared lab code.

### F13 — Labs are statically imported into the main bundle (performance; reserved files)

- Files: `src/pages/labs.ts` (reserved), `src/App.tsx` (reserved), `src/pages/PlanetPage.tsx` (reserved).
- Problem: `labs.ts` statically imports every lab component, so labs are in the main script rather than lazy-loaded per planet. `docs/BATCH_PROGRESS.md` already records this. The previous recorded main bundle was about 1.8 MB (545 kB gzip).
- Status: not measured on this machine because the production build could not complete here (esbuild ran out of memory in the sandbox). Proposal only; do not implement in reserved files without owner approval.

## 4. What was not checked

- **References:** none of the DOIs/URLs in the guides were opened in this pass. They remain unchecked, not verified.
- **All 47 guides in depth:** only the seven high-traffic guides above were reviewed calculation-by-calculation. The remaining guides were spot-read or chart-sampled; no claim is made that their derivations, exercises or references are error-free.
- **Planets 48–97:** out of scope; no Batch 11 branch was visible on the remote on 26 December 2026, and no file for those planets was touched.
- **Reserved guides/labs:** Decision Trees, Spam/Text Classifier and Face Detection were not edited or academically reviewed.
- **Browser checks:** no real-phone, screen-reader, full keyboard or 360/768/1280 px browser pass was run. Task C findings are code-reading only.
- **Production build:** `tsc --noEmit` passed, but `npm run build` / `vite build` could not complete on this machine because the esbuild child process ran out of memory (`runtime: cannot allocate memory` / `The service was stopped`). This is an environment failure, not a verified code failure; the build must be rerun in a less memory-constrained environment.
- **Default `npm test`:** it failed on this machine when Vitest tried to run all files in parallel (esbuild workers exhausted memory). The same suite passed with one fork; see the final report for counts.

## 5. Test coverage added

- `src/content/academic-review.test.ts`: checks the corrected Naive Bayes smoothing series, the corrected kNN Euclidean/Manhattan series, and the Logistic Regression threshold wording.
- `src/ml/evaluation.test.ts`: checks three-way split determinism/disjointness, metric parity with `confusion`, validation-only threshold selection, slider invariance of test metrics, and that changing test labels or scores cannot change the selected threshold (including for `classification-sim`).
- `src/content/f8.test.ts` and `src/pages/LogRegLab.test.tsx`: check the guide protocol wording and the rendered validation/test labels.
- `src/ml/f9.test.ts`, `src/content/f9.test.ts` and `src/pages/SvmLab.test.tsx`: check the SVM validation-based kernel selection, deterministic tie-break, test-label invariance, guide protocol wording and rendered selected-kernel/test labels.
- `src/ml/f10.test.ts`, `src/content/f10.test.ts` and `src/pages/LinRegLab.test.tsx`: check the linear regression train/validation/test split, training-only fits, test-label invariance of coefficients and rendered metric labels.
- `src/ml/review.test.ts`: checks kNN tie policy, one-class Naive Bayes, zero-epoch logistic regression, overlapping-class SVM reproducibility/finiteness, `maxIter = 0` SVM, exact 3D PCA axis-aligned cloud, identical-point/zero-matrix PCA, and Jacobi eigenpair residuals/orthonormality on 25 seeded PSD matrices.

All new tests pass. Existing kernel tests were not weakened.

# NOESITARA batch progress

Persistent checkpoint for the 97-planet educational build. The planet-by-planet status lives in
[`CONTENT_STATUS.md`](./CONTENT_STATUS.md); this file records the batch history, the verification
evidence and the continuation point.

Working branch: `feature/workbuddy-planet-content` (branched from `feature/noesitara-complete-97-planets`).
`main` and production are not touched from this branch.

## Batches 1-6 (pre-existing, from `feature/noesitara-complete-97-planets`)

Batches 1-6 were already committed on the source branch (`367fbd0` and earlier): 16 registered guides
(planets 1-10 algorithm galaxy, 20-25 mathematical foundations). Batches 7 and 8 were **not** present
in the repository at the start of this work.

## Batch 7 - Mathematical Foundations II (planets 26-31)

Status: **committed and pushed**.
Commit: `be09fc1` - "Add NOESITARA Batch 7: maths foundations planets with labs".

Planets completed (all `partial`: structural audit passes, academic review pending):

| # | Planet | Guide | Lab | Visuals |
|---|---|---|---|---|
| 26 | Eigenvalues and Eigenvectors | `src/content/algorithms/eigen.en.ts` | `EigenLab.tsx` | unit circle + image ellipse, draggable probe vector, eigenvector arrows, log-residual power-iteration trace |
| 27 | Distance and Similarity | `src/content/algorithms/distance.en.ts` | `DistanceLab.tsx` | draggable plane with unit ball and bisector, Minkowski p-sweep, standardisation nearest-neighbour table |
| 28 | Loss Functions | `src/content/algorithms/loss-functions.en.ts` | `LossLab.tsx` | loss curves (squared, absolute, Huber, logistic), data + residual plot, gradient-descent trace |
| 29 | Gradient Descent | `src/content/algorithms/gradient-descent.en.ts` | `GradientDescentLab.tsx` | contour plot with trajectories (GD, momentum, Newton), convergence log-plot |
| 30 | Bayes' Theorem | `src/content/algorithms/bayes.en.ts` | `BayesLab.tsx` | class-conditional densities, sequential posterior stream, posterior-vs-prior curves, Working-Hotelling band |
| 31 | Regularization | `src/content/algorithms/regularization.en.ts` | `RegularizationLab.tsx` | ridge fit vs forward-stagewise fit, coefficient paths |

Shared code added:

- `src/ml/foundations.ts`, `src/ml/qtable.ts` - distances, Jacobi eigensolver, power iteration,
  `lgamma`/`betainc`, F and studentized-range quantiles, Working-Hotelling band, MSE/logistic losses
  and gradients, quadratic GD helpers, exact line search, forward stagewise, summary statistics.
- `src/components/labs/parts.tsx` - shared lab shell, controls, SVG scatter/line plot, stat grid.
- `src/pages/PlanetPage.tsx` now passes the registered lab into `StudyPlanet`, so `lab` blocks render.
- `src/pages/labs.ts` registers the six new labs; `src/data/universe.ts` attaches them to planets 26-31.

Verification evidence:

- `npx tsc --noEmit` - clean.
- `npx vitest run` - 24 files, 202 tests passed (includes `src/ml/batch7.test.ts`: 33 numeric tests
  of the kernels and the worked valley quadratic; `src/content/batch7.test.ts`: audit of the six guides).
- `vite build` (output written outside the repo because the sandbox blocks emptying `dist/`) - succeeds.
- KaTeX parse check of every display and inline formula in the six guides - clean.
- Guide numbers were recomputed and corrected where needed: gradient-descent quadratic now uses
  `H = [[1.02, 0.98], [0.98, 1.02]]`, `c = (-2.82, -3.18)` (eigenvalues 2 and 0.04 exactly, kappa = 50,
  minimum (-3, 6), f* = -5.31); fixed the `t` critical value in `workingHotellingBand` (0.05 two-sided
  tail), the bayes `P(H|-)` at 20% prevalence (0.0256), the Scheffe limit note, the eigen exercise
  Rayleigh quotient (122/41), the distance cosine exercise, the loss-guide typo, and the regularization
  claims about which coefficients dominate.

## Next batch - Batch 8 (Data Science galaxy, planets 32-43)

Status: **not started**. No guide or lab exists yet for planets 32-43:
`acquisition`, `scraping`, `representation`, `exploration`, `wrangling`, `missing-values`,
`outliers`, `feature-engineering`, `scaling`, `encoding`, `dataset-repository`, `preprocessing`.

Continuation point: read `docs/CONTENT_STATUS.md` for the current planet table, add guides under
`src/content/algorithms/`, labs under `src/components/labs/`, register them in
`src/content/registry.ts`, `src/pages/labs.ts` and `src/data/universe.ts`, add numeric tests, run
`tsc`, `vitest` and the build, then commit on `feature/workbuddy-planet-content`.

## Remaining after Batch 7

- 75 planets without any guide (32-97).
- 22 guides registered as `partial`; none has passed the full academic completion review
  (thresholds in `src/content/audit.ts`: 8 equations, 4 tables, 3 charts, 4 examples, 8 quiz items,
  6 exercises, 2500 words, a lab block).
- Vercel preview for the pushed branch is produced by the Vercel GitHub integration; no preview URL
  was available from the local environment at commit time.

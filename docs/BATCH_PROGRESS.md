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

## Batch 8a - Data Science galaxy I (planets 32-35)

Status: **committed and pushed**.
Commit: `e19accb` - "Add NOESITARA Batch 8a: data acquisition, scraping, representation and exploration with labs".
Scope: `acquisition`, `scraping`, `representation`, `exploration` - topic-specific guides with
interactive labs. All four remain `partial`: structural audit passes, academic review pending.

| # | Planet | Guide | Lab | Visuals |
|---|---|---|---|---|
| 32 | Data Acquisition | `src/content/algorithms/acquisition.en.ts` | `AcquisitionLab.tsx` | ingestion funnel bars, missing-share bars by column, storage/transfer volume chart, 100 MB download-time lines |
| 33 | Web Scraping | `src/content/algorithms/scraping.en.ts` | `ScrapingLab.tsx` | crawl-time curves (with/without delay, single host vs many), exponential backoff bars, price bar chart, verdict/link/record tables |
| 34 | Data Representation | `src/content/algorithms/representation.en.ts` | `RepresentationLab.tsx` | encoded feature-matrix table with CSR view, columns bar chart, dtype memory lines, dense-vs-CSR crossover chart |
| 35 | Data Exploration | `src/content/algorithms/exploration.en.ts` | `ExplorationLab.tsx` | Anscombe quartet scatter + OLS, histogram bars, KDE curves, ECDF, summary table |

Shared code added:

- `src/ml/datasci.ts` - pure-TS numeric core for the batch: RFC 4180 CSV parser/serialiser, missing-token
  handling, type inference, header normalisation, de-duplication with conflict reporting, FNV-1a hashing;
  robots.txt parser and longest-match evaluator, sitemap/HTML link and element extraction, URL
  resolution, crawl-time/backoff models, precision/recall/F1; one-hot/dummy/ordinal encoding, design
  matrix, standardisation, CSR sparse conversion and byte accounting, tensor strides/flat indexing,
  dtype sizes, broadcasting; type-7 quantiles, histogram, adjusted skewness, Spearman/Kendall, Gaussian
  KDE, ECDF, simple OLS, seeded log-normal samples, Anscombe quartet.
- `src/components/labs/parts.tsx` - added shared SVG `Bars` chart component.
- `src/content/algorithms/helpers.ts` - added `mx()` pmatrix builder.
- `src/content/registry.ts`, `src/pages/labs.ts`, `src/data/universe.ts` - registered 4 guides and 4 labs
  (now 26 guides, 19 labs); `src/data/universe.test.ts` lab count updated to 19.

Datasets (all reproducible, no network):

- `SENSOR_CSV` (synthetic air-quality export with BOM, padded header, quoted commas/escaped quotes,
  `NA`/empty/`null`, one exact duplicate and one conflicting repeat) - checksum `793b1d25`.
- `CATALOGUE_HTML` / `ROBOTS_TXT` (synthetic catalogue and robots file for `example.org`) - 5 records,
  total price 276.60, 4 in stock; 7 links of which 6 allowed for a polite crawler.
- Anscombe (1973) quartet exact published values; log-normal samples from the shared 32-bit LCG +
  Box-Muller generator (seed 42), so lab and guide numbers match.

Verification evidence:

- `npx tsc --noEmit` - clean.
- `npx vitest run` - 26 files, 239 tests passed (includes `src/ml/batch8a.test.ts` with 23 numeric tests
  of the kernels and `src/content/batch8a.test.ts` with audit and galaxy-coverage checks).
- `vite build --outDir ../batch8a-build-check --emptyOutDir false` - succeeds (8.10 s); new guide chunks
  `acquisition.en` 42.28 kB, `scraping.en` 42.83 kB, `representation.en` 44.13 kB, `exploration.en`
  44.63 kB. Output written outside the repo because the sandbox blocks emptying `dist/`.
- Audit (`src/content/audit.ts`) - `problems: []` for all four guides; metrics:
  acquisition eq 8 / tables 6 / charts 4 / examples 8 / quiz 8 / exercises 6 / code 3 / words 5380;
  scraping 9 / 9 / 3 / 6 / 8 / 6 / 3 / 5263;
  representation 14 / 7 / 4 / 8 / 8 / 6 / 1 / 5446;
  exploration 11 / 6 / 7 / 8 / 8 / 6 / 1 / 5506.
- KaTeX parse check of every display and inline formula in the four guides and labs - clean.
- Reference check: 14 DOIs resolve through the DOI handle API; 20 other URLs reachable (publisher
  sites behind bot protection were confirmed via DOI resolution).

## Batch 8b - Data Science galaxy II (planets 36-39)

Status: **committed and pushed**.
Commit: `717e797` - "Add NOESITARA Batch 8b: data wrangling, missing values, outlier detection and feature engineering with labs".
Scope: `wrangling`, `missing-values`, `outliers`, `feature-engineering` - topic-specific guides with
interactive labs. All four remain `partial`: structural audit passes, academic review pending.

| # | Planet | Guide | Lab | Visuals |
|---|---|---|---|---|
| 36 | Data Wrangling | `src/content/algorithms/wrangling.en.ts` | `WranglingLab.tsx` | wide/long reshape tables, cast aggregation picker, store/quarter bar charts, six join types on ORDERS x CUSTOMERS with retained-revenue bars, group-by with derived revenue column |
| 37 | Missing Values | `src/content/algorithms/missing-values.en.ts` | `MissingValuesLab.tsx` | MCAR/MAR/MNAR survey presets, absolute-bias and RMSE bars across six strategies, observed vs imputed vs true scatterplot, imputed-row table, EM log-likelihood curve in the guide |
| 38 | Outlier Detection | `src/content/algorithms/outliers.en.ts` | `OutliersLab.tsx` | clean / contaminated / masking / revealed / leverage 2D presets, Mahalanobis, LOF and isolation-forest flags with threshold controls, flagged-count bars, top-score table, ten-value univariate z / modified z / Tukey / Grubbs table |
| 39 | Feature Engineering | `src/content/algorithms/feature-engineering.en.ts` | `FeatureEngineeringLab.tsx` | before/after histogram bars for Box-Cox, Yeo-Johnson, log and square root with profile-likelihood lambda, polynomial degree fit on log price with 5-fold CV, feature-set progression, target-encoding smoothing and leave-one-out, equal-width vs quantile binning |

Shared code added:

- `src/ml/dataprep.ts` - pure-TS numeric core for the batch: `Frame` tables with `melt`/`cast`/`join`
  (inner, left, right, full, anti, semi)/`groupBy`/`cleanText`/`uniqueValues`; missing-data kernels
  (`missingPatterns`, `columnMissing`, `completeCases`, `imputeColumn`, `pairwiseCovariance`,
  `linRegImpute`, `knnImpute`, multivariate-normal `emGaussian`, `rubinCombine`, `mae`/`rmse`,
  `syntheticSurvey`); outlier kernels (`zScores`, `modifiedZ`, `tukeyFlags`, `grubbs`, Student-t and
  chi-square CDF/quantiles, `gammaincP`, `mahalanobis`, `mahalanobisAt`, `lof`, `isolationScores`,
  `covMatrix`, `olsMulti`, `hatValues`, `cooksDistance`); feature-engineering kernels (`boxCox`,
  `yeoJohnson`, `boxCoxLambda`, `yeoJohnsonLambda` with profile log-likelihood, `equalWidthBins`,
  `quantileBins`, `polyFeatures`, `interactionFeatures`, `cyclicalEncode`, `minMaxScale`, `robustScale`,
  `targetEncode` with smoothing and leave-one-out, `hashBucket`, `mutualInformation`, `chiSquareStat`,
  `varianceThreshold`, `correlationWithTarget`, `r2Score`, `cvR2`, `syntheticHouses`).
- `src/content/registry.ts`, `src/pages/labs.ts`, `src/data/universe.ts` - registered 4 guides and 4 labs
  (now 30 guides, 23 labs); `src/data/universe.test.ts` lab count updated to 23.
- `src/content/batch8b.test.ts` - audit and galaxy-coverage checks for planets 36-39.

Datasets (all reproducible, no network):

- `STORE_WIDE` (three stores x four quarters, total 1265), `ORDERS` (five order lines, total revenue
  79.50, order 5 belongs to absent customer c9) and `CUSTOMERS` (four customers, c4 has no orders).
- `syntheticSurvey(mechanism, seed 7, n 200, rate 0.25)` - three surveys with identical true incomes and
  50 incomes deleted by MCAR, MAR (depends on age) or MNAR (depends on income) rules.
- Seeded standard-normal clouds `seededNormal(60, 11)` and `seededNormal(60, 12)` plus fixed shifted
  points; the ten-point tight cloud `BX` and the ten-value univariate vector V used in the guide.
- `syntheticHouses(120, 5)` - area, rooms, age, distance, neighbourhood A-E and a log-normal price
  (skewness 1.3656 on the raw scale, -0.0002 after log); `seededLogNormal(400, 42)` for the Box-Cox
  profile likelihood.

Verification evidence:

- `npx tsc --noEmit` - clean.
- `npx vitest run` - 28 files, 280 tests passed (includes `src/ml/batch8b.test.ts` with 27 numeric tests
  of the kernels and `src/content/batch8b.test.ts` with audit and galaxy-coverage checks).
- `vite build --outDir ../batch8b-build-check --emptyOutDir false` - succeeds (7.53 s); new guide chunks
  `wrangling.en` 43.34 kB, `missing-values.en` 54.58 kB, `outliers.en` 57.29 kB,
  `feature-engineering.en` 59.17 kB. Output written outside the repo because the sandbox blocks
  emptying `dist/`.
- Audit (`src/content/audit.ts`) - `problems: []` for all four guides; metrics:
  wrangling eq 9 / tables 8 / charts 3 / examples 4 / quiz 10 / exercises 6 / code 2 / words 5812;
  missing-values 15 / 9 / 5 / 7 / 10 / 6 / 1 / 6460;
  outliers 14 / 8 / 5 / 8 / 10 / 6 / 1 / 7274;
  feature-engineering 14 / 12 / 5 / 8 / 10 / 6 / 1 / 7184.
- KaTeX parse check of every display and inline formula in the four guides - clean; the four labs were
  server-rendered to static markup with no KaTeX errors, no NaN or undefined values.
- Reference check: 19 DOIs resolve through the DOI handle API; 13 non-DOI URLs (pandas, dplyr, R4DS,
  PostgreSQL, amices, scikit-learn, JMLR, otexts) return HTTP 200.
- Numbers in the guides come from the kernels in `src/ml/dataprep.ts` (worked tables printed from the
  same functions the labs call): e.g. store total 1265, join revenue 73.50 inner / 79.50 left and full,
  survey true mean 49.253 with MAR regression RMSE 3.961, Grubbs G 2.839 vs critical 2.290, Mahalanobis
  threshold 2.716 at the 97.5% quantile, house price Box-Cox lambda 0.0002, 5-fold CV R² 0.8829 (area)
  to 0.9787 (core + target encoding).

## Next batch - Batch 8c (Data Science galaxy III, planets 40-43)

Status: **not started** (intentionally stopped after Batch 8b for review).
Planets: `scaling` (Feature Scaling), `encoding` (Encoding), `dataset-repository` (Dataset Repository),
`preprocessing` (Data Preprocessing).

Continuation point: read `docs/CONTENT_STATUS.md` for the current planet table, add guides under
`src/content/algorithms/`, labs under `src/components/labs/`, numeric kernels under `src/ml/`
(reuse `src/ml/datasci.ts` and `src/ml/dataprep.ts` where relevant), register them in
`src/content/registry.ts`, `src/pages/labs.ts` and `src/data/universe.ts` (lab keys), update the lab
count in `src/data/universe.test.ts` (currently 23), add audit/numeric tests, run `tsc`, `vitest` and
the build, then commit on `feature/workbuddy-planet-content`.

## Remaining after Batch 8b

- 67 planets without any guide (40-97).
- 30 guides registered as `partial`; none has passed the full academic completion review
  (thresholds in `src/content/audit.ts`: 8 equations, 4 tables, 3 charts, 4 examples, 8 quiz items,
  6 exercises, 2500 words, a lab block).
- Vercel preview for the pushed branch is produced by the Vercel GitHub integration; no preview URL
  was available from the local environment at commit time.

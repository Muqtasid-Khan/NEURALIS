# NOESITARA batch progress

> **Historical snapshot.** This document records an earlier 97-planet pass (before `dactylovox`, `fmcg-demand` and `predictive-maintenance` were added). The universe now contains **100** planets; current counts live in [README.md](../README.md) and [PLANET_ANIMATION_IDENTITIES.md](./PLANET_ANIMATION_IDENTITIES.md). Numbers below are kept as the historical record.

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

## Batch 8c - Data Science galaxy III (planets 40-43)

Status: **committed and pushed**.
Commit: `9e57539` - "Add NOESITARA Batch 8c: feature scaling, encoding, dataset repository and preprocessing with labs".
Scope: `scaling`, `encoding`, `dataset-repository`, `preprocessing` - topic-specific guides with
interactive labs. All four remain `partial`: structural audit passes, academic review pending.

| # | Planet | Guide | Lab | Visuals |
|---|---|---|---|---|
| 40 | Feature Scaling | `src/content/algorithms/scaling.en.ts` | `ScalingLab.tsx` | none/standard/min-max/max-abs/robust compared on the ten-row customer table with every transformed value next to the raw value, column statistics, age-vs-income scatter before and after, four-nearest-neighbour ranking for a probe row raw vs scaled, Gram condition number and gradient-descent loss (raw vs standardised) at a learning rate set by slider, bars of raw column standard deviations |
| 41 | Encoding | `src/content/algorithms/encoding.en.ts` | `EncodingLab.tsx` | one-hot, dummy, ordinal, count, binary and hashing encodings of the sixteen-row subscriber table (city, plan, channel or education), encoded values next to the raw category and spend, output columns / non-zeros / density / bytes / rank, collision count and bucket map by number of hash buckets, smoothed target encoding with smoothing slider |
| 42 | Dataset Repository | `src/content/algorithms/dataset-repository.en.ts` | `DatasetRepositoryLab.tsx` | seven synthetic dataset cards scored against a requirement profile (default, classification, regression, strict, lenient or custom): card fields beside the requirement, eight weighted components, verdict, hard failures and warnings, bar ranking of all cards under the current requirement, provenance checks and documentation items of the selected card |
| 43 | Data Preprocessing | `src/content/algorithms/preprocessing.en.ts` | `PreprocessingLab.tsx` | random vs stratified split on the house table with class shares, missingness map after injection, mean/median imputer, impute-then-scale pipeline fitted on the training rows only, row-by-row imputed and standardised values, training vs all-data centre and scale bars, leakage experiments (feature selection over noise features, target encoding with smoothing, scaling with kNN, imputation with OLS) and a leaky-vs-proper pipeline CV table |

Shared code added:

- `src/ml/prep.ts` - pure-TS numeric core for the batch: column scalers (`fitScaler`, `applyScaler` for
  standard/min-max/max-abs/robust, constant columns stored with scale 1; `standardize`, `minMaxScale`,
  `maxAbsScale`, `robustScale`, `unitNormRows`, `columnStats`, `nearestNeighbours`, `gramCondition`,
  `gdPath`, `SCALING_TABLE`); encoding kernels (`fitOneHot`, `applyOneHot` with unseen-category count,
  `ordinalEncode`, `countEncode`, `binaryEncode`, `hashEncode`, `matrixRank`, `matrixStats`,
  `ENCODING_TABLE`, `EDUCATION_ORDER`); dataset repository (`DATASET_CARDS`, `DEFAULT_REQUIREMENT`,
  `DOC_KEYS`, `DOC_LABELS`, `LICENSE_LABEL`, `provenanceChecks`, `suitability`, `rankDatasets`);
  preprocessing and leakage (`trainTestSplit`, `stratifiedSplit`, `injectMissing`, `fitImputer`,
  `applyImputer`, `fitPreprocessor`, `applyPreprocessor`, `knnRegress`, `selectionLeakage`,
  `targetEncodeLeakage`, `scalingLeakage`, `imputationLeakage`, `pipelineCvR2`,
  `syntheticNoiseRegression`, `syntheticHighCardinality`).
- `src/content/registry.ts`, `src/pages/labs.ts`, `src/data/universe.ts` - registered 4 guides and 4 labs
  (now 34 guides, 27 labs); `src/data/universe.test.ts` lab count updated to 27.
- `src/content/batch8c.test.ts` - audit and galaxy-coverage checks for planets 40-43.
- `src/ml/batch8c.test.ts` - 31 numeric tests of the kernels, including 35 assertions that invalid inputs throw a RangeError.

Datasets (all reproducible, no network):

- `SCALING_TABLE` - ten customers with age (years), income (currency units) and spend (0-10 score);
  column means 41.4 / 65600 / 6.22 and sample standard deviations 11.974 / 27621.25 / 1.781.
- `ENCODING_TABLE` - sixteen subscribers with plan, education (ordered), channel, city and spend.
- `DATASET_CARDS` - seven synthetic dataset cards (city bikes, clinic appointments, support tickets,
  air-quality sensor, housing listings, student wellbeing survey, retail order lines) with invented
  names, sources and numbers, explicitly not claims about any real dataset.
- `syntheticHouses(120, 5)` from `src/ml/dataprep.ts` for the preprocessing guide (log-price target
  for the leakage experiments, raw price for scaling and imputation examples); `syntheticNoiseRegression`
  (80 rows, 200 features, 3 informative); `syntheticHighCardinality` (120 rows, 60 categories, 2 rows each).

Verification evidence:

- `npx tsc --noEmit` - clean.
- `npx vitest run` - 30 files, 325 tests passed (includes `src/ml/batch8c.test.ts` with 31 numeric tests
  of the kernels and `src/content/batch8c.test.ts` with audit and galaxy-coverage checks).
- `vite build --outDir ../batch8c-build-check --emptyOutDir false` - succeeds (11.89 s); new guide chunks
  `scaling.en` 46.26 kB, `encoding.en` 49.24 kB, `dataset-repository.en` 42.03 kB,
  `preprocessing.en` 49.34 kB; main `index` chunk 1,811.37 kB (gzip 545.29 kB). Output written outside
  the repo because the sandbox blocks emptying `dist/`; no deletion warning.
- Audit (`src/content/audit.ts`) - `problems: []` for all four guides; metrics:
  scaling eq 11 / tables 7 / charts 3 / examples 4 / quiz 10 / exercises 6 / code 1 / words 5592;
  encoding 12 / 11 / 3 / 4 / 11 / 7 / 1 / 6748;
  dataset-repository 8 / 9 / 3 / 4 / 10 / 6 / 1 / 6134;
  preprocessing 8 / 10 / 3 / 4 / 10 / 6 / 2 / 6308.
- KaTeX parse check of every display and inline formula in the four guides - clean; the four labs were
  server-rendered to static markup with no KaTeX errors, no NaN or undefined values (the scaling lab
  shows raw gradient descent as "overflowed" when the learning rate exceeds its stability limit).
- Reference check: an earlier entry here said all references were checked. That was not supported by
  the later audit; see the Batch 8c fix section below for what is verified.
- Numbers in the guides come from the kernels in `src/ml/prep.ts` (worked tables printed from the same
  functions the labs call): e.g. standard-scaler centre 41.4 / 65600 / 6.22; condition number 3.6e11 raw
  against 283 standardised; provenance scores 1.0000, 0.9167, 0.5833, 1.0000, 1.0000, 0.6667, 0.9167;
  default suitability 0.9768, 0.6284, 0.7195, 0.9935, 0.9678, 0.6265, 0.9206; strict profile best card
  retail-orders 0.9206 with no hard failure; split seed 7 gives 90 train / 30 test rows; 31 null cells in
  27 rows after 8% injection; feature-selection leakage pooled R² 0.4445 leaky vs 0.0131 proper at k = 12;
  target-encoding leakage 0.8826 leaky vs 0.5664 proper at m = 2; scaling leakage 0.8150 vs 0.8166;
  imputation leakage 0.8928 vs 0.8914; hold-out R² 0.7462.

## Batch 8c audit fixes (branch `fix/batch8c-audit`, 2026-12-25)

- Mobile overflow: the planet visual grid can now shrink below lab content.
- Preprocessing: area statistics, sample-vs-population SD and target-encoding fold counts corrected.
  Added a mixed numerical/categorical pipeline. Fixed a crash on "standard scaling only".
- Dataset Repository: per-card strict score, CC BY-NC wording and eight real datasets
  (`src/ml/realDatasets.ts`, checked 2026-12-25).
- Encoding: unseen-category demonstration with a represent-or-error policy.
- Distance and Loss Function pages no longer crash (Batch 7 bugs).

References of the four guides:

- Verified in this round: Micci-Barreca; Gebru et al.; Mitchell et al.; Bender and Friedman;
  Kaufman et al.; Vanschoren et al.; CC BY-NC 4.0 deed. The three scikit-learn pages were confirmed
  to exist through their source files.
- Verified by the previous audit (not rechecked): Cohen; Weinberger et al.; Kapoor and Narayanan;
  Hastie et al. DOI; Boyd and Vandenberghe; Nocedal and Wright.
- Not checked: Geron; Bishop; Molnar; Wilkinson et al.; Dua and Graff; the Creative Commons
  overview page.

All four guides stay `partial` pending academic review.

## Next batch - Batch 8d (Data Science galaxy IV, planets 44-47)

Status: **not started** (intentionally stopped after Batch 8c for review).
Planets: `viz-2d` (2D Visualization Lab), `viz-3d` (3D Visualization Lab), `animation-lab`
(Algorithm Animation Lab), `neural-net` (Neural Network Visualization) - the first four planets of the
Visualization & Animation Galaxy.

Continuation point: read `docs/CONTENT_STATUS.md` for the current planet table, add guides under
`src/content/algorithms/`, labs under `src/components/labs/`, numeric kernels under `src/ml/` (reuse
`src/ml/prep.ts`, `src/ml/dataprep.ts` and `src/ml/datasci.ts` where relevant), register them in
`src/content/registry.ts`, `src/pages/labs.ts` and `src/data/universe.ts` (lab keys), update the lab
count in `src/data/universe.test.ts` (currently 27), add audit/numeric tests, run `tsc`, `vitest` and
the build, then commit on `feature/workbuddy-planet-content`.

## Remaining after Batch 8c

- 63 planets without any guide (44-97).
- 34 guides registered as `partial`; none has passed the full academic completion review
  (thresholds in `src/content/audit.ts`: 8 equations, 4 tables, 3 charts, 4 examples, 8 quiz items,
  6 exercises, 2500 words, a lab block).
- Vercel preview for the pushed branch is produced by the Vercel GitHub integration; no preview URL
  was available from the local environment at commit time.

## Batch 9 - Visualization labs

`viz-2d`, `viz-3d`, `animation-lab`, `neural-net`; all `partial`. Guides 38/97.
Kernels `src/ml/viz.ts`, labs `src/components/labs/VizLabs.tsx`, tests `src/ml/batch9.test.tsx`.
Open: guides are much shorter than the full academic thresholds; labs are bundled in the main script, not lazy-loaded;
3D is SVG points only (no shaded surfaces or drag rotation); neural network has forward propagation only.

## Batch 10 - Application planets 11-19

Nine `partial` guides with synthetic or hand-written demonstration labs. Guides 47/97.
Kernels `src/ml/apps.ts`, `apps2.ts`, `apps3.ts`; labs `src/pages/AppLabs*.tsx`; tests `src/ml/batch10*.test.*`.
Open: guides are well below the full academic thresholds; labs are not lazy-loaded; several references unchecked.
Next pending planet in roadmap order: 48 (`decision-boundary`). The older "Batch 8d" note above is superseded.

## Visualization upgrade - Student Performance Predictor
Planet stays `partial`: lab rebuilt, academic review of guide and lab still pending.

## Visualization upgrade - PCA
Planet stays `partial`: 3D lab added, academic review of guide and lab still pending.

## Batch 11 - planets 48-56

Nine `partial` guides (very concise) with synthetic labs. Guides 56/97. Kernel `src/ml/explore.ts`, lazy lab `src/components/labs/ExploreLab.tsx`, test `src/ml/batch11.test.ts`.
Open: guides need major expansion and academic review. Next pending planet: 57 in roadmap order.

## Competition pass (on ef2b09a)

Added sklearn, face-pipeline and semester-project guides (59/97), an end-to-end project lab (50 labs) and a Page contents menu. No mathematical review of existing content in this pass.

## Mathematics pass 1 (on 66a3ebe)

Core kernels cross-checked against NumPy/scikit-learn. Optimization expanded with LP, simplex, two-phase, Hessian, Lagrange, KKT and a simplex lab.

## Universe pass (on bcfa4ae)

Prerequisite map for 97 planets, assessment panel for guided planets, nine Batch 11 answer explanations fixed. Sections for industry, pitches, resources and artifacts not built.

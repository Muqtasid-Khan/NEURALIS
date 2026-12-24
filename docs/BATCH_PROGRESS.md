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

## Next batch - Batch 8b (Data Science galaxy II, planets 36-39)

Status: **not started** (intentionally stopped after Batch 8a for review).
Planets: `wrangling` (Data Wrangling), `missing-values` (Missing Values), `outliers` (Outlier Detection),
`feature-engineering` (Feature Engineering).

Continuation point: read `docs/CONTENT_STATUS.md` for the current planet table, add guides under
`src/content/algorithms/`, labs under `src/components/labs/`, numeric kernels under `src/ml/`
(reuse `src/ml/datasci.ts` where relevant), register them in `src/content/registry.ts`,
`src/pages/labs.ts` and `src/data/universe.ts` (lab keys), update the lab count in
`src/data/universe.test.ts`, add audit/numeric tests, run `tsc`, `vitest` and the build, then commit
on `feature/workbuddy-planet-content`.

## Remaining after Batch 8a

- 71 planets without any guide (36-97).
- 26 guides registered as `partial`; none has passed the full academic completion review
  (thresholds in `src/content/audit.ts`: 8 equations, 4 tables, 3 charts, 4 examples, 8 quiz items,
  6 exercises, 2500 words, a lab block).
- Vercel preview for the pushed branch is produced by the Vercel GitHub integration; no preview URL
  was available from the local environment at commit time.

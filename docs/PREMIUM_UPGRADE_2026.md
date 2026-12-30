# NOESITARA — Academic Audit & Premium Experience Upgrade

> **Historical snapshot.** This document records an earlier 97-planet pass (before `dactylovox`, `fmcg-demand` and `predictive-maintenance` were added). The universe now contains **100** planets; current counts live in [README.md](../README.md) and [PLANET_ANIMATION_IDENTITIES.md](./PLANET_ANIMATION_IDENTITIES.md). Numbers below are kept as the historical record.

Branch: `feature/premium-academic-universe` (created from `origin/feature/applications-guides` at `26057c4`, which already contains merged PR #53).
Audit date: 2026-12-27. Scope: 97 planets, 10 galaxies, 51 interactive labs, 97 guides.

> **Honesty statement.** This pass completed a structural audit of all 97 planets, an automated browser load/render walkthrough of all 97 routes, a deep academic revision of **5 Mathematics guides**, replacement of **37 unverified reference placeholders**, and a Crossref check of **all 83 unique DOIs** now cited in the guides. It did **not** perform a line-by-line mathematical review of all 97 planets, nor a correctness audit of all 51 labs. The per-planet status is recorded in [`docs/VERIFICATION_LEDGER_2026.csv`](VERIFICATION_LEDGER_2026.csv); "structural pass" is never used as a synonym for "academically verified".

---

## 1. Starting state (measured before changes)

- Repository cloned locally; `main` was behind the integration branch. PR #53 was already merged into `feature/applications-guides` (not `main`), so the feature branch was cut from that integration head to avoid discarding merged work.
- 97/97 planets had a registered English guide and 51/51 labs were wired; `npm test` baseline was 697/698 (one heavy KaTeX render test timed out under parallel load and passed when rerun alone).
- Many late-batch guides were concise: `progress` 81 words, `quizzes` 93, `numerical` 105, `python-basics` 145, `healthcare` 145, `linear-algebra` 312, `probability` 243, `statistics` 247, `calculus` 278, `vectors-matrices` 255.
- 284 references, of which **37** contained `(not verified online)` / `(link not verified)` placeholders.
- Production build: single main JS chunk of about **1,900 kB** (gzip ≈ 577 kB).
- `https://noisetara.vercel.app` and `https://neuralis-eta.vercel.app` returned Vercel `404 DEPLOYMENT_NOT_FOUND` during this audit; no deployment was performed or claimed.

---

## 2. What changed

### 2.1 Premium observatory design system

- New token and component layer in `src/styles/premium.css` (deep astro surfaces, warm sand text, restrained gold/teal accents, `ns-` prefixed components, light-theme overrides, reduced-motion rules, responsive breakpoints).
- `src/index.css` rewritten to import Fraunces / IBM Plex Sans / IBM Plex Mono and the premium layer; gold cursor, refined stage, scrollbar and hero vignette.
- New top navigation (`.ns-nav`) with galaxy links, theme and motion controls; route-level code splitting added at the same time (see §2.4).
- Reader restyled in `src/components/edu/edu.css` (observatory edition: equation plates, definitions, tables with their own scroll container, code plates, examples, mobile rules).
- Planet workspace restyled (`src/components/planet/planet.css`, `LearningPath.tsx`, `PlanetExperience.tsx`); galaxy palette in `src/data/universe.ts` muted to the observatory palette.
- Fixed a responsive regression introduced by the overrides: the desktop two-column `.pw-layout` rule is now scoped to `min-width: 901px`, so the sidebar stacks above content at ≤900 px. Mobile section headings, metadata tags and visual headers wrap instead of overflowing.

### 2.2 Assessment and numerical grading

- `src/components/planet/Assessment.tsx` rebuilt as an examination interface:
  - Practice / Examination mode radio group.
  - Accessible difficulty selector (`.ns-level`, `role="radiogroup"`) built from the levels actually present in the guide (`all`, `concept`, `basic`, `intermediate`, `challenge`, plus any extra levels) with per-level counts, not a plain `<select>`.
  - Progress bar with `role="progressbar"`, per-question cards, option states, numeric inputs, feedback, reveal/check, submit, reset, printable question/answer sheet export, result summary with per-level breakdown.
  - Saved progress (localStorage key `noesitara-assessment`); history and clear action on the `progress` planet.
- `src/components/edu/Quiz.tsx` checkpoint quiz rebuilt on the same design language with progress meter and summary.
- Numeric grading (`src/content/progress.ts`):
  - `parseNumeric` accepts decimals, signs, `.5`, `5.`, scientific notation, Unicode minus and non-breaking spaces; rejects empty, `NaN`, `Infinity`, hex, fractions, commas, malformed input and overflow.
  - `isRight(input, value, tol = 0.001, relTol = 1e-9)` uses an absolute tolerance plus a relative term for large magnitudes plus a `1e-12` epsilon at the boundary; negative or non-finite tolerances/targets are rejected.
  - `relTol` threaded through `Exercise`, `helpers.exercises`, `Question` and `questionsOf`.
- Stable option order is derived from the question ID (unchanged), so the correct answer is not always in the same position and extraction is deterministic.

### 2.3 Cinematic 3D splash

- `src/components/SplashScreen.tsx` + lazy `src/three/SplashScene.tsx`.
- Short auto-dismiss (~3.3 s; ~1.1 s with reduced motion), **Skip** button and `Escape`, focus/`aria-modal` dialog semantics, session-once via `sessionStorage` key `noesitara-splash-seen`.
- No audio. Respects `prefers-reduced-motion`. Uses a lightweight CSS/SVG fallback when WebGL is unavailable, rendering failed, or the device tier is `light`; the 3D scene is a separate lazy chunk (`SplashScene` ≈ 3.8 kB + shared three chunk) and never blocks access to the landing page.

### 2.4 Performance and loading

- Route-level `React.lazy` + `Suspense` in `src/App.tsx` for the landing universe home, galaxy page, planet page, readiness, all lab pages and the 3D PCA lab; `RouteLoader` shown while a route chunk loads.
- Result (production build): main entry `index-*.js` **202.14 kB (gzip 67.19 kB)** versus the ~1,900 kB baseline; `react-three-fiber` is a separate **819.68 kB (gzip 220.63 kB)** chunk loaded only by 3D routes; `PlanetPage` 416.20 kB (gzip 142.23 kB); `Labs2` 272.71 kB (gzip 82.64 kB); guide chunks are split per planet (e.g. 25–60 kB each). The build still warns that the three.js chunk exceeds 500 kB — expected for a WebGL library and loaded lazily.

### 2.5 Academic content and references

- **Deeply rewritten Mathematics guides** (full chapter structure: fundamentals → concepts → math → advanced → applications → practice, with definitions, derivations/proofs, worked numerical examples, geometric interpretation, code, applications, limitations and expanded assessment):

  | Guide | Words | Equations | Tables | Examples | Quiz items | Exercises | References |
  |---|---|---|---|---|---|---|---|
  | `linear-algebra` | 1,883 | 6 | 3 | 4 | 6 | 6 | 5 |
  | `vectors-matrices` | 1,484 | 6 | 2 | 4 | 6 | 6 | 4 |
  | `calculus` | 1,379 | 5 | 2 | 4 | 6 | 6 | 4 |
  | `probability` | 1,833 | 12 | 3 | 6 | 8 | 6 | 4 |
  | `statistics` | 2,405 | 12 | 3 | 4 | 8 | 6 | 5 |

  Worked numbers in the rewritten guides were re-computed with Python: screening posterior 0.087558, die variance 35/12, binomial probability 0.4096, eight-measurement CI (3.212512, 6.787488), z-test p ≈ 0.0455, regression slope 0.6 / intercept 2.2 / R² 0.6, CLT standardisation 1.7566 with tail ≈ 0.0395, prevalence-0.02 posterior 0.268657.
- **References:** all 37 placeholder references were replaced with canonical citations across 36 guide files. Totals after the pass: **297 references, 0 placeholder markers, 0 guides with zero references**. 113 references carry a DOI; the **83 unique DOIs** were checked against the Crossref API and all 83 resolved (log in `scripts/doi_check.json`). Non-DOI books and URLs were only spot-checked, not exhaustively re-verified.
- `probability` and `statistics` were expanded from ~240 words each to the depth above, closing the largest Mathematics content gap. `optimization` (1,145 words, 4 tables, 7 quiz items) and the remaining Mathematics guides (`eigen`, `distance`, `loss-functions`, `gradient-descent`, `bayes`, `regularization`) were reviewed structurally but not rewritten in this pass.

### 2.6 Tests

- New `src/content/grading.test.ts` (12 tests): numeric parsing, absolute/relative tolerance boundaries, negative/non-finite guards, storage merge/corrupt/unavailable cases, deterministic option order, numeric metadata across every guide.
- Timeouts raised to 30 s on the three tests that iterate all 97 guides (`core-guides`, `questions`, `grading`) so parallel runs do not fail on slow machines.

---

## 3. Verification ledger

Machine-readable per-planet ledger: [`docs/VERIFICATION_LEDGER_2026.csv`](VERIFICATION_LEDGER_2026.csv). Columns include structural metrics, chapter-kind coverage, question counts, DOI counts, browser-walkthrough result, rendered KaTeX errors, console/page errors, academic-review status and citation status.

Summary by galaxy (final audit run):

| Galaxy | Planets | Labs | Guides with all 6 chapter kinds | Browser pass | Deep academic revision in this pass | Refs | Refs with DOI |
|---|---|---|---|---|---|---|---|
| Algorithm | 11 | 10 | 3 | 11/11 | 0 | 37 | 17 |
| Mathematical Foundations | 12 | 7 | 10 | 12/12 | 5 | 67 | 22 |
| Data Science | 12 | 12 | 12 | 12/12 | 0 | 118 | 48 |
| Digital Artifacts | 8 | 8 | 0 | 8/8 | 0 | 12 | 6 |
| Visualization & Animation | 10 | 10 | 0 | 10/10 | 0 | 14 | 10 |
| Simulation & Experimentation | 10 | 3 | 0 | 10/10 | 0 | 10 | 3 |
| What-If & Model Comparison | 10 | 0 | 0 | 10/10 | 0 | 12 | 4 |
| Applications & Semester Project | 8 | 1 | 0 | 8/8 | 0 | 10 | 2 |
| Python & Scientific Computing | 8 | 0 | 0 | 8/8 | 0 | 9 | 1 |
| Assessment & Knowledge | 8 | 0 | 0 | 8/8 | 0 | 8 | 0 |
| **Total** | **97** | **51** | **25** | **97/97** | **5** | **297** | **113** |

Status meanings:

- **Structural audit**: `audit(guide, hasLab)` returned zero problems for all 97 guides. This checks required block shapes, balanced `$` delimiters, valid chart data, non-empty answers, etc. It does **not** check mathematical truth.
- **Browser pass**: the route loaded in headless Chrome (1440×900), the planet shell rendered, the assessment rendered at least one question card, and there were no rendered `.katex-error` elements, console errors or page errors.
- **Deep academic revision**: only the five guides listed in §2.5 were rewritten and numerically re-checked in this pass. The other 92 remain `not_reviewed_in_this_pass`.
- **Chapter-kind coverage**: 25 guides now contain all six kinds (`fundamentals`, `concepts`, `math`, `advanced`, `applications`, `practice`); 72 do not, and 68 guides are under 500 words (see §6).

---

## 4. Mathematical corrections and improvements in this pass

1. **Numeric grading correctness** (`progress.ts`): previously `Number(input)` accepted hex, `Infinity`, and whitespace-only edge cases and used only an absolute tolerance. Now decimal/scientific parsing is explicit, non-finite and malformed input is rejected, relative tolerance is supported for large-magnitude answers, negative tolerances cannot widen the band, and floating-point boundary error is covered by a tiny epsilon.
2. **`calculus` TeX escapes**: two paragraphs contained `/mathbb` and `/to` instead of `\mathbb` and `\to` (broken KaTeX); corrected to `f:\mathbb{R}\to\mathbb{R}` and `f:\mathbb{R}^n\to\mathbb{R}`.
3. **`probability` / `statistics` JS string escapes**: single-quoted strings containing `\bar`, `\beta`, `\sum`, `\hat`, `\mu`, `\sigma`, `\approx`, `\operatorname`, `\mid`, `\cap`, `\sim`, `\mathbf` were dropping or corrupting backslashes at runtime (e.g. `\bar` became a backspace character). All such strings were double-escaped; the all-guides KaTeX render test now passes.
4. **`vectors-matrices` structure**: added a `concepts` chapter on geometric interpretation (orthogonal projection worked example, residual orthogonality check, normal-equation connection) so the guide covers all six chapter kinds.
5. **Linear algebra**: added rank–nullity, Gaussian elimination, normal equations/projection, spectral theorem/SVD/Eckart–Young, condition number, QR/SVD code, numeric exercises, and corrected reference placeholders.
6. **Vectors and matrices**: Cauchy–Schwarz proof, norm unit-ball chart, determinant/inverse worked example, cosine similarity caveat (not a metric), eigenvalue/trace/determinant relations, covariance example, Hessian/quadratic form.
7. **Calculus**: derivative from the limit definition, differentiability vs continuity, product/quotient/chain rules, gradient/Jacobian/Hessian shapes, directional derivative and Cauchy–Schwarz argument, second-order test, backpropagation as reverse-mode chain rule, convexity, finite-difference vs analytic gradient check.
8. **Probability**: Kolmogorov axioms, complement/addition rules, conditional probability vs independence, Bayes theorem with prior/likelihood/posterior, PMF/PDF/CDF distinction, moments and covariance/correlation (with an uncorrelated-but-not-independent example and an indicator covariance example), common distributions table, Markov/Chebyshev with proof, LLN/CLT, conditional expectation, Bayesian vs MLE, entropy/KL, simulation code.
9. **Statistics**: sampling design and bias, unbiased variance via the sum-of-squares identity, standard errors table, confidence-interval interpretation, hypothesis tests and Type I/II errors, simple linear regression and R², maximum likelihood derivations, Fisher information, bootstrap code, bias–variance decomposition, cross-validation and A/B testing cautions.
10. **Reference integrity**: removed all 37 unverified placeholders and replaced them with canonical citations; added missing references for the rewritten guides (e.g. Cover & Thomas, Efron & Tibshirani, Casella & Berger, Hastie et al., Nocedal & Wright, Baydin et al., Tibshirani 1996, Eckart & Young 1936).
11. **Mobile layout bug**: the desktop sidebar rule was overriding the ≤900 px single-column layout, squeezing content to ~118 px at 360 px width; fixed by scoping the rule and adding overflow guards. `.edu-latin` no longer uses `white-space: nowrap` (it made whole English paragraphs unbreakable).
12. **Test robustness**: the three whole-catalogue tests now have 30 s timeouts instead of the 5 s default.

---

## 5. Commands run and results

| Check | Command | Result |
|---|---|---|
| TypeScript | `npx tsc --noEmit` | Pass, no output |
| Full test suite | `npx vitest run` | 59 test files passed; 698–702 tests passed (count varies between runs because one worker's unhandled error can interrupt reporting); 0 failed. Vitest reported **1 unhandled environment error**: `EPERM: operation not permitted, open C:\Users\muqta\AppData\Local\Temp\...\ssr\...` while writing its SSR transform cache in the sandbox. Not a test assertion failure. |
| New grading tests | `npx vitest run src/content/grading.test.ts` | 12/12 passed |
| Content/batch tests | `npx vitest run src/content/batch5.test.ts src/content/batch6.test.ts src/content/assessment.test.ts src/content/questions.test.ts` | 17/17 passed |
| KaTeX render of every guide | `npx vitest run src/content/core-guides.test.ts` | 10/10 passed (all display and inline maths render) |
| Production build | `npx vite build --outDir dist-audit --emptyOutDir false` | Pass; main entry 202.14 kB (gzip 67.19 kB), lazy chunks listed in §2.4 |
| 97-planet browser walkthrough | `node scripts/walkthrough.mjs` (headless Chrome, 1440×900) | **97/97 loaded**, 0 rendered KaTeX errors, 0 console errors, 0 page errors, 0 horizontal document overflow; 376 s total. Results: `scripts/walkthrough_results.json` |
| Responsive checks | `node scripts/responsive.mjs` (360/390/768/1024/1440 px, landing + probability planet) | 0 document horizontal overflow at all 10 width/page combinations after the CSS fixes; screenshots `.artifacts/resp-*.png`; results `scripts/responsive_results.json` |
| DOI verification | Crossref API, 83 unique DOIs | 83/83 resolved with matching titles; log `scripts/doi_check.json` |
| Worked-number verification | Python recomputation | All numbers listed in §2.5 agree with the text |

Notes:
- `npm run build` was not retried after the sandbox blocked Vite's default deletion of `dist/assets`; the same `tsc --noEmit && vite build` pipeline was verified via `npx tsc --noEmit` plus `vite build --outDir dist-audit --emptyOutDir false`. The output directory is a sandbox workaround, not a code change.
- The browser walkthrough verified loading, rendering, math rendering, assessment presence and horizontal overflow. It did not click through every control in every lab on every planet.

---

## 6. Remaining gaps and unverified items

1. **Academic review is incomplete for 92 of 97 planets.** Their guides pass the structural audit and render correctly, but their mathematical claims, derivations and examples have not been line-by-line verified in this pass.
2. **68 guides are under 500 words**, mostly the later Simulation, Visualization, What-If, Python, Applications and Assessment planets (e.g. `progress` 91, `quizzes` 103, `numerical` 115, `viva` 117, `matplotlib` 119, `numpy` 120). They are structurally valid but do not yet provide the 10-stage depth requested. 72 guides lack at least one of the six chapter kinds.
3. **Interactive labs:** all 51 labs render under the existing render test and the 97-planet walkthrough, but controls, edge cases, determinism, touch support and numerical correctness of each lab were not individually audited in this pass.
4. **Assessment interaction depth:** automated grading logic and the full question bank are tested; a full keyboard/screen-reader walkthrough of every assessment control, and grading persistence across every planet, was not exhaustively exercised in a browser.
5. **References:** all 83 unique DOIs resolve via Crossref and no placeholder markers remain; non-DOI references (books without DOIs, documentation URLs) were only spot-checked and may contain link rot or edition mismatches.
6. **Deployment:** the provided Vercel URLs returned `DEPLOYMENT_NOT_FOUND`; nothing was pushed or deployed. The branch exists locally only unless pushed explicitly.
7. **Browser coverage:** responsive screenshots were taken for landing and the `probability` planet only; the 97-planet walkthrough was at 1440×900. Mobile behaviour of the other 96 planets is inferred from the shared layout fix, not individually screenshotted.
8. **Vitest environment error:** the unhandled `EPERM` in the sandbox Temp directory may recur in this environment; rerunning or running with a writable `TMPDIR` should clear it.

---

## 7. Apply and test

```bash
git checkout feature/premium-academic-universe
npm ci
npm test                         # vitest run
npx tsc --noEmit
npx vite build --outDir dist-audit --emptyOutDir false   # or `npm run build` outside this sandbox
npm run dev                      # http://127.0.0.1:5173
```

To regenerate the audit and verification artifacts (with the dev server running on 127.0.0.1:5173 for the browser scripts):

```bash
npx vite-node scripts/audit_planets.ts
npx vite-node scripts/make_routes.ts
node scripts/walkthrough.mjs
node scripts/responsive.mjs
```

---

## 8. Changed and added files

Modified (65 paths including content files): `package.json`, `package-lock.json` (added Playwright dev dependency), `src/App.tsx`, `src/index.css`, `src/pages/LandingPage.tsx`, `src/data/universe.ts`, `src/components/edu/Quiz.tsx`, `src/components/edu/edu.css`, `src/components/planet/Assessment.tsx`, `src/components/planet/LearningPath.tsx`, `src/components/planet/PlanetExperience.tsx`, `src/components/planet/planet.css`, `src/content/progress.ts`, `src/content/questions.ts`, `src/content/types.ts`, `src/content/questions.test.ts`, `src/content/core-guides.test.ts`, `src/content/algorithms/helpers.ts`, the rewritten Mathematics guides (`linear-algebra.en.ts`, `vectors-matrices.en.ts`, `calculus.en.ts`, `probability.en.ts`, `statistics.en.ts`), and 36 guide files with reference replacements (full list via `git diff --name-only`).

Added: `src/styles/premium.css`, `src/components/SplashScreen.tsx`, `src/three/SplashScene.tsx`, `src/content/grading.test.ts`, `docs/PREMIUM_UPGRADE_2026.md`, `docs/VERIFICATION_LEDGER_2026.csv`, and verification helpers under `scripts/` (`audit_planets.ts`, `make_routes.ts`, `walkthrough.mjs`, `responsive.mjs`, `doi_check.json`, `planet_audit_raw.json`, `routes.json`, `walkthrough_results.json`, `responsive_results.json`, plus probe scripts and screenshot scripts). Screenshots are in `.artifacts/` (untracked) and the alternate build output is in `dist-audit/` (untracked).

# NEURALIS — Urdu knowledge universe: handoff (milestone 2 in progress)

Branch: `feature/urdu-knowledge` (from `main`). Do NOT push to `main` without review. Baseline before work: tsc clean, 32 tests, build OK.

## Status
- Architecture: DONE (reader, renderers, audit, registry, live checklist at `/#/readiness`, generated `docs/URDU_CONTENT_STATUS.md`).
- Planets with complete Urdu content: **2 / 97** — `knn` and `naive-bayes` (9 chapters, 14 equations, 7 tables, 4 charts, 7 solved examples, 9 quiz items, 8 exercises, ~2,500 Urdu words, lab embedded). `knn` (reference planet: 9 chapters, 16 equations, 10 tables, 5 charts, 7 solved examples, 10-question quiz, 9 exercises, embedded lab).
- Pending: 95. Remaining labs (linear-regression, logistic-regression, decision-tree, kmeans, pca) are untouched and still work.

## Architecture
- `src/content/types.ts` — data model (Chapter, Block: p/h3/eq/def/note/list/table/chart/example/code/details/quiz/exercises/lab/refs).
- `src/content/<galaxy>/<planet>.ts` + `<planet>/chN.ts` — content only. Inline syntax: `$tex$`, `**bold**`. Use `String.raw` for any string with LaTeX.
- `src/content/registry.ts` — `CONTENT` (lazy loaders) and `CONTENT_STATUS`. Set `'complete'` only if the audit passes.
- `src/content/audit.ts` — objective rubric. Complete = chapter kinds fundamentals/concepts/math/advanced/applications/practice, eq>=8, tables>=4, charts>=3, examples>=4, quiz>=8, exercises>=6, >=2500 Urdu words, no structural problems, lab chapter iff the planet has a lab.
- `src/components/edu/*` — Reader (RTL, chapter TOC), Blocks, Rich (KaTeX inline/display as LTR islands, Latin terms isolated), Chart (SVG, optional sliders), Quiz. Lazy-loaded (`StudyPlanet`) so the 3D bundle is unchanged. Font: Noto Naskh Arabic.
- `src/pages/PlanetPage.tsx` — renders the reader when the planet is in `CONTENT`, otherwise the old behaviour (lab or placeholder). `universe.ts` and all 3D code are untouched (`universe.test.ts` still asserts the original statuses).
- Tests: `registry.test.ts` (structure + honest status), `render.test.tsx` (every chapter renders, no KaTeX errors).

## Adding a planet (procedure)
1. Create `src/content/<galaxy>/<id>.ts` (+ chapter files). Charts must come from real formulas or computations via `src/ml/*`; never invent numbers, datasets, results or references (cite only sources you are certain exist).
2. Register in `CONTENT` and `CONTENT_STATUS` (start as `'partial'`).
3. If the planet has a lab (`lab` in universe.ts) include a `{t:'lab'}` block; otherwise do not.
4. `npx tsc --noEmit && npx vitest run && npm run build`; then promote to `'complete'` only if tests pass.
5. Regenerate checklist: `npx vite-node scripts_status.ts > docs/URDU_CONTENT_STATUS.md`.

## Content-type guidance for the 97 planets
Algorithms (11): same 9-chapter pattern as kNN. Math Foundations (12) and Data Science (12): textbook chapters. Artifacts/Visualization/Simulation/What-If/Applications/Python/Assessment: Urdu documentation + the functional tool (new interactive components still need to be built; do not mark complete until they exist).

## Next steps (in order)
Linear Regression, Logistic Regression, Decision Trees, k-Means, PCA (labs exist; Naive Bayes done) → SVM, Random Forests, Manifold Learning, Face Detection → Mathematical Foundations galaxy → Data Science → remaining galaxies.

## User preferences
Urdu is the educational language; keep English technical terms; premium academic UI; explain mathematics for understanding (concept, formula, variables, interpretation, how to explain to a professor). Update this handoff after each milestone.

## Chapter template that passes the audit (copy from naive-bayes)
intro(fundamentals) → concepts → math → concepts → concepts → lab → advanced (+refs) → applications (+code) → practice. Verify every number in examples with a script before writing it; label illustrative data as illustrative. Note the audit's word threshold is close to the floor for naive-bayes; prefer more prose in new planets.

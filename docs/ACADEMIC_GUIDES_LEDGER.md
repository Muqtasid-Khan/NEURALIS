# Universal academic guides: ledger

> **Historical snapshot.** This document records an earlier 97-planet pass (before `dactylovox`, `fmcg-demand` and `predictive-maintenance` were added). The universe now contains **100** planets; current counts live in [README.md](../README.md) and [PLANET_ANIMATION_IDENTITIES.md](./PLANET_ANIMATION_IDENTITIES.md). Numbers below are kept as the historical record.
Branch `feature/universal-academic-guides`, from main 5dae455. Registry: 97 planets.
- Baseline: 59 guided, 38 missing (all 12 Mathematics planets already guided).
- Added (partial, academic review pending): threshold, learning-rate, probability-sim.
- Now: 62 guided, 35 missing. Existing 59 guides: not yet audited.

Missing: regression-sim, clustering-sim, overfitting-sim, validation-sim, hyperparameter-sim, performance-sim, playground, hyperparameter-explorer, model-comparison, scaling-experiments, noise-experiments, complexity-experiments, initialization, sensitivity, healthcare, finance, education, business, image-recognition, case-studies, python-basics, numpy, pandas, matplotlib, model-implementation, code-examples, python-lab, mcq, numerical, algorithm-questions, math-challenges, quizzes, feedback, viva, progress.

## feature/noesitara-final-completion (from main 108fd94)
Added (partial): regression-sim, clustering-sim, overfitting-sim, validation-sim. Now 66 guided, 31 missing (this supersedes the list above).

## feature/complete-academic-guides (from main 71a7488)
Added (partial): hyperparameter-sim, performance-sim, initialization, sensitivity. 70 guided, 27 missing; see FINAL_97_PLANET_AUDIT.md.

## feature/remaining-guides-fixes
ROC generated from scores; initialization assumptions corrected. Added (partial): scaling-experiments, noise-experiments. 72 guided, 25 missing (see audit).

## feature/what-if-guides
Added (partial): playground, hyperparameter-explorer, model-comparison, complexity-experiments. 76 guided, 21 missing.

## feature/applications-guides (on PR #50 head)
Added (partial): healthcare, finance, education, business, image-recognition, case-studies. 82 guided, 15 missing.

## feature/python-planets (on PR #51 head 51ea83d)
Added (partial): python-basics, numpy, pandas, matplotlib, model-implementation, code-examples, python-lab. 89 guided, 8 missing (Assessment).

## feature/assessment-planets (on PR #52)
Added (partial): mcq, numerical, algorithm-questions, math-challenges, quizzes, feedback, viva, progress. 97/97 structurally guided, 0 fully verified.

## feature/premium-academic-universe (2026-12-27 audit pass)
- Base: `origin/feature/applications-guides` at 26057c4 (includes PR #53). 97/97 guides structurally valid (`audit(guide, hasLab).problems` empty), 51/51 labs wired.
- Deep academic revision completed (rewritten, worked numbers re-computed, KaTeX render verified): `linear-algebra`, `vectors-matrices`, `calculus`, `probability`, `statistics`. All six chapter kinds now present in 25/97 guides.
- References: 37 unverified placeholders removed across 36 guide files; 297 references total, 0 placeholders, 0 guides with zero references; 83 unique DOIs checked against Crossref, 83/83 resolved. Non-DOI references spot-checked only.
- Automated browser walkthrough: 97/97 routes loaded, 0 rendered KaTeX errors, 0 console/page errors, 0 horizontal overflow at 1440x900; responsive check (landing + probability) at 360/390/768/1024/1440 px showed 0 horizontal document overflow.
- Still NOT academically verified: 92/97 planets (line-by-line mathematical review), 51/51 labs (control/edge-case correctness audit), 68 guides under 500 words, 72 guides missing at least one chapter kind.
- Full details and limitations: `docs/PREMIUM_UPGRADE_2026.md`; per-planet ledger: `docs/VERIFICATION_LEDGER_2026.csv`.

# NEURALIS — Learning-content implementation handoff

> **Historical snapshot.** This document records an earlier 97-planet pass (before `dactylovox`, `fmcg-demand` and `predictive-maintenance` were added). The universe now contains **100** planets; current counts live in [README.md](../README.md) and [PLANET_ANIMATION_IDENTITIES.md](./PLANET_ANIMATION_IDENTITIES.md). Numbers below are kept as the historical record.

Working branch: `feature/urdu-knowledge-integration`. Keep `main` untouched until the owner reviews and merges the pull request.

## Current verified repository state
- Universe catalogue: 97 planets across 10 galaxies.
- Existing registered study guides: `knn` and `naive-bayes`; both are legacy Urdu content.
- The lesson reader, block renderer, audit, registry, and live readiness checklist are present.
- The original implementation incorrectly treated Urdu script as a required quality signal. This has been replaced with language-neutral word counting and an explicit English/Urdu language model.
- English is the default for new content. Urdu remains supported as an optional language and the two existing guides are preserved.
- The readiness page and checklist now use language-neutral terminology.
- Direct GitHub API commits have been made to this branch. No local TypeScript, Vitest, or production build has been executed by this connector; do not claim those checks passed until CI or a local run confirms them.

## Content model
- `src/content/types.ts`: `ContentLanguage = 'en' | 'ur'`; language-aware `PlanetContent` with English-first `title` and `subtitle`, plus legacy `titleUr` and `subtitleUr`.
- `src/content/<galaxy>/<planet>.ts`: lazy-loaded planet content.
- `src/content/registry.ts`: `CONTENT` loaders and `CONTENT_STATUS`.
- `src/content/audit.ts`: language-neutral audit for chapter coverage, equations, tables, charts, worked examples, quizzes, exercises, word count, math delimiters, and lab consistency.
- `src/components/edu/Reader.tsx`: chooses LTR English or RTL Urdu from the content language.
- `src/components/edu/Blocks.tsx`: localizes reader labels while preserving shared content blocks.
- `src/components/edu/edu.css`: English-first typography with Urdu font support.
- `src/pages/Readiness.tsx`: live 97-planet status.
- `scripts_status.ts`: generates `docs/CONTENT_STATUS.md`.

## Completion policy
A planet must not be marked complete merely because a page, description, or lab exists. The content should teach the concept from fundamentals through advanced reasoning and applications, include mathematically correct derivations, reproducible numerical examples, meaningful computed visualizations, code where relevant, at least 8 quiz questions and 6 exercises with answers, and all required chapter kinds. If a planet has an existing lab, its reader must embed that lab. Mark it `partial` until the content and required implementation are actually present and verified.

## Authoring sequence
1. Preserve the existing kNN and Naive Bayes material.
2. Complete the algorithm galaxy in a coherent order: Linear Regression, Logistic Regression, Decision Trees, k-Means, PCA, then SVM, Random Forests, Manifold Learning, and Face Detection.
3. Build the mathematics and data-science foundations that support those algorithms.
4. Implement each artifact, visualization, simulator, comparison tool, application, Python tool, and assessment planet as an actual usable experience—not just descriptive prose.
5. Add tests for every new content module; run typecheck, tests, and production build before promoting statuses.

## Educational standard
Write in clear academic English by default. Define every symbol, explain assumptions, show derivations step by step, distinguish illustrative examples from measured data, show units where relevant, explain what results mean, discuss limitations and failure modes, and include references only when the source is known and verifiable. Keep the existing premium Neuralis visual identity and lazy-load lesson content so the 3D universe does not pay the initial bundle cost.

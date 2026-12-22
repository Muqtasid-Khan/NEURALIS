# NOESITARA
From Mathematics to Machine Intelligence. MATH 461 website competition project (Muqtasid Khan, BS-M-23-27).

## Run
```bash
npm install
npm run dev
npm test
npm run build
``

## Learning content
NOESITARA contains 97 planets across 10 galaxies. The lesson reader supports English and Urdu; **English is the default for all new educational content**, while existing Urdu lessons remain supported. Planet status is intentionally conservative: a planet is not marked complete until its content passes the structural and depth audit.

Open `/#/readiness` in the app for the live implementation checklist.

## Content architecture
- `src/content/types.ts`: language-aware lesson and block types.
- `src/content/registry.ts`: lazy-loaded planet content and honest completion status.
- `src/content/audit.ts`: language-neutral completeness and structure checks.
- `src/components/edu/`: responsive reader, mathematical rendering, charts, quizzes and worked examples.
- `scripts_status.ts`: generates the planet content checklist.

## Current scope
The first two planets, k-Nearest Neighbors and Naive Bayes, contain the existing full Urdu study guides. The reader and audit are being made English-first so the remaining curriculum can be authored in English without being incorrectly rejected. A registered planet is not automatically a completed planet.

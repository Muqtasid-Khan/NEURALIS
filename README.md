# NOESITARA
**A Universe of Knowledge. A Galaxy of Discovery.**

NOESITARA is an immersive machine-learning learning universe that turns the journey from mathematical foundations to intelligent models into an exploration across galaxies and planets.

The name is coined from Greek *noesis* (understanding and intellect) and Persian *sitara* (star). Its identity represents understanding and discovery across a universe of stars.

## Run
```bash
npm install
npm run dev
npm test
npm run build
```

## Learning universe
NOESITARA contains 97 planned learning planets across 10 galaxies. **The learning experience is English-only.** A planet's presence in the universe does not mean its academic guide is complete. The registry lists only planets with an available English guide, and completion status remains conservative.

Open `/#/readiness` in the app for the implementation checklist.

## Content architecture
- `src/content/types.ts`: lesson and block types.
- `src/content/registry.ts`: lazy-loaded English planet guides and honest completion status.
- `src/content/audit.ts`: structural completeness checks; it does not replace academic review.
- `src/components/edu/`: responsive reader, mathematical rendering, charts, quizzes and worked examples.
- `scripts_status.ts`: generates the planet content checklist.

## Current scope
English guides are registered for k-Nearest Neighbors and Naive Bayes. Both remain marked **partial** until they pass the project's full academic review. The structural audit checks content shape and minimum components; it cannot certify mathematical correctness, pedagogical quality, empirical validity, or reference accuracy. A registered planet is not automatically a completed planet.

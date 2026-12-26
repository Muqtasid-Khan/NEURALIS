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

## Current status

Counts below were derived from `src/content/registry.ts` and `src/data/universe.ts` at commit `1280051c` (26 December 2026), before Batch 11. Batch 11 is owned by another session and will change these counts when it is merged.

| Category | Count | Meaning |
|---|---:|---|
| Planned planets | 97 | 10 galaxies in the catalogue |
| English guides registered | 47 | Planets 1–47; all marked `partial` |
| Planets with an interactive lab | 40 | Lab key present in the catalogue and registered in the lab map |
| Registered guides without a lab | 7 | `manifold-learning`, `linear-algebra`, `probability`, `statistics`, `calculus`, `optimization`, `vectors-matrices` |
| Planets without a guide | 50 | Planets 48–97; Batch 11 territory |
| Academically verified guides | 0 | No guide has passed human academic review |
| Structurally tested guides | 47 | Every registered guide is loaded and checked by the test suite; this is not academic verification |
| Guides passing all numeric audit thresholds | 13 | Structural only: kNN plus 12 Batch 8 guides; status remains `partial` |

The structural audit checks content shape and minimum components; it cannot certify mathematical correctness, pedagogical quality, empirical validity, or reference accuracy. A registered planet is not automatically a completed planet. See `docs/reviews/ACADEMIC_REVIEW.md` for the focused academic review and `docs/reviews/VIVA_NOTES.md` for an implementation-grounded viva guide.

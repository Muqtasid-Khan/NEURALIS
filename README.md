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
NOESITARA contains 100 planned learning planets across 10 galaxies. **The learning experience is English-only.** A planet's presence in the universe does not mean its academic guide is complete. The registry lists only planets with an available English guide, and completion status remains conservative.

Requirement-level readiness counts are not published in the app; evidence-based status counts are given below.

## Content architecture
- `src/content/types.ts`: lesson and block types.
- `src/content/registry.ts`: lazy-loaded English planet guides and honest completion status.
- `src/content/audit.ts`: structural completeness checks; it does not replace academic review.
- `src/components/edu/`: responsive reader, mathematical rendering, charts, quizzes and worked examples.
- `scripts_status.ts`: generates the planet content checklist.

## Current status

Counts below were derived from `src/content/registry.ts` and `src/data/universe.ts` after the 100-planet expansion of 27 December 2026, which added `fmcg-demand` (Digital Artifacts) and `predictive-maintenance` (Applications) on branch `feat/planet-animation-identities`.

| Category | Count | Meaning |
|---|---:|---|
| Planned planets | 100 | 10 galaxies in the catalogue |
| English guides registered | 100 | Every planet has a registered guide; all marked `partial` |
| Planets with an interactive lab | 54 | Every registered lab is attached to exactly one planet |
| Registered guides without a lab | 46 | Guides whose planet has no interactive lab |
| Planets without a guide | 0 | Every registered planet has an English guide |
| Academically verified guides | 0 | No guide has passed human academic review |
| Structurally tested guides | 100 | Every registered guide is loaded and checked by the test suite; this is not academic verification |
| Guides passing all numeric audit thresholds | Not re-measured | Earlier passes reported 13; structural audit only, status remains `partial` |

All registered guides, including the two new planets, remain `partial`; they still need human academic review. The structural audit checks content shape and minimum components; it cannot certify mathematical correctness, pedagogical quality, empirical validity, or reference accuracy. A registered planet is not automatically a completed planet. See `docs/reviews/ACADEMIC_REVIEW.md` for the focused academic review and `docs/reviews/VIVA_NOTES.md` for an implementation-grounded viva guide.

# NOESITARA — Planet Interior Professionalisation (branch `feature/planet-interior-premium`)

> **Historical snapshot.** This document records an earlier 97-planet pass (before `dactylovox`, `fmcg-demand` and `predictive-maintenance` were added). The universe now contains **100** planets; current counts live in [README.md](../README.md) and [PLANET_ANIMATION_IDENTITIES.md](./PLANET_ANIMATION_IDENTITIES.md). Numbers below are kept as the historical record.

Scope: the interior of all 97 planets (reader, section navigation, assessment, checkpoint quiz, footer, responsive behaviour, motion). The outer universe, landing page, galaxies, labs, routes, content and grading logic were not redesigned. Nothing in this branch is pushed, merged or deployed.

## 1. Design direction

- Shared "research monograph + examination sheet" system built from the existing tokens (`--bg`, `--panel`, `--text`, `--accent`, `--accent-2`, `--ok`, `--bad`, fonts `--font-display` / `--font-sans` / `--font-mono`). No new palette, no new dependency.
- Reader: single centred measure (`76ch`) inside an `80rem` shell. Ruled definition/theorem blocks, hairline equation plates with a short accent bar and their own horizontal scroller, hairline tables, ruled worked examples, squared code plates, numbered exercises. No uniform card radius on every block.
- Assessment and checkpoint quiz: flat, numbered examination items separated by hairlines, ruled answer rows with an inset left rule for selected / correct / incorrect states, rectangular segmented Practice/Examination control, restrained feedback blocks and a ruled attempt summary.
- Planet navigation: one `Planet Contents` control (sections + chapters in one panel). The permanent `PLANET NAVIGATION` sidebar, the reader's desktop `Contents` sidebar, the mobile `<details>` table of contents and the floating `Page contents` disclosure were removed after confirming the panel covers their functions.
- Footer: logo, "Designed & developed by Muqtasid Khan" and "Powered by mathematics and curiosity" stacked on one vertical axis, placed after every planet section (including the assessment) as the final block of the page.

## 2. Changed and added files

| File | Change |
| --- | --- |
| `src/components/planet/planetNav.ts` (new) | Section list, chapter request/state event bus, `scrollBehaviorFor` (nearby jumps smooth, far jumps immediate, reduced motion always immediate). |
| `src/components/planet/PlanetContents.tsx` (new) | Single `Planet Contents` button + dialog panel: sections with scroll-spy, chapters loaded lazily from `GUIDES`, active chapter highlight, Escape / outside click / focus restore, `inert` when closed, mobile full-width sheet. |
| `src/components/planet/PlanetFooter.tsx` (new) | End navigation (`Back to <galaxy>`, `Universe`) + centred brand footer, rendered by `PlanetPage` after `<Assessment />`. |
| `src/components/planet/PageContents.tsx` | Deleted (old floating bottom-right `Page contents`). |
| `src/pages/PlanetPage.tsx` | Wires `PlanetContents` and `PlanetFooter`; section order unchanged otherwise. |
| `src/components/planet/PlanetExperience.tsx` | Removed the permanent sidebar, end navigation and footer; content column centred at `1120px`. |
| `src/components/planet/planet.css` | Footer stack (flex column, centred), `.pw-tail` wrapper with FAB clearance (`76px` desktop, `82px` mobile), contents FAB/panel styles, refined hero/cards/section rhythm. |
| `src/components/edu/Reader.tsx` | Single-column reader; no sidebar or mobile TOC; `planetId` prop; chapter heading with `Chapter NN / NN · kind`; announces current chapter; takes pending chapter requests. |
| `src/components/edu/Blocks.tsx` | Definition/note body wrapper, example rows with a dedicated formula cell inside `.edu-eqscroll`, structural markup for the ruled styles. Content text untouched. |
| `src/components/edu/StudyPlanet.tsx` | Passes `planetId` to `Reader`. |
| `src/components/edu/edu.css` | Rewritten as the monograph edition (equation plates, ruled boxes, tables, examples, exercises, code, details, pager, mobile and reduced-motion rules). |
| `src/styles/premium.css` | Appended final "formal examination sheet" block for `.ns-assess*`, `.ns-mode*`, `.ns-level*`, `.ns-progress*`, `.ns-qcard`, `.ns-options/.ns-option`, `.ns-feedback`, `.ns-input`, `.ns-btn`, `.ns-result`, `.ns-breakdown`, `.ns-history*`, `.ns-quiz*`. |
| `src/components/planet/PlanetAtmosphere.tsx`, `atmosphere.css` | Toggle moved to the bottom-left as a restrained mono chip with a status dot; removed the `✧` glyph. |

Not modified: `src/components/planet/Assessment.tsx` (grading, level ordering, modes, numeric parsing, saved results), `src/components/edu/Quiz.tsx`, all question banks, guides, labs, routes, data files. Visual changes to the assessment and quiz are CSS only.

## 3. Verification results

Commands run on this branch after the final edit:

| Check | Result |
| --- | --- |
| `npx tsc --noEmit` | Clean. |
| `npx vitest run` | 60 files, 710 tests passed. (One earlier run collected 59/701 while the production build ran in the same shell; reruns consistently report 60/710.) |
| `npx vite build --outDir dist-audit --emptyOutDir false` | Built successfully (default `npm run build` is blocked by this sandbox when emptying `dist/assets`). |
| `node scripts/walkthrough.mjs` (97 planets + 5 responsive widths) | 97/97 routes OK, 0 KaTeX errors, max horizontal overflow 0, 0 planets with console errors, 0 with page errors; responsive block overflow 0 at 360/390/768/1024/1440. |
| `node scripts/interior_verify.mjs` (deep interior checks) | All checks below passed; raw data in `scripts/interior_verify_results.json`, screenshots in `.artifacts/interior/`. |

### Footer alignment (measured with `getBoundingClientRect`, probability planet)

All values are px offsets from the footer's own centre and from the viewport centre (`documentElement.clientWidth / 2`).

| Width | Logo offset (footer / viewport) | Line 1 offset | Line 2 offset | Logo height | FAB overlaps footer content | Gap to document end | Footer after assessment & pathway |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 360 | 0 / 0 | 0 | −0.01 | 18 | no | 82 | yes |
| 390 | 0 / 0 | 0 | −0.01 | 18 | no | 82 | yes |
| 768 | 0 / 0 | −0.01 | 0 | 20 | no | 76 | yes |
| 1024 | 0 / 0 | −0.01 | 0 | 20 | no | 76 | yes |
| 1440 | 0 / 0 | −0.01 | 0 | 20 | no | 77 | yes |
| 1440 (light theme) | 0 / 0 | −0.01 | 0 | 20 | no | 77 | yes |

Footer is a plain flex column (`align-items: center`, `text-align: center`) with no transforms or positional offsets. The fixed contents button never intersects the logo, the two lines or the end-navigation links; the bottom-left atmosphere toggle never intersects the end navigation or the FAB.

### Planet Contents

- Exactly one planet-level contents button; old navigation nodes absent (`pw-sidebar`, `edu-side`, `edu-mtoc`, `edu-layout details`, `Page contents`: all 0).
- Panel lists 8 sections and, once the guide module resolves, 6 chapters for probability (with kind labels).
- Chapter jump (chapter 4): heading changes `Chapter 01 / 06 · Fundamentals` → `Chapter 04 / 06 · Advanced`, panel closes, reader top aligns to viewport (`.edu` top 0.2), active chapter highlighted on reopen.
- Section jump (Assessment): lands with `#assessment` top at −0.4, panel closes, scroll-spy marks Assessment active.
- Escape closes and restores focus to the button; outside pointer click closes; Enter opens, Tab moves into the panel (`.pc-close`), Escape restores focus.
- Closed panel: `inert`, `visibility: hidden`, `pointer-events: none`; its buttons cannot take focus.
- Mobile panel bounds: 360 → 10–350 px (within 360), 390 → 10–380, 768 → 368–748; no page overflow; chapter jump from the panel works at all three widths.

### Assessment and quiz (probability, then knn for the checkpoint quiz)

- Initial state: 14 questions, levels `All levels 14 / Concept 8 / Basic 2 / Intermediate 2 / Challenge 2`, modes `Practice` / `Examination`, progress `0/13`, 19 KaTeX nodes inside the assessment, 0 KaTeX errors.
- Practice, multiple choice: selecting option B reveals feedback (`data-ok=false`), marks `bad` / `ok` states correctly (B bad, D ok), progress `1/13`.
- Practice, numeric: `abc` sets `aria-invalid=true`; `0` sets `aria-invalid=false`; "Check answer" reveals worked feedback; progress `2/13`.
- Examination: switching resets progress to `0/13`, hides feedback and reveal buttons, shows "Submit examination"; selecting an option gives no feedback and no revealed card; submitting shows the attempt summary (`0/13`, 0 %, breakdown Basic 0/2, Intermediate 0/2, Challenge 0/1), 14 question marks and 14 worked feedback blocks; "Start again" clears the summary and progress.
- Checkpoint quiz (knn, final chapter): 8 questions; answering disables all options of that question, shows the explanation block and updates the score/status line; 0 KaTeX errors.
- Mobile (360): assessment option heights 46 px (one wrapped option 66.2 px), numeric input 42 px, assessment buttons 40 px, contents button 38 px.

### Other checks

- Horizontal overflow: 0 at 360/390/768/1024/1440. Equation/table/code scrollers at 360 and 390: 3 of 4 equation scrollers scroll horizontally (`overflow-x: auto`), none clipped or non-scrollable; at ≥768 none need to scroll.
- KaTeX on the planet page: 63 `.katex` nodes, 0 `.katex-error`.
- Light theme: toggles, screenshots captured for reader, assessment, footer and contents; toggles back to dark.
- Reduced motion (emulated `prefers-reduced-motion: reduce`): panel, button, chevron and item transition durations are `0s`; chapter jump is immediate.
- Console errors 0, page errors 0 during the interior verification run.

## 4. Issues that could not be verified

- Only headless Chrome (software rendering via SwiftShader) was available. Safari, Firefox, real iOS/Android devices and physical touch input were not tested.
- Screen-reader behaviour (NVDA/JAWS/VoiceOver) was not tested with real assistive technology; keyboard focus order and ARIA state were verified programmatically only.
- Headless software rendering makes the first frames after a click slow, so panel-open transitions and smooth scrolls were verified by waiting on DOM state (`data-open`, computed `visibility`, scroll position) rather than by frame timing. Motion timing on real hardware was not measured.
- Visual review covered the probability planet (all widths, both themes) and the knn checkpoint quiz, plus the automated DOM checks across all 97 planets. Subject-specific styling of the other 95 planet interiors was not reviewed screenshot by screenshot.
- The mobile top navigation of the outer shell (global galaxy links) still clips its last items at 360 px inside its own bar; it was left untouched because the outer universe was out of scope for this pass.
- Legacy `.pw-sidebar*` / `.pw-section-link` rules remain in `planet.css` as unused CSS; they are harmless but not yet removed.

## 5. Reproduce

```bash
git checkout feature/planet-interior-premium
npx tsc --noEmit
npx vitest run
npx vite build --outDir dist-audit --emptyOutDir false
npm run dev                                  # in another terminal, 127.0.0.1:5173
node scripts/interior_verify.mjs             # footer, contents, assessment, quiz, responsive, themes
node scripts/walkthrough.mjs                 # all 97 planet routes + responsive sweep
```

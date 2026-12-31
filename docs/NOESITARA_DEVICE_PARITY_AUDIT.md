# NOESITARA — Desktop / Mobile Parity Audit

**Reported problem.** The laptop showed 100 planets; a phone showed 97, and some Artifacts content
(the "Decision" panels) appeared to be missing on mobile.

**Scope.** Registry, routing, CMS statistics, responsive CSS, the Artifacts galaxy and its
laboratories, and the automated verification tooling. Audited against `main` at `44b1206`
(PR #99–#104 merged). All checks were re-run after the fixes on branch
`fix/device-parity-100-planets`.

---

## 1. Root cause of the 100-versus-97 discrepancy

The universe registry (`src/data/universe.ts`) has held **100 planets across 10 galaxies** since the
100-planet expansion. Every registry — guides, knowledge dossiers, biomes, atmospheres, signatures,
weather, curriculum units, labs/probes — covers all 100, and no component filters planets by
viewport, pointer type, quality tier or WebGL support.

The number **97 was a stale hard-coded statistic**, not a missing set of planets:

| Where | What it contained | Effect |
|---|---|---|
| `api/_schema.ts` → `FIELDS['intro.stat1'].value` | `'97 PLANETS'` | Default CMS content and the fallback when `/api/content` is unreachable |
| Production CMS document (`/api/content`, Vercel KV `noesitara:content`) | `published["intro.stat1"] = "97 PLANETS"` | Every client that loaded the CMS received the old count |
| `src/components/SplashScreen.tsx` | renders `{intro.stat1} · {intro.stat2} · {intro.stat3}` in the opening sequence | The opening sequence announced **"97 PLANETS · 10 GALAXIES · ONE OBSERVATORY"** |

Why it surfaced on the phone and not the laptop:

* The landing page itself computes the live count (`PLANET_COUNT` → `10 GALAXIES · 100 PLANETS`)
  on every device, so the laptop's landing view was always correct.
* The splash copy is rendered with `opacity: 0` and fades in after 3.5 s while the splash is
  dismissed at 5.4 s. On a phone with **Reduce Motion** enabled (iOS "Reduce Motion", Android
  "Remove animations") the stylesheet forces `.ns-splash.is-reduced .ns-splash-copy { opacity: 1 }`,
  so the stale **"97 PLANETS"** line is shown immediately and prominently. With motion enabled it
  only appears for the last ~1.9 s of the splash.

Evidence (Playwright, Chrome, 390 px + `prefers-reduced-motion: reduce`):

```
before:  splash = "97 PLANETS · 10 GALAXIES · ONE OBSERVATORY"   landing = "10 GALAXIES · 100 PLANETS"
after:   splash = "100 PLANETS · 10 GALAXIES · ONE OBSERVATORY"  landing = "10 GALAXIES · 100 PLANETS"
```

### The three planets the 97-planet snapshot lacked

The 97-planet snapshot predates the three planets added in the 100-planet expansion:

| Planet | Galaxy | Artifacts content that "appeared missing" |
|---|---|---|
| `dactylovox` — DactyloVox — Gesture-to-Speech Communication | Digital Artifacts | Interactive few-shot gesture classifier laboratory |
| `fmcg-demand` — FMCG Demand Intelligence & Replenishment | Digital Artifacts | **Recommended action** decision box + forecast / safety-stock charts |
| `predictive-maintenance` — Predictive Maintenance Intelligence | Applications | **Maintenance decision** (expected cost per operating day) card |

These three are exactly the Artifacts / decision content the report described. They exist on
`main` and render on mobile; they were missing from (a) the 97-era CMS statistic and (b) the
automated walkthrough route list (see §3).

### What was *not* the cause (checked and ruled out)

* No `matchMedia`, `pointer: coarse`, `tier === 'light'`, `hasWebGL()` or `failed` branch removes
  planets or educational content. Light-tier devices only reduce GPU work (pixel ratio, geometry
  segments, star counts, halo FX).
* No breakpoint hides planet cards, labs, the guide, the assessment or the Artifacts decision
  panels. The only mobile `display:none` rules hide sidebar labels, the footer blurb, the
  "Graphics" HUD button (it is offered inside the Planets index panel instead) and the landing
  hint line.
* All 100 planet routes exist in the router (`/galaxy/:gid/:pid`); `sitemap.xml` lists all 100.
* Production HTML is served with `Cache-Control: public, max-age=0, must-revalidate`, so a stale
  bundle is not expected to persist after a deployment.

---

## 2. Changes made

| File | Change |
|---|---|
| `api/_schema.ts` | `intro.stat1` default `'97 PLANETS'` → `'100 PLANETS'`. Added `UNIVERSE_SIZE` and `reconcileStats(content, planets, galaxies)`, which rewrites plain `"<n> PLANETS"` / `"<n> GALAXIES"` statistics that disagree with the live universe. |
| `api/_handler.ts` | `migrate()` applies `reconcileStats` to both the draft and the published CMS document on every read, so a KV document saved during the 97-planet era is returned as `"100 PLANETS"` without waiting for a manual republish. |
| `src/cms/stats.ts` (new) | `reconcileUniverseStats()` binds `reconcileStats` to `PLANET_COUNT` and `GALAXIES.length` from the registry. |
| `src/cms/useContent.ts` | Applies `reconcileUniverseStats` to both the fetched CMS content and the bundled fallback. Even if the remote CMS still says 97, the splash renders the live count. |
| `scripts/routes.json` | Regenerated from `src/data/universe.ts` (`scripts/make_routes.ts`): 97 → 100 routes. |
| `scripts/walkthrough.mjs` | Derives its route list directly from `src/data/universe.ts` (100 routes, 54 labs) instead of a JSON snapshot, so the walkthrough can never fall behind the registry again. |
| `.gitignore` | Ignores the local parity-verification build outputs (`dist-check/`, `dist-parity/`). |
| `src/cms/stats.test.ts` (new) | 6 tests: defaults/constants match the registry; `"97 PLANETS"` → `"100 PLANETS"`; stale galaxy counts; non-numeric copy untouched; a stored CMS document with `"97 PLANETS"` is served as `"100 PLANETS"` by the handler; unreachable CMS falls back to 100. |
| `src/data/parity.test.ts` (new) | 3 tests: 100 unique planets / routes / guides across 10 galaxies; every planet has guide, knowledge, biome, atmosphere, signature, weather, curriculum units and a lab or probe; the three post-97 planets are fully wired. |

No planet, guide, lab, visual component or layout was removed, renamed or simplified. Desktop
behaviour is unchanged apart from the corrected statistic.

---

## 3. Verification

Automated (Vitest, `--pool=forks --poolOptions.forks.singleFork`):

* `npx vitest run` → **77 files, 866 tests passed** (includes the 9 new tests).
* `npx tsc --noEmit` → clean.
* `npx vite build` → production build succeeds (output written to `dist-parity/`, which is
  git-ignored; the default `dist/` build was not run because clearing an existing `dist/` was
  blocked by the sandbox).

Browser checks (Playwright + installed Chrome, production preview build):

| Check | Viewports | Result |
|---|---|---|
| Landing page planet count | 320, 375, 390, 430, 1440 | `10 GALAXIES · 100 PLANETS` everywhere |
| Splash statistic (reduced motion + normal) | 390 (mobile), 1440 (desktop) | `100 PLANETS · 10 GALAXIES · ONE OBSERVATORY` |
| Galaxy HUD index vs registry | 1440, 375 | All 10 galaxies match: 11 + 10 + 12 + 12 + 10 + 10 + 10 + 9 + 8 + 8 = **100** |
| All 100 planet routes render (title, live lab/probe, guide, assessment, no horizontal overflow, no page errors) | 375 (mobile, touch) | 100/100 (99 in the batch run + `bayes` verified separately: title, lab controls, no errors) |
| Artifacts galaxy (10 planets): hidden lab text, clipped blocks, overflow, decision content visibility | 320, 375, 390, 430, 1440 | No hidden/clipped content, 0 px overflow; "Decision" / "Recommended action" / "Maintenance decision" visible at every width |
| Mobile navigation: Planets index → select → "Land on planet →" | 375 (touch) | All 10 Artifacts planets reachable and navigate to the right route |
| Desktop vs mobile rendered content (visible headings/paragraphs, lab controls, lab text, knowledge-path cards, resources, assessment questions) | 1440 vs 375 | 30 planets across all 10 galaxies (all 10 Artifacts planets, the three post-97 planets, and samples from every other galaxy): **0 differences** — no visible text missing on mobile, identical lab control counts and lab text, identical path-card / resource / assessment counts, 0 px overflow |
| No-WebGL fallback (list view) | 375 | `/universe` lists all 10 galaxies; galaxy list views list all planets (Artifacts 10, Applications 9, Mathematics 12) |

Key pages spot-checked at 320 / 375 / 390 / 430 / 1440 for overflow and errors: home, `/universe`,
`/galaxy/artifacts`, `/galaxy/mathematics`, `fmcg-demand`, `predictive-maintenance`, `statistics`
— 0 px horizontal overflow, 0 page errors.

---

## 4. Remaining limitations (honest notes)

* **No physical phone was tested.** Mobile behaviour was verified in Chrome at 320–430 px with
  touch emulation, `isMobile`, DPR 2 and reduced-motion emulation. Real iOS Safari / Android
  Chrome rendering (especially WebGL shader compilation) is not covered by these checks.
* **Production CMS data was not modified.** The KV document on Vercel still stores
  `"97 PLANETS"`; the deployed client reconciles it to the live registry count on load and the
  API rewrites it on read, so no republish is required. The admin editor will show `100 PLANETS`
  after the next read/save.
* **Desktop-vs-mobile DOM comparison is sampled.** All 100 planets were verified on mobile at
  375 px (and the Artifacts galaxy at five widths), but the side-by-side desktop/mobile content
  diff was run on 30 representative planets across all galaxies, not all 100, because each
  planet requires two full page loads with WebGL. `src/data/parity.test.ts` covers registry-level
  parity for all 100 in milliseconds.
* **`scripts/walkthrough_results.json`** is still the historical 97-route log. Running
  `node scripts/walkthrough.mjs` now walks all 100 routes; the stored results file was left as
  history rather than regenerated here.
* **`scripts/routes.json`** is kept regenerated (100 routes) for compatibility, but no script
  depends on it any more.
* **Perceived "97 planets" on a previously visited phone** can also come from a cached pre-100
  bundle from before the expansion. The production HTML already revalidates on every load; the
  corrected statistic removes the in-app inconsistency that made the old count visible.

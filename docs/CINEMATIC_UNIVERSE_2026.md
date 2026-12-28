# NOESITARA — Cinematic Interstellar Universe (2026)

Branch: `feature/interstellar-universe` (stacked on `feature/cinematic-audio`, i.e. PR #72 — no PR was merged or pushed to `main`).

This document records how the 10-galaxy / 97-planet 3D layer was rebuilt into a deep-space environment and what was verified.

## 1. Deep-space environment (`src/three/cosmos.tsx`)

| Element | What changed |
| --- | --- |
| `Nebula` | CPU-baked equirectangular sky (`bakeNebula`, 768×384 high / 512×256 balanced / 384×192 light). Adds a tilted galactic band, warm/cool dust clouds, dust lanes and a faint grain floor. Rendered on a back-side sphere that follows the camera and drifts slowly. Galaxy scenes pull the two cloud colours toward indigo/violet (`nebA`/`nebB`) so no galaxy reads as a coloured haze. |
| `Starfield` | 6 400–7 200 stars in one `Points` buffer with spectral colours (O/B/A/F/G/K/M), power-law magnitudes, differential rotation, twinkle (disabled with reduced motion) and soft diffraction spikes only on the brightest static stars. ~58 % of stars sit in a tilted galactic band. |
| `DeepField` | 15 distant galaxies (spiral discs, ellipticals, irregulars) at 88–176 units with negative angular speed (no twinkle, no spikes) plus faint smudges — real background depth instead of uniform dots. |
| `CosmicDust` | 140–170 near-field parallax motes drifting slowly around the camera for depth cueing. |
| `GalaxyHalo` | Soft additive billboard behind every galaxy (universe portals and host galaxies) so each object sits in a glow rather than floating on black. |
| `StarCorona` | Two additive corona layers with slow ray modulation around the galaxy's sun; the sun itself is now a photosphere shader (granulation, limb darkening, hot core) at radius 0.72 with a bright white core instead of a grey sphere. |
| `galaxyGeometry` | Spiral arms carry a stellar halo (7 % of points) and H II knots (pink) for a less synthetic look; `grand-spiral` adds an outer arm ring; point budget `GALAXY_POINTS = { full: 6800, low: 3600 }`. |
| Point shader | `PT_V/PT_F` add diffraction spikes (`vSpike`) only for large, in-focus, non-rotating sprites (galaxy cores) and a softer halo term; twinkle is gated by `uOmega`. |
| Post look | Film grain (`.stage::before`, SVG turbulence, 5.5 % overlay) and a deeper vignette in `src/index.css`. |

## 2. Planet identities — 11 surface models (`src/three/planets.tsx`, `src/three/environments.ts`)

`SEMANTIC` maps every one of the 97 planet ids to a `PlanetKind`; `GALAXY_BIAS` is a fallback for any unmapped id. Coverage (all 11 kinds in use): terran 8 · storm 10 · desert 7 · gas 4 · crystal 19 · aurora 12 · rocky 3 · data 19 · ice 4 · forge 10 · lava 1.

| Kind | Surface model (fragment shader) | Example planets |
| --- | --- | --- |
| `terran` | Oceans, continents, ice caps, specular water, drifting cloud deck | kNN, decision trees, dataset repository |
| `gas` | Zonal bands with shear turbulence and one great storm, 4 muted palettes | logistic regression, hyperparameter search |
| `rocky` | Ridged highlands, cratering, muted regolith | manifold learning, case studies |
| `ice` | Bright crust, fracture veins, glossy specular | calculus, regularization, missing values |
| `lava` | Cold basalt crust, thin glowing fractures (ridge-based, narrow), cooling glow | outliers |
| `desert` | Wind-stretched dunes and mineral staining | linear regression, house price, statistics, pandas |
| `crystal` | Faceted mineral crust, luminous veins, glints, strong specular | SVM, linear algebra, eigen, model comparison |
| `storm` | Banded cloud ocean, two cyclones, soft lightning flashes | naive Bayes, k-means, probability, scraping |
| `aurora` | Dark magnetic world with polar curtains (teal → violet) | PCA, neural networks, feature engineering |
| `forge` | Dark industrial crust split by narrow molten veins and sparse embers | optimization, gradient descent, loss functions, learning rate, sensitivity |
| `data` | Deep-silicon world with broken, warped circuit traces and travelling pulses | Python basics, numpy-free data worlds, face detection, wrangling, encoding |

Other identity rules:

* `styleFor` keeps each kind's designed palette; the per-planet hue drift is small (±5 % on base colours, ±1.5 % on emissive accents) and the galaxy tint nudges hue only at constant lightness, so dark crusts never wash out to grey.
* `visualFor` gives every planet a unique seed (0–37), spin, axis, wobble, phase, tilt, shape and ring flag. `hasRing`: gas giants 5/9, ice/crystal 1/4, aurora 1/6, others 2/11.
* **Weather layer**: the curriculum atmosphere (`src/data/planetAtmospheres.ts`, 10 families) is also drawn on the 3D surface via `uWeather` — frost + sparkles, rain cells + lightning, aurora belt, mist, dust bands, flora bioluminescence, orbital band, wave ripples, scanning beam, embers/sparks. `PlanetHero` passes `profile.weatherIndex`, and the existing 2D `PlanetAtmosphere` canvas is untouched.
* **Rings**: `makeRingMaterial` now models a C ring, dense B ring, Cassini gap, A ring and thin F ring with striae, grain, forward-scatter lighting, planet shadow and alpha ≤ 0.5. Geometry uses `ringBounds(1)` (1.52–2.58 planet radii) in both the galaxy scene and the planet hero.
* **Lighting**: smooth half-Lambert terminator, sun attenuation by distance, limb scattering with a warm twilight band, soft shoulder `col/(1+col·0.42)`; ambient is kept very low so night sides stay dark and emissive kinds read.

## 3. Adaptive environmental sound (`src/audio/*`)

* `SoundscapeEngine` gained a weather voice per atmosphere family (`WEATHER_TONES`: snow, rain, aurora, mist, dust, flora, orbital, waves, beam, sparks) and a `QUIET_WEATHER` fallback; gain/filter/LFO are smoothed when the family changes.
* `AudioManager.setEnvironment(family | null)` forwards to the engine and is restored after boot.
* `AudioDirector` derives the environment from the route (`/galaxy/:gid/:pid` → planet atmosphere family).
* `GalaxyScene` previews the weather layer of the hovered/selected planet (`audio.setEnvironment(family)`), so the soundtrack follows what you are inspecting.
* All existing controls (enable, mute, music/SFX volumes) and the never-autoplay rule are unchanged.

## 4. Exploration and camera

* `KeyboardFlight` (`src/three/shared.tsx`): arrow keys orbit, `+`/`=` and `-`/`_` zoom, ignoring form fields and focused controls; works beside OrbitControls on both scenes.
* `CameraRig` gains `fitMax`; the galaxy scene uses `fitMax={2.7}` so portrait phones pull back far enough to frame the system.
* HUD back button (`.hud-back`): on the galaxy page "← Universe" returns to `/universe`; on the universe page "← Home" returns to `/`. On phones the button moves into the breadcrumb row so it never collides with the top-right controls.
* Hints updated: "Drag or arrows to orbit · scroll or pinch to zoom · tap a planet".
* Existing click / double-click / Enter flows are unchanged.

## 5. Performance

* Point densities, star counts, dust counts, sprite caps, depth-of-field and octave count all scale with the existing quality tiers (`high` / `balanced` / `light`).
* Nebula baking resolution scales with tier; all galaxy/star/dust data is built once in single `Points` buffers (no per-star meshes).
* Planet materials are `ShaderMaterial`s with `OCT` defines; geometry is built once per planet and disposed on unmount. Hero shader noise coordinates use small seeds to keep `fbm`/cell hashes precise.
* Audio weather adds a single noise buffer source + biquad + gain + LFO per engine; no new audio files or network requests.
* No new dependencies.

## 6. Verification (local, 2026-12-28)

* `npx tsc --noEmit` — clean.
* `npx vitest run --testTimeout=20000` — **62 files / 728 tests passed** (includes the updated `src/three/planets.test.ts` checking all 11 kinds, per-topic mapping, weather wiring and unique signatures, and the 15 audio tests).
* `npx vite build --outDir dist-verify --emptyOutDir false` — built in ~12 s; `cosmos` 20.8 kB, audio `engine` 15.0 kB, `GalaxyScene` 9.2 kB, `UniverseScene` 3.4 kB, vendor `react-three-fiber` 819.7 kB (220.6 kB gzip).
* Playwright (Chrome + SwiftShader) walkthrough: all 10 `/galaxy/:gid` routes and representative planet pages render one WebGL canvas with no console/page errors; HUD index → select → Enter reaches `/galaxy/mathematics` then `/galaxy/mathematics/calculus`; back button returns to `/universe`; 390 / 768 / 1024 / 1440 / 1920 px viewports have no horizontal overflow (`scrollWidth == clientWidth`).
* Screenshots captured under `.artifacts/cinematic/` (git-ignored): `after5-g-*` (10 galaxies), `hero3/hero4-*` (planet close-ups), `resp-*` / `resp2-*` / `resp3-*` (responsive), `resp2-desk-landing`.

## 7. Known limitations

* Visual checks ran on SwiftShader (software GL), so real frame-rate numbers on low-end GPUs were not measured; the existing `Stability` governor and quality tiers still apply.
* A few software-rendered screenshots came out black before the first frame was presented (capture timing only); re-capturing with a longer settle wait rendered correctly.
* Several `aurora` and `data` worlds still read as fairly saturated at small galaxy-view sizes; they are clearer on the planet page.
* Portrait phones still crop the outermost orbits of the widest galaxies slightly; orbiting/zooming reveals them.
* PR #72 (audio) is not merged, so this branch is based on `feature/cinematic-audio`; if PR #72 is merged first, the PR for this branch should be rebased on `main`.

# NOESITARA — 100-Planet Environmental & Visual Enhancement Audit

_Generated from the live registry (see the PR description for the full before/after evidence). Historical context: `FINAL_100_PLANET_AUDIT.md`, `PLANET_ANIMATION_IDENTITY_AUDIT.md`, `PLANET_ANIMATION_IDENTITIES.md` §11._

## 1. What changed, in one page

- **Biome model (`src/data/biomes.ts`)** — 32 named biomes grouped under the 11 surface kinds, with an explicit assignment for all 100 planets (`PLANET_BIOMES`), each carrying atmosphere, climate, a signature phenomenon, a topic link and its own weather family.
- **Biome-aware surface shaders (`src/three/planets.tsx`)** — the fragment shader now switches on a `uBiome` uniform inside every kind branch, so two planets of the same kind no longer render the same surface. Fluid worlds (gas, storm, aurora) use a smooth silhouette instead of the lumpy rock displacement.
- **Biome palettes** — `BIOME_STYLE` in `planets.tsx` gives every biome its own colour family, roughness, metalness and halo.
- **Planet-specific weather (`src/components/planet/weather.ts`, `PlanetAtmosphere.tsx`, `SettledWeather.tsx`)** — the overlay is no longer a generic preset per family: the painter branches on biome and kind (blowing snow vs diamond dust, storm rain + sheet lightning, aurora curtains, freezing fog, sand sheets tinted by desert biome, pollen/fireflies/leaves, jet-stream streaks or fibre light pulses, scanning beams or refracted shafts, embers + ash + heat shimmer, ring-plane ice grains). What settles on cards and the ground now includes ash, and the cartoon snowman was removed.
- **World & Atmosphere section (`WorldSection.tsx`, `climate.ts`)** — new `02 / WORLD & ATMOSPHERE` section on every planet page: biome dossier (atmosphere, climate, phenomenon, weather layer, surface model, topic link) plus a computed one-dimensional energy-balance climate model (stellar flux, albedo, greenhouse, internal heat, rotation → mean temperature, pole–equator contrast, ice line, circulation cells, wind scale) that redraws a latitude-band globe with wind belts as the learner changes inputs.
- **Concept workbench (`ConceptProbe.tsx`, `probes.ts`, `data/conceptProbes.ts`)** — every planet without a full lab (46 planets) now shows a genuinely computed, topic-aware interactive workbench instead of a seeded random SVG and “being developed” copy. Eleven engines cover the 46 planets: linear maps, function/tangent/area, seeded sampling, least-squares fitting, gradient descent, k-means, threshold/ROC metrics, spaced-recall model, compound growth, 3×3 convolution, and array/column operations.
- **Practical section** — the “LAB MODULE — Interactive experiment planned” placeholder is replaced by a practical protocol derived from the planet’s own knowledge record (build / check / stress) with a jump to the workbench.

## 2. Coverage summary

- Planets audited: **100** across **10** galaxies.
- Surface kinds: rocky 3 · terran 10 · gas 4 · ice 4 · lava 1 · desert 7 · crystal 19 · storm 10 · aurora 12 · forge 11 · data 19.
- Biomes used: **32 of 32**.
- Weather families: b 20 · p 20 · a 12 · r 11 · d 10 · s 10 · w 8 · l 7 · m 1 · o 1.
- Full interactive labs: **54** · computed concept workbenches: **46**.
- Guides: **100** registered; **55** still below 120 words of guide prose (content depth remains partial, see §4).

## 3. Per-planet audit

Columns: **Kind** surface model · **Biome** named environment · **Weather** family code and biome-specific label · **Visual slot** full lab (`lab`) or workbench engine (`probe:…`) · **Guide** chapters / words · **T̄** default mean surface temperature from the climate model (K) · **Status** what was done for this planet.

### 1. Algorithm Galaxy (11 planets)

| Planet | Kind | Biome | Weather | Visual slot | Guide | T̄ (K) | Status |
|---|---|---|---|---|---|---|---|
| k-Nearest Neighbors (`knn`) | terran | Forest world | l · Forest Pollen | lab | 8 ch / 1206 w | 291 | biome shader + biome weather; world section |
| Naive Bayes (`naive-bayes`) | storm | Cyclone world | r · Squall Bands | lab | 9 ch / 1192 w | 265 | biome shader + biome weather; world section |
| Linear Regression (`linear-regression`) | desert | Dune-sea world | d · Dune Wind | lab | 8 ch / 823 w | 269 | biome shader + biome weather; world section |
| Logistic Regression (`logistic-regression`) | gas | Banded gas giant | w · Belt Jet Streams | lab | 6 ch / 258 w | 181 | biome shader + biome weather; world section |
| Support Vector Machines (`svm`) | crystal | Prism world | b · Prism Glints | lab | 6 ch / 353 w | 244 | biome shader + biome weather; world section |
| Decision Trees (`decision-trees`) | terran | Forest world | l · Autumn Maplefall | lab | 6 ch / 162 w | 291 | biome shader + biome weather; world section |
| Random Forests (`random-forests`) | terran | Forest world | l · Canopy Pollen | lab | 6 ch / 141 w | 291 | biome shader + biome weather; world section |
| k-Means Clustering (`k-means`) | storm | Supercell world | r · Supercell Lightning | lab | 6 ch / 143 w | 265 | biome shader + biome weather; world section |
| Principal Component Analysis (`pca`) | aurora | Magnetic aurora world | a · Polar Aurora | lab | 6 ch / 108 w | 265 | biome shader + biome weather; world section; guide still thin (108 words) |
| Manifold Learning (`manifold-learning`) | rocky | Canyon rock world | d · Canyon Dust Devils | probe: curve | 6 ch / 140 w | 263 | biome shader + biome weather + computed workbench; world section |
| Face Detection (`face-detection`) | data | Circuit world | p · Trace Motes | lab | 5 ch / 146 w | 281 | biome shader + biome weather; world section |

### 2. Digital Artifacts Galaxy (10 planets)

| Planet | Kind | Biome | Weather | Visual slot | Guide | T̄ (K) | Status |
|---|---|---|---|---|---|---|---|
| Student Performance Predictor (`student-performance`) | terran | Tundra world | s · Tundra Blizzard | lab | 5 ch / 140 w | 257 | biome shader + biome weather; world section |
| Customer Segmentation Studio (`customer-segmentation`) | data | Server world | b · Server Scan Sweeps | lab | 5 ch / 98 w | 281 | biome shader + biome weather; world section; guide still thin (98 words) |
| House Price / Demand Estimator (`house-price`) | desert | Mesa & canyon world | d · Mesa Haze | lab | 6 ch / 112 w | 269 | biome shader + biome weather; world section; guide still thin (112 words) |
| Spam / News Classification Tool (`text-classifier`) | data | Optical-fibre world | w · Fibre Pulses | lab | 6 ch / 106 w | 281 | biome shader + biome weather; world section; guide still thin (106 words) |
| Preprocessing and Model Evaluation Workbench (`eval-workbench`) | data | Circuit world | p · Circuit Motes | lab | 6 ch / 112 w | 281 | biome shader + biome weather; world section; guide still thin (112 words) |
| Customer Churn Demonstrator (`churn`) | storm | Hurricane world | r · Eyewall Rainbands | lab | 6 ch / 131 w | 265 | biome shader + biome weather; world section |
| Dimensionality Reduction Studio (`dimred-studio`) | aurora | Magnetic aurora world | a · Aurora Curtains | lab | 6 ch / 113 w | 265 | biome shader + biome weather; world section; guide still thin (113 words) |
| Face Detection Demonstrator (`face-demo`) | data | Server world | b · Cell Scan Beams | lab | 6 ch / 95 w | 281 | biome shader + biome weather; world section; guide still thin (95 words) |
| DactyloVox — Gesture-to-Speech Communication (`dactylovox`) | terran | Savanna world | l · Grass Pollen Drift | lab | 8 ch / 493 w | 283 | biome shader + biome weather; world section |
| FMCG Demand Intelligence & Replenishment (`fmcg-demand`) | terran | Savanna world | l · Harvest Wind | lab | 7 ch / 1268 w | 283 | biome shader + biome weather; world section |

### 3. Mathematical Foundations Galaxy (12 planets)

| Planet | Kind | Biome | Weather | Visual slot | Guide | T̄ (K) | Status |
|---|---|---|---|---|---|---|---|
| Linear Algebra (`linear-algebra`) | crystal | Geode world | s · Crystal Dust | probe: matrix | 7 ch / 965 w | 244 | biome shader + biome weather + computed workbench; world section |
| Probability Theory (`probability`) | storm | Supercell world | r · Supercell Squalls | probe: samples | 6 ch / 884 w | 265 | biome shader + biome weather + computed workbench; world section |
| Statistics (`statistics`) | desert | Dune-sea world | d · Sand Sheets | probe: samples | 6 ch / 1283 w | 269 | biome shader + biome weather + computed workbench; world section |
| Differential Calculus (`calculus`) | ice | Glacier world | s · Glacier Blizzard | probe: curve | 6 ch / 653 w | 253 | biome shader + biome weather + computed workbench; world section |
| Optimization (`optimization`) | forge | Foundry world | p · Foundry Sparks | lab | 9 ch / 410 w | 335 | biome shader + biome weather; world section |
| Vectors and Matrices (`vectors-matrices`) | crystal | Prism world | b · Prism Refractions | probe: matrix | 7 ch / 992 w | 244 | biome shader + biome weather + computed workbench; world section |
| Eigenvalues and Eigenvectors (`eigen`) | crystal | Prism world | b · Spectral Glints | lab | 7 ch / 1107 w | 244 | biome shader + biome weather; world section |
| Distance and Similarity (`distance`) | rocky | Cratered rock world | d · Regolith Dust | lab | 7 ch / 1255 w | 263 | biome shader + biome weather; world section |
| Loss Functions (`loss-functions`) | forge | Magma-sea world | p · Magma Embers | lab | 7 ch / 1215 w | 393 | biome shader + biome weather; world section |
| Gradient Descent (`gradient-descent`) | forge | Foundry world | p · Foundry Embers | lab | 7 ch / 1033 w | 335 | biome shader + biome weather; world section |
| Bayes' Theorem (`bayes`) | storm | Cyclone world | r · Cyclone Squall | lab | 7 ch / 1332 w | 265 | biome shader + biome weather; world section |
| Regularization (`regularization`) | ice | Snowball world | s · Diamond Dust | lab | 7 ch / 1170 w | 218 | biome shader + biome weather; world section |

### 4. Data Science Galaxy (12 planets)

| Planet | Kind | Biome | Weather | Visual slot | Guide | T̄ (K) | Status |
|---|---|---|---|---|---|---|---|
| Data Acquisition (`acquisition`) | data | Optical-fibre world | w · Fibre Light Streams | lab | 7 ch / 2307 w | 281 | biome shader + biome weather; world section |
| Web Scraping (`scraping`) | storm | Supercell world | r · Storm Cells | lab | 7 ch / 2056 w | 265 | biome shader + biome weather; world section |
| Data Representation (`representation`) | crystal | Geode world | s · Geode Sparkle | lab | 7 ch / 2245 w | 244 | biome shader + biome weather; world section |
| Data Exploration (`exploration`) | desert | Mesa & canyon world | d · Canyon Dust | lab | 7 ch / 2314 w | 269 | biome shader + biome weather; world section |
| Data Wrangling (`wrangling`) | data | Circuit world | p · Circuit Motes | lab | 7 ch / 2556 w | 281 | biome shader + biome weather; world section |
| Missing Values (`missing-values`) | ice | Cryovolcanic world | m · Freezing Fog | lab | 7 ch / 3090 w | 224 | biome shader + biome weather; world section |
| Outlier Detection (`outliers`) | lava | Lava-river basalt world | p · Fire Rain | lab | 7 ch / 3360 w | 340 | biome shader + biome weather; world section |
| Feature Engineering (`feature-engineering`) | aurora | Magnetic aurora world | a · Aurora Ribbons | lab | 7 ch / 2812 w | 265 | biome shader + biome weather; world section |
| Feature Scaling (`scaling`) | crystal | Glass world | b · Glass Glint Sweeps | lab | 7 ch / 2446 w | 244 | biome shader + biome weather; world section |
| Encoding (`encoding`) | data | Server world | b · Server Scan Beams | lab | 7 ch / 2793 w | 281 | biome shader + biome weather; world section |
| Dataset Repository (`dataset-repository`) | terran | Ocean world | r · Ocean Squalls | lab | 8 ch / 2669 w | 294 | biome shader + biome weather; world section |
| Data Preprocessing (`preprocessing`) | forge | Slag-field world | p · Slag Embers | lab | 7 ch / 3008 w | 335 | biome shader + biome weather; world section |

### 5. Visualization & Animation Galaxy (10 planets)

| Planet | Kind | Biome | Weather | Visual slot | Guide | T̄ (K) | Status |
|---|---|---|---|---|---|---|---|
| 2D Visualization Lab (`viz-2d`) | data | Circuit world | p · Pixel Motes | lab | 6 ch / 124 w | 281 | biome shader + biome weather; world section |
| 3D Visualization Lab (`viz-3d`) | crystal | Prism world | b · Prism Highlights | lab | 6 ch / 121 w | 244 | biome shader + biome weather; world section |
| Algorithm Animation Lab (`animation-lab`) | aurora | Aurora ocean world | a · Sea Aurora | lab | 6 ch / 121 w | 282 | biome shader + biome weather; world section |
| Neural Network Visualization (`neural-net`) | aurora | Magnetic aurora world | a · Aurora Ovals | lab | 6 ch / 129 w | 265 | biome shader + biome weather; world section |
| Decision Boundary Explorer (`decision-boundary`) | crystal | Glass world | b · Glass Light Sweeps | lab | 6 ch / 90 w | 244 | biome shader + biome weather; world section; guide still thin (90 words) |
| Regression Surface Explorer (`regression-surface`) | desert | Dune-sea world | d · Dune Ripples | lab | 6 ch / 90 w | 269 | biome shader + biome weather; world section; guide still thin (90 words) |
| Clustering Visualizer (`clustering-viz`) | storm | Hurricane world | r · Spiral Rainbands | lab | 6 ch / 85 w | 265 | biome shader + biome weather; world section; guide still thin (85 words) |
| Dimensionality Reduction Explorer (`dimred-viz`) | aurora | Aurora ice world | a · Ice Aurora | lab | 6 ch / 85 w | 235 | biome shader + biome weather; world section; guide still thin (85 words) |
| Mathematical Geometry Lab (`geometry-lab`) | crystal | Geode world | s · Facet Sparkle | lab | 6 ch / 83 w | 244 | biome shader + biome weather; world section; guide still thin (83 words) |
| Scientific Plot Gallery (`plot-gallery`) | data | Optical-fibre world | w · Fibre Pulses | lab | 6 ch / 85 w | 281 | biome shader + biome weather; world section; guide still thin (85 words) |

### 6. Simulation & Experimentation Galaxy (10 planets)

| Planet | Kind | Biome | Weather | Visual slot | Guide | T̄ (K) | Status |
|---|---|---|---|---|---|---|---|
| Model Training Simulator (`training-sim`) | forge | Foundry world | p · Forge Sparks | lab | 6 ch / 80 w | 335 | biome shader + biome weather; world section; guide still thin (80 words) |
| Gradient Descent Simulator (`gd-sim`) | forge | Foundry world | p · Foundry Embers | lab | 6 ch / 85 w | 335 | biome shader + biome weather; world section; guide still thin (85 words) |
| Classification Simulator (`classification-sim`) | crystal | Glass world | b · Glass Sweeps | lab | 6 ch / 152 w | 244 | biome shader + biome weather; world section |
| Regression Simulator (`regression-sim`) | desert | Mesa & canyon world | d · Mesa Dust | probe: fit | 2 ch / 80 w | 269 | biome shader + biome weather + computed workbench; world section; guide still thin (80 words) |
| Clustering Simulator (`clustering-sim`) | aurora | Magnetic aurora world | a · Aurora Curtains | probe: kmeans | 2 ch / 81 w | 265 | biome shader + biome weather + computed workbench; world section; guide still thin (81 words) |
| Probability Simulator (`probability-sim`) | storm | Supercell world | r · Lightning Cells | probe: samples | 2 ch / 85 w | 265 | biome shader + biome weather + computed workbench; world section; guide still thin (85 words) |
| Overfitting and Underfitting Simulator (`overfitting-sim`) | aurora | Aurora ice world | a · Frozen Aurora | probe: fit | 2 ch / 91 w | 235 | biome shader + biome weather + computed workbench; world section; guide still thin (91 words) |
| Model Validation Simulator (`validation-sim`) | crystal | Prism world | b · Prism Glints | probe: fit | 2 ch / 97 w | 244 | biome shader + biome weather + computed workbench; world section; guide still thin (97 words) |
| Hyperparameter Simulator (`hyperparameter-sim`) | gas | Hot Jupiter | w · Hot-Jupiter Shear | probe: fit | 2 ch / 43 w | 258 | biome shader + biome weather + computed workbench; world section; guide still thin (43 words) |
| Performance Analysis Simulator (`performance-sim`) | data | Server world | b · Server Sweeps | probe: threshold | 2 ch / 38 w | 281 | biome shader + biome weather + computed workbench; world section; guide still thin (38 words) |

### 7. What-If & Model Comparison Galaxy (10 planets)

| Planet | Kind | Biome | Weather | Visual slot | Guide | T̄ (K) | Status |
|---|---|---|---|---|---|---|---|
| What-if Playground (`playground`) | terran | Volcanic-arc world | p · Volcanic Ash Fall | probe: descent | 2 ch / 73 w | 313 | biome shader + biome weather + computed workbench; world section; guide still thin (73 words) |
| Hyperparameter Explorer (`hyperparameter-explorer`) | gas | Ice giant | w · Methane Haze Winds | probe: fit | 2 ch / 64 w | 152 | biome shader + biome weather + computed workbench; world section; guide still thin (64 words) |
| Model Comparison Workbench (`model-comparison`) | crystal | Geode world | s · Geode Sparkle | probe: fit | 2 ch / 73 w | 244 | biome shader + biome weather + computed workbench; world section; guide still thin (73 words) |
| Learning Rate Experiments (`learning-rate`) | forge | Magma-sea world | p · Magma Spatter | probe: descent | 2 ch / 108 w | 393 | biome shader + biome weather + computed workbench; world section; guide still thin (108 words) |
| Classification Threshold Explorer (`threshold`) | crystal | Glass world | b · Glass Glints | probe: threshold | 2 ch / 112 w | 244 | biome shader + biome weather + computed workbench; world section; guide still thin (112 words) |
| Feature Scaling Experiments (`scaling-experiments`) | crystal | Prism world | b · Prism Highlights | probe: array | 2 ch / 87 w | 244 | biome shader + biome weather + computed workbench; world section; guide still thin (87 words) |
| Dataset Noise Experiments (`noise-experiments`) | storm | Supercell world | r · Supercell Lightning | probe: fit | 2 ch / 83 w | 265 | biome shader + biome weather + computed workbench; world section; guide still thin (83 words) |
| Model Complexity Experiments (`complexity-experiments`) | gas | Ringed gas giant | o · Ring Dust | probe: fit | 2 ch / 84 w | 165 | biome shader + biome weather + computed workbench; world section; guide still thin (84 words) |
| Initialization Experiments (`initialization`) | aurora | Aurora ocean world | a · Sea Aurora | probe: descent | 2 ch / 93 w | 282 | biome shader + biome weather + computed workbench; world section; guide still thin (93 words) |
| Sensitivity Analysis (`sensitivity`) | forge | Slag-field world | p · Slag Embers | probe: curve | 2 ch / 50 w | 335 | biome shader + biome weather + computed workbench; world section; guide still thin (50 words) |

### 8. Applications & Semester Project Galaxy (9 planets)

| Planet | Kind | Biome | Weather | Visual slot | Guide | T̄ (K) | Status |
|---|---|---|---|---|---|---|---|
| Healthcare Demonstrations (`healthcare`) | terran | Forest world | l · Canopy Pollen | probe: threshold | 2 ch / 65 w | 291 | biome shader + biome weather + computed workbench; world section; guide still thin (65 words) |
| Financial Applications (`finance`) | data | Server world | b · Server Sweeps | probe: growth | 2 ch / 66 w | 281 | biome shader + biome weather + computed workbench; world section; guide still thin (66 words) |
| Education Applications (`education`) | terran | Savanna world | l · Savanna Wind | probe: retention | 2 ch / 75 w | 283 | biome shader + biome weather + computed workbench; world section; guide still thin (75 words) |
| Business Intelligence (`business`) | data | Circuit world | p · Circuit Motes | probe: growth | 2 ch / 69 w | 281 | biome shader + biome weather + computed workbench; world section; guide still thin (69 words) |
| Image Recognition (`image-recognition`) | data | Optical-fibre world | w · Fibre Light Streams | probe: conv | 2 ch / 73 w | 281 | biome shader + biome weather + computed workbench; world section; guide still thin (73 words) |
| Face Detection Pipeline (`face-pipeline`) | data | Circuit world | p · Trace Motes | probe: threshold | 5 ch / 82 w | 281 | biome shader + biome weather + computed workbench; world section; guide still thin (82 words) |
| Real-world ML Case Studies (`case-studies`) | rocky | Canyon rock world | d · Canyon Dust | probe: threshold | 2 ch / 77 w | 263 | biome shader + biome weather + computed workbench; world section; guide still thin (77 words) |
| Complete Semester Project (`semester-project`) | forge | Foundry world | p · Forge Sparks | lab | 6 ch / 137 w | 335 | biome shader + biome weather; world section |
| Predictive Maintenance Intelligence (`predictive-maintenance`) | forge | Slag-field world | p · Ember Haze | lab | 7 ch / 1037 w | 335 | biome shader + biome weather; world section |

### 9. Python & Scientific Computing Galaxy (8 planets)

| Planet | Kind | Biome | Weather | Visual slot | Guide | T̄ (K) | Status |
|---|---|---|---|---|---|---|---|
| Python Fundamentals for ML (`python-basics`) | data | Circuit world | p · Pixel Motes | probe: array | 2 ch / 67 w | 281 | biome shader + biome weather + computed workbench; world section; guide still thin (67 words) |
| NumPy (`numpy`) | crystal | Geode world | s · Facet Sparkle | probe: array | 2 ch / 57 w | 244 | biome shader + biome weather + computed workbench; world section; guide still thin (57 words) |
| Pandas (`pandas`) | desert | Mesa & canyon world | d · Mesa Dust | probe: array | 2 ch / 74 w | 269 | biome shader + biome weather + computed workbench; world section; guide still thin (74 words) |
| Matplotlib (`matplotlib`) | aurora | Magnetic aurora world | a · Aurora Ribbons | probe: curve | 2 ch / 52 w | 265 | biome shader + biome weather + computed workbench; world section; guide still thin (52 words) |
| Scikit-learn (`sklearn`) | forge | Foundry world | p · Forge Sparks | probe: fit | 5 ch / 60 w | 335 | biome shader + biome weather + computed workbench; world section; guide still thin (60 words) |
| Model Implementation (`model-implementation`) | crystal | Glass world | b · Glass Sweeps | probe: descent | 2 ch / 71 w | 244 | biome shader + biome weather + computed workbench; world section; guide still thin (71 words) |
| Code Examples (`code-examples`) | data | Optical-fibre world | w · Fibre Pulses | probe: array | 2 ch / 61 w | 281 | biome shader + biome weather + computed workbench; world section; guide still thin (61 words) |
| Interactive Python Laboratory (`python-lab`) | data | Server world | b · Server Scan Beams | probe: descent | 2 ch / 60 w | 281 | biome shader + biome weather + computed workbench; world section; guide still thin (60 words) |

### 10. Assessment & Knowledge Galaxy (8 planets)

| Planet | Kind | Biome | Weather | Visual slot | Guide | T̄ (K) | Status |
|---|---|---|---|---|---|---|---|
| MCQ Assessment (`mcq`) | crystal | Geode world | s · Crystal Dust | probe: retention | 2 ch / 22 w | 244 | biome shader + biome weather + computed workbench; world section; guide still thin (22 words) |
| Numerical Exercises (`numerical`) | crystal | Prism world | b · Prism Glints | probe: retention | 2 ch / 18 w | 244 | biome shader + biome weather + computed workbench; world section; guide still thin (18 words) |
| Algorithm Questions (`algorithm-questions`) | data | Server world | b · Server Sweeps | probe: retention | 2 ch / 15 w | 281 | biome shader + biome weather + computed workbench; world section; guide still thin (15 words) |
| Mathematical Challenges (`math-challenges`) | crystal | Glass world | b · Glass Glints | probe: retention | 2 ch / 15 w | 244 | biome shader + biome weather + computed workbench; world section; guide still thin (15 words) |
| Interactive Quizzes (`quizzes`) | storm | Cyclone world | r · Squall Bands | probe: retention | 2 ch / 16 w | 265 | biome shader + biome weather + computed workbench; world section; guide still thin (16 words) |
| Instant Feedback (`feedback`) | aurora | Aurora ice world | a · Frozen Aurora | probe: retention | 2 ch / 19 w | 235 | biome shader + biome weather + computed workbench; world section; guide still thin (19 words) |
| Viva Preparation (`viva`) | ice | Glacier world | s · Glacier Blizzard | probe: retention | 2 ch / 13 w | 253 | biome shader + biome weather + computed workbench; world section; guide still thin (13 words) |
| Learning Progress (`progress`) | aurora | Aurora ocean world | a · Sea Aurora | probe: retention | 2 ch / 25 w | 282 | biome shader + biome weather + computed workbench; world section; guide still thin (25 words) |

## 4. Remaining work (honest list)

- **Guide depth.** All 100 guides are registered and render, but the content status of every guide remains `partial` (`docs/CONTENT_STATUS.md`). The thinnest guides after this pass: `viva` (13 w), `algorithm-questions` (15 w), `math-challenges` (15 w), `quizzes` (16 w), `numerical` (18 w), `feedback` (19 w), `mcq` (22 w), `progress` (25 w), `performance-sim` (38 w), `hyperparameter-sim` (43 w), `sensitivity` (50 w), `matplotlib` (52 w), `numpy` (57 w), `sklearn` (60 w). Their visual and environment sections are now substantive, but the chapter prose still needs authoring.
- **Concept workbenches are not full labs.** The 46 workbenches are computed and interactive, but they are deliberately narrower than the 54 full labs (which have their own engines, data and tests). A planet keeps `status: planned` in the registry until it receives a full lab.
- **Climate model is illustrative.** It is a one-dimensional energy-balance teaching model, labelled as such in the UI; it is not a general-circulation simulation.
- **Headless verification.** Screenshots were captured with headless Chrome on SwiftShader; real-device GPU performance and audio listening were not part of this pass. Audio was verified structurally with `scripts/audio_verify.mjs` (43/43 checks after the `PlanetPlayer.stop()` fix, which now releases oscillators scheduled for the next bar when a planet is muted or switched away).

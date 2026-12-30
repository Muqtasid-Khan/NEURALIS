# NOESITARA — Planet Animation Identities (all 100 worlds)

Branch: `feat/planet-animation-identities` · Status: implemented, tested, awaiting review (not merged).
Scope: animation quality and visual identity only. No planet, galaxy, route, identifier, guide, quiz, dataset, formula, lab, brand or theme was changed.

> **Note on the count.** The first pass of this mission covered the 98 planets then registered (the 97 of the original brief plus `dactylovox`, PR #88). The 100-planet expansion of 27 December 2026 added `fmcg-demand` (Digital Artifacts) and `predictive-maintenance` (Applications). This document now covers all **100** registered planets; §7–§10 record the expansion, the animation refinements, the HD rendering policy, the audio review and the QA evidence.

---

## 1. Audit of the animation layer as it was

| Layer | Before this mission |
| --- | --- |
| Galaxy orbit view (`src/three/GalaxyScene.tsx`) | Every planet orbited with `orbitFor()` and spun / wobbled from `visualFor()` (kind, shape, seed, spin, axis, wobble). Visual difference between worlds came from the surface shader (`makePlanetMaterial`, 11 `PlanetKind`s), the halo, clouds (terran / storm), an optional ring and a weather layer. **Motion itself was the same family for all worlds** — spin + wobble + orbit. |
| Planet hero (`src/components/planet/PlanetHero.tsx`) | The same planet shader, halo, cloud and ring, auto-rotating and drag-rotatable. **No subject-specific animation** for any planet except DactyloVox. |
| Subject-specific animation | Only `artifacts/dactylovox` (`src/three/DactyloVoxOrbit.tsx`, PR #88): translucent globe, orbiting hand pictograms, mouth, speech-wave bars, signal arcs and nodes. (Its first-pass gesture network was later rebuilt as a realistic hand-tracking landmark skeleton — see §8.1.) |
| Atmosphere / weather | `src/components/planet/PlanetAtmosphere.tsx` (2D canvas particle weather per planet) and `SettledWeather.tsx`; untouched. |
| Audio | Cinematic soundtrack; untouched. |

Repeated / generic patterns found:

1. Every world animated with the same spin + wobble + orbit grammar; nothing in the motion said *what the planet teaches*.
2. The hero view was a rotating sphere: two planets of the same kind were hard to tell apart without reading the title.
3. The only distinctive motion (DactyloVox's gesture network) existed for one planet, and lived in a one-off component that the hero did not use at all.

Strongest existing designs to preserve (and preserved):

- **DactyloVox gesture network** — kept byte-for-byte in `src/three/DactyloVoxOrbit.tsx` and now also mounted in the hero.
- **Planet surfaces, halos, clouds, rings, weather layers, lighting and camera framing** — untouched.
- **Orbit mechanics, audio, galaxy backdrop, UI chrome** — untouched.

---

## 2. What changed

### 2.1 New files (`src/three/signatures/`)

| File | Role |
| --- | --- |
| `catalog.ts` | `MotifId` union (83 motifs), `PlanetSignature` shape, 14 palettes, `PLANET_SIGNATURES` — **one hand-written recipe for each of the 100 planets** (motif, title, one-sentence meaning, 3 colours, count, speed, tilt, variant), `signatureFor(id)` with a graceful fallback. |
| `kit.tsx` | Shared, performance-aware building blocks: deterministic PRNG, shared radial dot sprite, `Field` (points / lines / tubes / instanced dots / moving markers built once with `useDisposable`), `Spinner`, `Frame`, `Ring`. |
| `motifs-a.tsx` | 14 renderer components covering the mathematics & ML visual languages (distributions, Bayes, sigmoid, regression, margin, clusters, eigen/PCA, manifold, surfaces & descent, boundary, neural nets, scatter, noise). |
| `motifs-b.tsx` | 26 renderer components covering data & world visual languages (grids/lattices, pixels & scraping, charts of 12 kinds, data streams, trees & forests, face landmarks/detector/pipeline, archive, gears, scale, radar, dials, sliders, dialogue, choices, pulse, flask, ribbon, polyhedra, cube, timeline, metric, shrink, funnel, and — added for the 100-planet expansion — `Supply` and `Turbine`). |
| `index.tsx` | `PlanetSignature({ id, radius, reduced })` — resolves the recipe, delegates `gesture` to the original `DactyloVoxOrbit`, maps the other 82 motifs to renderers, scales to the scene and sets `renderOrder = 3` so signatures draw over translucent rings/halos while still being occluded by the opaque planet. |
| `signatures.test.ts` | 7 unit tests (see §5). |

### 2.2 Edited files

| File | Change |
| --- | --- |
| `src/three/GalaxyScene.tsx` | Replaced the DactyloVox-only import with `PlanetSignature`; every planet body now mounts `<PlanetSignature id={planet.id} radius={size} reduced={reduced} />`. |
| `src/components/planet/PlanetHero.tsx` | Mounts `<PlanetSignature id={planet.id} radius={0.92} reduced={reduced} />` inside the rotating hero group (so dragging rotates planet *and* signature together); passes `reduced` to `PlanetModel`; non-ringed hero camera pulled back from z = 4.25 to z = 5.0 so the signature fits the frame (ringed planets stay at z = 8). |
| `scripts/signature_verify.mjs` | New Playwright verification script: parses the registry, screenshots galaxy and hero views, sweeps all 100 planet routes, checks the mobile reduced-motion view, writes `.artifacts/signatures/results.json`. |

### 2.3 How a signature is built

- Authored in **unit space** (planet radius = 1) and scaled by the scene: orbit view passes the planet's orbital size, hero passes 0.92. One recipe therefore serves both views, so a world is recognisable from its animation in the galaxy *and* on its page.
- Geometry is created **once** per signature (`useDisposable`) and disposed with the planet. Frames only update transforms (`markers` sample a pre-built `CatmullRomCurve3`, spinners add `dt * spin`, pulsing bars set `scale.y`).
- All solid dots of a signature share **one `InstancedMesh`** (single draw call); all line segments share one `LineSegments`; point clouds share one `Points` with a single shared radial sprite texture.
- Palettes come from the planet's galaxy/subject; colours are used additively over the dark backdrop for a soft volumetric glow rather than flat neon.
- Every signature is deterministic (seeded PRNG), so the same planet looks identical on every visit and device.

### 2.4 Repetition removed

- **83 distinct motif ids** across 100 planets; 66 planets use a motif no other planet uses.
- The remaining 17 motif ids are shared, each by exactly **two related planets**, and each with a different title, palette, count, speed, tilt and/or variant: `boundary` (decision-boundary / classification-sim), `candle` (house-price / finance), `centroids` (k-means / clustering-sim), `choices` (mcq / quizzes), `constellation` (knn / case-studies), `descent` (gradient-descent / gd-sim), `dialogue` (feedback / viva), `dials` (hyperparameter-sim / hyperparameter-explorer), `lattice` (linear-algebra / numpy), `pixels` (scraping / image-recognition), `polyhedra` (geometry-lab / math-challenges), `regression` (linear-regression / regression-sim), `scale` (scaling / scaling-experiments), `sigmoid` (logistic-regression / threshold), `stairs` (learning-rate / education), `tensor` (vectors-matrices / representation), `tokens` (text-classifier / code-examples).
- The two planets added for the 100-planet expansion each introduce a **new motif that no other planet uses**: `supply` (FMCG demand and replenishment) and `turbine` (predictive maintenance).
- The test suite asserts that no two planets share the same `(motif, variant, count, speed, tilt, colours)` tuple, that every declared motif is used, and that the largest motif family stays ≤ 6 planets (currently 2).
- Orbit speed, spin, wobble and axis continue to differ per planet as before; the signature adds a second, subject-specific motion layer (spinner speed, travelling markers, pulsing bars, breathing flatten, rotating sweeps, orbiting sweep radars, travelling pulses, crate stacking, rotor spin, etc.).

### 2.5 Motion rules

- All motion is continuous and loopable (periodic paths, `dt`-driven spinners, `sin/cos` cycles); no abrupt jumps or flashes.
- Moving markers travel along `CatmullRomCurve3` paths with per-marker speed and phase; trails are the additive glow of the tube, so they fade naturally.
- **Reduced motion**: spinners hold still, markers stay at their start point, the PCA cloud stops breathing, radars/sweeps freeze — the composition remains readable as a still image. The hero also keeps its existing `frameloop` pause when scrolled out of view.
- The signature group inherits the hero's drag rotation, so the animation reads from any camera angle.

### 2.6 Performance notes

- Per signature: 1 `Points` draw, 1 `LineSegments` draw, 1 `InstancedMesh` draw for all solid dots, 1 draw per tube and 1 per marker (typically 6–20 draws per planet). In the hero, a full planet page measured 30–145 draw calls *accumulated over several frames* (see §5.3), i.e. roughly 20–50 per frame including the planet, halo, cloud, ring and weather.
- No new dependency, no external asset, no texture download: the only texture is a 64×64 canvas gradient generated once at runtime.
- Nothing was added to the planet shader or weather layers.

### 2.7 Deliberately preserved

DactyloVox's gesture-signal identity (its recipe, palette, title and role as the reference design — its component was rebuilt with realistic tracking geometry in §8.1); every planet surface shader, halo, cloud, ring, weather layer; galaxy backdrop, orbit rings, labels, reticle; camera rig, controls, audio identity, UI, copy, routes and identifiers.

---

## 3. The 100 signatures — complete ledger

"Visually inspected" means the hero canvas was rendered in headless Chrome (SwiftShader) after the final tuning pass and inspected as an image during the first pass (38 planets). "Rendered · route OK" means the planet's route was loaded in the same build and its hero canvas mounted without console or page errors; those signatures use the same tested renderers as the inspected ones, but their individual composition was not inspected pixel-by-pixel. In the 100-planet pass, the two new planets and DactyloVox were additionally inspected at high resolution (§8.4).

| # | Galaxy | Planet | Signature | Motif | What the animation shows | Visual check |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Algorithms | k-Nearest Neighbors (`knn`) | Neighbour Constellation | `constellation` | A query star links to its three nearest neighbours; they glow, join into a voting triangle, and pulses travel the links. | Rendered · route OK |
| 2 | Algorithms | Naive Bayes (`naive-bayes`) | Posterior Ridges | `ridges` | Two class densities rise around the limb; their crossing point marks the decision boundary and a pulse rides between the peaks. | Rendered · route OK |
| 3 | Algorithms | Linear Regression (`linear-regression`) | Least-Squares Belt | `regression` | A scatter of observations wraps the planet while a fitted line threads through them and residual stems pulse back to it. | Rendered · route OK |
| 4 | Algorithms | Logistic Regression (`logistic-regression`) | Sigmoid Threshold | `sigmoid` | An S-shaped probability curve climbs around the limb, cut by a decision meridian where the classes trade places. | Rendered · route OK |
| 5 | Algorithms | Support Vector Machines (`svm`) | Maximum-Margin Street | `margin` | Two classes sit either side of a three-line street; the support vectors glow on the margin walls as a pulse crosses between them. | Rendered · route OK |
| 6 | Algorithms | Decision Trees (`decision-trees`) | Impurity Branches | `branches` | A binary tree grows outward from the limb; two pulses race root-to-leaf along different branches. | Rendered · route OK |
| 7 | Algorithms | Random Forests (`random-forests`) | Bagged Grove | `grove` | Five small trees ring the planet, each voting on its own; pulses circulate through the grove. | Rendered · route OK |
| 8 | Algorithms | k-Means Clustering (`k-means`) | Centroid Orbits | `centroids` | Three groups of points huddle around their centroids; spokes tie each centroid to its members while a marker tours them. | Rendered · route OK |
| 9 | Algorithms | Principal Component Analysis (`pca`) | Principal Ellipse | `ellipse` | A scatter of samples projects onto the first principal axis with residual stems, both axes and the variance ellipse around the world. | Rendered · route OK |
| 10 | Algorithms | Manifold Learning (`manifold-learning`) | Swiss Roll | `manifold` | A rolled sheet of points curls around the planet, its two boundary ribbons tracing the intrinsic manifold. | Rendered · route OK |
| 11 | Algorithms | Face Detection (`face-detection`) | Landmark Mesh | `landmark` | A dense 13×15 landmark mesh with depth relief (nose, brow, cheeks, lips, chin) wraps the front hemisphere; mesh edges, highlighted jaw/brow/lip contours and landmark dots are traced over it while a partial scanning arc sweeps across the face. | Rendered · route OK |
| 12 | Digital Artifacts | Student Performance Predictor (`student-performance`) | Forecast Bars | `bars` | A rising row of forecast bars follows the learner around the limb, with a trend line and a lit final prediction. | Rendered · route OK |
| 13 | Digital Artifacts | Customer Segmentation Studio (`customer-segmentation`) | Segment Mosaic | `mosaic` | Coloured customer segments form a broken mosaic ring; a marker tours the segments as they breathe apart. | Rendered · route OK |
| 14 | Digital Artifacts | House Price / Demand Estimator (`house-price`) | Market Candles | `candle` | Candlestick bodies and wicks ring the planet, rising and falling with an orbiting market pulse. | Rendered · route OK |
| 15 | Digital Artifacts | Spam / News Classification Tool (`text-classifier`) | Token Stream | `tokens` | Typed tokens orbit the world; flagged tokens glow and a classifier pulse tours the stream. | Rendered · route OK |
| 16 | Digital Artifacts | Preprocessing and Model Evaluation Workbench (`eval-workbench`) | Evaluation Tiles | `checklist` | A grid of check tiles circles the planet; passing cells carry a tick while a scanner sweeps across the rows. | Rendered · route OK |
| 17 | Digital Artifacts | Customer Churn Demonstrator (`churn`) | Retention Funnel | `funnel` | Four narrowing rings form a funnel around the limb; one pulse falls through to the retained core while others drift away. | Rendered · route OK |
| 18 | Digital Artifacts | Dimensionality Reduction Studio (`dimred-studio`) | Collapsing Cloud | `collapse` | A spherical cloud of high-dimensional points breathes flat into its projection rings, then unfolds again. | Rendered · route OK |
| 19 | Digital Artifacts | Face Detection Demonstrator (`face-demo`) | Detector Brackets | `detector` | The landmark mesh is framed by detection brackets and confidence bars while the scanning arc checks it. | Rendered · route OK |
| 20 | Digital Artifacts | DactyloVox — Gesture-to-Speech Communication (`dactylovox`) | Gesture Signal Network | `gesture` | Three 21-landmark hand-tracking skeletons, a front speech equalizer, acoustic wavefront arcs and signal nodes with travelling pulses orbit the Earth-like globe; no cartoon palms or solid orbit rings (§8.1). | Visually inspected (high-res, 100-planet pass) |
| 21 | Digital Artifacts | FMCG Demand Intelligence & Replenishment (`fmcg-demand`) | Demand & Replenishment Flow | `supply` | A weekly demand signal with promotion spikes runs across the upper limb while parcels stream left to right along two wavy supply lanes and three depots stack and drain their crates in a reorder cycle. | Visually inspected (high-res, 100-planet pass) |
| 22 | Mathematics | Linear Algebra (`linear-algebra`) | Basis Lattice | `lattice` | A lattice of points on the faces of an enclosing cube visualises the vector space spanned by the basis. | Rendered · route OK |
| 23 | Mathematics | Probability Theory (`probability`) | Three Densities | `densities` | Three bell curves of different spread share the band, with sample points and a pulse riding the middle one. | Rendered · route OK |
| 24 | Mathematics | Statistics (`statistics`) | Sample Histogram | `histogram` | A histogram of samples stands around the limb under a fitted bell curve, with the mean marked by a bright pulse. | Rendered · route OK |
| 25 | Mathematics | Differential Calculus (`calculus`) | Tangent Sheet | `tangent` | A curved sheet floats above the pole with a tangent plane resting at one point and a pulse tracing the slope. | Rendered · route OK |
| 26 | Mathematics | Optimization (`optimization`) | Descent Bowl | `bowl` | A shaded bowl surface with five contour rings and eight radial spokes sits above the world; a bright marker descends the surface to the minimum. | Rendered · route OK |
| 27 | Mathematics | Vectors and Matrices (`vectors-matrices`) | Matrix Slice | `tensor` | A four-by-four-by-four lattice of vectors encloses the world, its top face highlighted, showing rows and columns at once. | Rendered · route OK |
| 28 | Mathematics | Eigenvalues and Eigenvectors (`eigen`) | Eigen Ellipses | `eigen` | Two ellipses of different eccentricity share their centre, with eigenvector tips glowing at the axes. | Rendered · route OK |
| 29 | Mathematics | Distance and Similarity (`distance`) | Calibrated Arc | `metric` | Two worlds are joined by a tick-marked metric arc inside concentric neighbourhood rings; a pulse measures the gap. | Rendered · route OK |
| 30 | Mathematics | Loss Functions (`loss-functions`) | Loss Valley | `valley` | A U-shaped valley floats above the planet with its minimum lit and a marker sliding along the curve. | Rendered · route OK |
| 31 | Mathematics | Gradient Descent (`gradient-descent`) | Descent Path | `descent` | A zig-zag trail descends the bowl surface between its contour rings, with a bright marker and step dots following the path to the minimum. | Rendered · route OK |
| 32 | Mathematics | Bayes' Theorem (`bayes`) | Posterior Exchange | `bayes` | Two overlapping hypotheses trade weight around the limb while prior and posterior bars update on opposite meridians. | Rendered · route OK |
| 33 | Mathematics | Regularization (`regularization`) | Penalty Pull | `shrink` | Coefficient bars around the ring repeatedly shrink toward zero as the penalty ring pulses around them. | Rendered · route OK |
| 34 | Data Science | Data Acquisition (`acquisition`) | Acquisition Streams | `stream` | Three streams of records arc inward from the outer ring and converge on a glowing collector. | Rendered · route OK |
| 35 | Data Science | Web Scraping (`scraping`) | Scraper Beams | `pixels` | Three page tiles orbit the world and send beams of extracted fields into a central collector. | Rendered · route OK |
| 36 | Data Science | Data Representation (`representation`) | Tensor Lattice | `tensor` | A four-by-four-by-four lattice of data cells encloses the planet, its top slice marked with bright cells while a marker tours the cube. | Rendered · route OK |
| 37 | Data Science | Data Exploration (`exploration`) | Exploration Sweep | `radar` | A radar sweep circles the planet and lights up sample points as it passes them. | Rendered · route OK |
| 38 | Data Science | Data Wrangling (`wrangling`) | Reshaping Tables | `reshape` | Three curved tables bend and align around the limb, their rows merging into one tidy view. | Rendered · route OK |
| 39 | Data Science | Missing Values (`missing-values`) | Gap Fill | `gapfill` | A regular grid of data points has holes; bright markers arrive one by one to fill the gaps. | Rendered · route OK |
| 40 | Data Science | Outlier Detection (`outliers`) | Distant Outlier | `outlier` | A tight, well-behaved population sits on the band while one distant point glows far from the crowd. | Rendered · route OK |
| 41 | Data Science | Feature Engineering (`feature-engineering`) | Feature Gears | `gears` | Three interlocking gears turn around the limb, transforming raw inputs into engineered features. | Rendered · route OK |
| 42 | Data Science | Feature Scaling (`scaling`) | Unit Scale | `scale` | Rings mark the unit range while bars around the planet pulse into a common scale. | Rendered · route OK |
| 43 | Data Science | Encoding (`encoding`) | One-Hot Slots | `onehot` | Two rings of category slots orbit the world; one slot in each ring is lit to show the active code. | Rendered · route OK |
| 44 | Data Science | Dataset Repository (`dataset-repository`) | Living Archive | `archive` | A stacked data archive floats beside the planet while records orbit the world on a bright ring. | Rendered · route OK |
| 45 | Data Science | Data Preprocessing (`preprocessing`) | Cleaning Sieve | `sieve` | Raw particles fall through three sieve rings and emerge as clean, uniformly spaced samples. | Rendered · route OK |
| 46 | Visualization | 2D Visualization Lab (`viz-2d`) | Coordinate Frame | `scatter2d` | A flat grid with axes and a scatter floats above the pole, its trend line traced by a moving pulse. | Rendered · route OK |
| 47 | Visualization | 3D Visualization Lab (`viz-3d`) | Spatial Cube | `cube` | A wireframe coordinate cube encloses the world with points suspended inside and a marker touring its edges. | Rendered · route OK |
| 48 | Visualization | Algorithm Animation Lab (`animation-lab`) | Keyframe Ring | `timeline` | Keyframes sit around the orbit like a timeline; a bright playhead traces the ring and one frame stays lit. | Rendered · route OK |
| 49 | Visualization | Neural Network Visualization (`neural-net`) | Layered Signal | `neural` | Four layers of nodes wrap the limb in an arc, fully connected by edges with pulses running through the network. | Rendered · route OK |
| 50 | Visualization | Decision Boundary Explorer (`decision-boundary`) | Living Contour | `boundary` | Two populations of points are divided by a wavy contour that breathes around the planet. | Rendered · route OK |
| 51 | Visualization | Regression Surface Explorer (`regression-surface`) | Fitted Paraboloid | `paraboloid` | A wireframe paraboloid floats above the pole with sample points hovering around the fitted surface. | Rendered · route OK |
| 52 | Visualization | Clustering Visualizer (`clustering-viz`) | Orbital Clusters | `orbits` | Three clusters of points hang in space around the planet, tied to centroids that a marker visits in turn. | Rendered · route OK |
| 53 | Visualization | Dimensionality Reduction Explorer (`dimred-viz`) | Projection Halo | `projection` | A high-dimensional cloud flattens toward its projection ring and unfolds again, with axes glowing at the tips. | Rendered · route OK |
| 54 | Visualization | Mathematical Geometry Lab (`geometry-lab`) | Nested Polyhedra | `polyhedra` | A wireframe icosahedron and octahedron nest around the world with vertex lights and an orbiting pulse. | Rendered · route OK |
| 55 | Visualization | Scientific Plot Gallery (`plot-gallery`) | Gallery of Plots | `gallery` | Three miniature plots orbit together, each with its own frame, line and glowing data points. | Rendered · route OK |
| 56 | Simulation | Model Training Simulator (`training-sim`) | Training Loop | `training` | The layered network runs beside an equator loss curve whose marker slides down as training proceeds. | Rendered · route OK |
| 57 | Simulation | Gradient Descent Simulator (`gd-sim`) | Descent Trail | `descent` | A bright trail descends the bowl surface between contour rings above the world, marking each optimisation step. | Rendered · route OK |
| 58 | Simulation | Classification Simulator (`classification-sim`) | Class Frontier | `boundary` | Two populations share the band; a living contour and a second frontier show the classifier separating them. | Rendered · route OK |
| 59 | Simulation | Regression Simulator (`regression-sim`) | Fitted Lines | `regression` | Observations ring the planet while a fitted line and a second candidate line compete for them. | Rendered · route OK |
| 60 | Simulation | Clustering Simulator (`clustering-sim`) | Cluster Migration | `centroids` | Three clusters orbit the band, their spokes pulsing as points are reassigned to the nearest centroid. | Rendered · route OK |
| 61 | Simulation | Probability Simulator (`probability-sim`) | Monte Carlo Bell | `montecarlo` | Samples rain into a band of bins under the true density while a pulse sweeps across the histogram. | Rendered · route OK |
| 62 | Simulation | Overfitting and Underfitting Simulator (`overfitting-sim`) | Wiggle Fit | `overfit` | A smooth truth curve is chased by a wildly wiggly fit through noisy samples; both wrap the limb. | Rendered · route OK |
| 63 | Simulation | Model Validation Simulator (`validation-sim`) | Cross-Validation Folds | `folds` | The ring is split into five validation folds; one held-out fold glows while a pulse tours the rest. | Rendered · route OK |
| 64 | Simulation | Hyperparameter Simulator (`hyperparameter-sim`) | Tuning Dials | `dials` | Four dials around the limb each search their own range, their pointers swinging independently. | Rendered · route OK |
| 65 | Simulation | Performance Analysis Simulator (`performance-sim`) | ROC Curve | `roc` | A smooth ROC arc rises above the pole beside the diagonal chance line, with an operating point sliding along it. | Rendered · route OK |
| 66 | What-If | What-if Playground (`playground`) | Parameter Sliders | `sliders` | Three slider tracks wrap the limb, their knobs sliding back and forth as parameters change. | Rendered · route OK |
| 67 | What-If | Hyperparameter Explorer (`hyperparameter-explorer`) | Search Ring | `dials` | Four tuning dials ring the planet while a bright marker tours an outer search orbit. | Rendered · route OK |
| 68 | What-If | Model Comparison Workbench (`model-comparison`) | Racing Hypotheses | `race` | Two candidate curves wrap the band and race around the planet at different speeds. | Rendered · route OK |
| 69 | What-If | Learning Rate Experiments (`learning-rate`) | Learning-Rate Stairs | `stairs` | A descending staircase traces successive optimisation steps while a pulse walks down the steps. | Rendered · route OK |
| 70 | What-If | Classification Threshold Explorer (`threshold`) | Threshold Sweep | `sigmoid` | The sigmoid curve wraps the limb while a bright marker sweeps back and forth across the decision cut. | Rendered · route OK |
| 71 | What-If | Feature Scaling Experiments (`scaling-experiments`) | Scale Trials | `scale` | Three scale rings surround pulsing bars while a marker tours the outer orbit, comparing normalisations. | Rendered · route OK |
| 72 | What-If | Dataset Noise Experiments (`noise-experiments`) | Noisy Samples | `noise` | A jittering cloud of noisy observations surrounds a calm underlying signal traced by a pulse. | Rendered · route OK |
| 73 | What-If | Model Complexity Experiments (`complexity-experiments`) | Complexity Fan | `complexity` | Three hypothesis curves of growing flexibility wrap the band, from a gentle wave to a restless ripple. | Rendered · route OK |
| 74 | What-If | Initialization Experiments (`initialization`) | Converging Starts | `converge` | Scattered starting points drift inward along curved paths and settle onto the orbit ring. | Rendered · route OK |
| 75 | What-If | Sensitivity Analysis (`sensitivity`) | Sensitivity Fan | `fan` | A fan of rays spreads from one point on the limb, each tip marking how strongly the output responds. | Rendered · route OK |
| 76 | Applications | Healthcare Demonstrations (`healthcare`) | Heartbeat Trace | `pulse` | An electrocardiogram trace wraps the limb with two beats per circuit and a bright pulse reading it. | Rendered · route OK |
| 77 | Applications | Financial Applications (`finance`) | Market Ring | `candle` | Candlesticks ring the planet, rising and falling with an orbiting market pulse. | Rendered · route OK |
| 78 | Applications | Education Applications (`education`) | Learning Stairs | `stairs` | An ascending staircase climbs around the limb inside a full orbit ring, with a pulse walking upward. | Rendered · route OK |
| 79 | Applications | Business Intelligence (`business`) | Business Gauges | `rings` | A circular bar chart of varying heights wraps the planet inside a glowing donut gauge. | Rendered · route OK |
| 80 | Applications | Image Recognition (`image-recognition`) | Detector Pixels | `pixels` | A pixel field floats above the pole with a detector box locked onto a patch and a pulse touring the box. | Rendered · route OK |
| 81 | Applications | Face Detection Pipeline (`face-pipeline`) | Detection Pipeline | `facepipeline` | The landmark mesh is framed by three stage brackets whose markers move from detection to evaluation. | Rendered · route OK |
| 82 | Applications | Real-world ML Case Studies (`case-studies`) | Case Web | `constellation` | Nine real-world cases form a web around the planet; each links to its two closest neighbours with pulses on the links. | Rendered · route OK |
| 83 | Applications | Complete Semester Project (`semester-project`) | Milestone Chain | `milestones` | Six project milestones sit along a bright arc; a pulse advances from the first stage to the finished one. | Rendered · route OK |
| 84 | Applications | Predictive Maintenance Intelligence (`predictive-maintenance`) | Degrading Turbine | `turbine` | A two-stage turbine rotor spins beside the world while a vibration trace runs along the lower limb and a degradation curve climbs toward the dashed failure threshold. | Visually inspected (high-res, 100-planet pass) |
| 85 | Python | Python Fundamentals for ML (`python-basics`) | Twin Ribbons | `ribbon` | Two intertwined ribbons wind around the planet, a quiet nod to the language's twin snakes. | Rendered · route OK |
| 86 | Python | NumPy (`numpy`) | Array Lattice | `lattice` | A four-by-four-by-four array of data cells encloses the world, with a marker touring the lattice edges. | Rendered · route OK |
| 87 | Python | Pandas (`pandas`) | Data Table | `table` | A curved table of rows and columns wraps the limb, one highlighted column pulsing as a marker scans it. | Rendered · route OK |
| 88 | Python | Matplotlib (`matplotlib`) | Line Chart | `linechart` | Axes and a jagged line chart float above the pole, its data points glowing as a pulse traces the series. | Rendered · route OK |
| 89 | Python | Scikit-learn (`sklearn`) | Estimator Pipeline | `pipeline` | Four estimator blocks sit in sequence around the limb with a pulse flowing from fit to predict. | Rendered · route OK |
| 90 | Python | Model Implementation (`model-implementation`) | Assembling Blocks | `assemble` | Four model components fly in from scattered positions and lock into a ring around the planet. | Rendered · route OK |
| 91 | Python | Code Examples (`code-examples`) | Code Tokens | `tokens` | Typed code tokens orbit the limb, the highlighted ones marking the lines that matter. | Rendered · route OK |
| 92 | Python | Interactive Python Laboratory (`python-lab`) | Bubbling Flask | `flask` | A glass flask floats beside the world with bubbles rising through its liquid while the whole rig turns slowly. | Rendered · route OK |
| 93 | Assessment | MCQ Assessment (`mcq`) | Option Bubbles | `choices` | Four option bubbles orbit the planet; the correct one glows bright while a pulse tours the choices. | Rendered · route OK |
| 94 | Assessment | Numerical Exercises (`numerical`) | Abacus Beads | `abacus` | Four rods of beads wrap the limb, each row sliding back and forth like a working abacus. | Rendered · route OK |
| 95 | Assessment | Algorithm Questions (`algorithm-questions`) | Flowchart Loop | `flowchart` | Decision nodes and a looping path circle the planet with two pulses circulating in opposite directions. | Rendered · route OK |
| 96 | Assessment | Mathematical Challenges (`math-challenges`) | Proof Polyhedra | `polyhedra` | Nested wireframe polyhedra and a bright equator ring surround the world, with a pulse tracing the outer shell. | Rendered · route OK |
| 97 | Assessment | Interactive Quizzes (`quizzes`) | Timed Quiz | `choices` | Five option bubbles ring the planet under a timer arc, the correct answer glowing as a pulse circles them. | Rendered · route OK |
| 98 | Assessment | Instant Feedback (`feedback`) | Response Ripples | `dialogue` | Three response rings ripple outward from the planet, each carrying a pulse at its own pace. | Rendered · route OK |
| 99 | Assessment | Viva Preparation (`viva`) | Oral Exchange | `dialogue` | Two speech nodes trade wave-shaped signals across the limb with pulses travelling both ways. | Rendered · route OK |
| 100 | Assessment | Learning Progress (`progress`) | Progress Arc | `progress` | A bright progress arc sweeps around the limb with milestone ticks and a pulse at its leading edge. | Rendered · route OK |

### Motif usage

| Motif | Planets |
| --- | --- |
| `abacus` | 1 |
| `archive` | 1 |
| `assemble` | 1 |
| `bars` | 1 |
| `bayes` | 1 |
| `boundary` | 2 |
| `bowl` | 1 |
| `branches` | 1 |
| `candle` | 2 |
| `centroids` | 2 |
| `checklist` | 1 |
| `choices` | 2 |
| `collapse` | 1 |
| `complexity` | 1 |
| `constellation` | 2 |
| `converge` | 1 |
| `cube` | 1 |
| `densities` | 1 |
| `descent` | 2 |
| `detector` | 1 |
| `dialogue` | 2 |
| `dials` | 2 |
| `eigen` | 1 |
| `ellipse` | 1 |
| `facepipeline` | 1 |
| `fan` | 1 |
| `flask` | 1 |
| `flowchart` | 1 |
| `folds` | 1 |
| `funnel` | 1 |
| `gallery` | 1 |
| `gapfill` | 1 |
| `gears` | 1 |
| `gesture` | 1 |
| `grove` | 1 |
| `histogram` | 1 |
| `landmark` | 1 |
| `lattice` | 2 |
| `linechart` | 1 |
| `manifold` | 1 |
| `margin` | 1 |
| `metric` | 1 |
| `milestones` | 1 |
| `montecarlo` | 1 |
| `mosaic` | 1 |
| `neural` | 1 |
| `noise` | 1 |
| `onehot` | 1 |
| `orbits` | 1 |
| `outlier` | 1 |
| `overfit` | 1 |
| `paraboloid` | 1 |
| `pipeline` | 1 |
| `pixels` | 2 |
| `polyhedra` | 2 |
| `progress` | 1 |
| `projection` | 1 |
| `pulse` | 1 |
| `race` | 1 |
| `radar` | 1 |
| `regression` | 2 |
| `reshape` | 1 |
| `ribbon` | 1 |
| `ridges` | 1 |
| `rings` | 1 |
| `roc` | 1 |
| `scale` | 2 |
| `scatter2d` | 1 |
| `shrink` | 1 |
| `sieve` | 1 |
| `sigmoid` | 2 |
| `sliders` | 1 |
| `stairs` | 2 |
| `stream` | 1 |
| `supply` | 1 |
| `table` | 1 |
| `tangent` | 1 |
| `tensor` | 2 |
| `timeline` | 1 |
| `tokens` | 2 |
| `training` | 1 |
| `turbine` | 1 |
| `valley` | 1 |

---

## 4. Bugs found and fixed during visual QA

| Symptom | Cause | Fix |
| --- | --- | --- |
| Lattice / sample dots rendered as black specks | `Field` enabled `vertexColors` on point clouds but the geometry carried no `color` attribute, so every sprite multiplied to black | `pointsGeometry(pos, cols)` now attaches the colour attribute; `Field` passes `pcols` |
| Signatures washed out on ringed planets | Translucent rings were drawn after the additive signature (same sort distance) and covered it with up to 50 % alpha | `PlanetSignature` sets `renderOrder = 3` on its descendants; the ring writes no depth, so signatures draw over it but are still occluded by the opaque planet |
| `python-basics` crashed (`Cannot read properties of undefined (reading 'push')`) | `Ribbon` motif pushed to `s.lines` / `s.lcols` that its `FieldSpec` never initialised | Initialised `lines` and `lcols`; a scan of all 38 renderers confirmed no other component has the same gap |
| `pca` read like an orbit ring | The ellipse sat in the wrong plane and its minor axis was hidden by the planet | Rebuilt as a true PCA composition: data cloud, residual stems to the first principal axis, both axes and the variance ellipse in the equatorial plane |
| `k-means` clusters bunched on one side / hidden in the ring plane | All three centroids shared a similar azimuth | Three clusters spread around the limb at different heights, wider clumps, larger centroid dots, four spokes each |
| `svm` street sat on the right limb with one class hidden behind the planet | Azimuth sign was used as "left/right", which actually splits front/back | Street and both classes centred on the front meridian |
| `mcq` / `quizzes` option bubbles bunched on the right | Same azimuth assumption | Bubbles distributed around the whole limb, rings face outward, correct answer filled and brighter |
| `gradient-descent` looked like `optimization` | The spiral trail tube was too thin to see | Brighter zig-zag trail tube plus step dots; contour rings thinned so the trail dominates |

---

## 5. Verification

### 5.1 Unit tests

`npx vitest run --testTimeout=20000` → **64 files, 750 tests passed**, including `src/three/signatures/signatures.test.ts` (7 tests):

1. every registered planet has a recipe and the recipe keys equal the registry;
2. every meaning is a real sentence (> 30 chars);
3. every motif id is valid and every colour is `#rrggbb`;
4. no two planets share a `(motif, variant, count, speed, tilt, colours)` tuple;
5. motif families stay small (largest family ≤ 6 planets; currently 2) and the motif vocabulary is fully used;
6. counts 1–80, speed 0.02–0.12, |tilt| ≤ 0.5, variant ≥ 0;
7. DactyloVox is preserved verbatim (`gesture`, "Gesture Signal Network", `#55d9ef / #9c8cff / #ffb49c`), unknown ids fall back gracefully, and recipes are deterministic.

### 5.2 Production build

`npx tsc --noEmit` clean; `npx vite build` succeeds (pre-existing >500 kB chunk-size warning only).

### 5.3 Browser verification

`node scripts/signature_verify.mjs` (Playwright, Chrome headless, SwiftShader) against the production preview build:

- route sweep of all 98 planet routes + 10 galaxy views;
- galaxy orbit-view screenshots for all 10 galaxies;
- hero screenshots for representative planets across every galaxy;
- mobile (390×844, DPR 2, touch, `prefers-reduced-motion: reduce`) hero render on `/galaxy/algorithms/knn`.

Results are written to `.artifacts/signatures/results.json` (see §5.5 for the numbers of the final run).

### 5.4 Known limitations (honest notes)

- Screenshots are produced by software rendering (SwiftShader) at low frame rates; they verify composition, legibility and absence of errors, not measured 60 FPS on real GPUs.
- In the **galaxy orbit view** signatures are scaled to each planet's orbital size and are deliberately subordinate to the planet; at the default camera distance the larger motifs (trees, faces, networks) read clearly, while compact ones (sweeps, small charts) read as distinct small glyphs rather than full illustrations. The hero view is where each signature reads in full.
- On ringed planets the signature is drawn over the ring (additive light); it is readable but the ring remains the dominant visual, by design of the preserved planet visuals.
- Every signature spins with its own speed, so at any single instant part of a wrapped motif may be behind the planet; this is intentional 3D depth, and the full motif is visible over one rotation.
- `60` signatures were verified by route/render checks and by the shared renderer tests, not by individual image inspection; they are listed as "Rendered · route OK" above.

---

## 6. Files changed in this branch

- `src/three/signatures/catalog.ts` (new)
- `src/three/signatures/kit.tsx` (new)
- `src/three/signatures/motifs-a.tsx` (new)
- `src/three/signatures/motifs-b.tsx` (new)
- `src/three/signatures/index.tsx` (new)
- `src/three/signatures/signatures.test.ts` (new)
- `src/three/GalaxyScene.tsx` (mounts the signature for every planet)
- `src/components/planet/PlanetHero.tsx` (mounts the signature in the hero; reduced-motion flag; hero camera fit for non-ringed worlds)
- `scripts/signature_verify.mjs` (new verification script)
- `docs/PLANET_ANIMATION_IDENTITIES.md` (this document)

---

## 7. The 100-planet expansion (27 December 2026)

The registry grew from 98 to **exactly 100** planets without removing, replacing, renaming or weakening any existing planet. Galaxy distribution: Algorithms 11 · Digital Artifacts 10 · Mathematics 12 · Data Science 12 · Visualization 10 · Simulation 10 · What-If 10 · Applications 9 · Python 8 · Assessment 8.

### 7.1 Planet 99 — FMCG Demand Intelligence & Replenishment (`artifacts/fmcg-demand`)

- **Why this planet.** The catalogue had forecasting and business topics but no end-to-end operational demand-planning artifact. Fast-moving consumer goods (food) makes the whole chain concrete: a daily demand series, promotion and holiday effects, shelf life, case packs, lead times and reorder cycles.
- **Engine (`src/ml/fmcg.ts`).** Deterministic synthetic 52-week daily history (364 days, 2025-12-29 → 2026-12-27) plus an 84-day forecast calendar for 6 SKUs (yogurt, juice, water, noodles, biscuits, milk powder), each with its own price, unit cost, case pack, shelf life, base demand, weekend lift, summer/winter amplitude, promotion uplift and yearly trend. A trade calendar marks promo weekends, two mega-promotion weeks and holidays.
- **Forecasting models.** (1) *Harmonic regression*: 12 features (intercept, linear trend, two weekly and two annual Fourier pairs, promotion flag, holiday flag), fitted by ridge regression (λ = 10⁻³·n); predictive variance uses σ²(1 + xᵀ(XᵀX + λI)⁻¹x). (2) *Holt–Winters*: additive level/trend with weekly seasonality (m = 7), smoothing parameters chosen by grid search. (3) *Seasonal naïve*: lag-7 baseline. Each is backtested on the final 56 days with WAPE, MAE, RMSE and bias; the best backtest model (harmonic on every SKU in the default data) is selected automatically unless overridden.
- **Uncertainty.** Forecast bands at 80% and 95% widen with the horizon through the regression predictive variance and a user-controlled volatility multiplier.
- **Replenishment mathematics.** Safety stock `SS = z·σ_L`, reorder point `ROP = μ_L + SS`, order-up-to level `S = μ_(L+R) + z·σ_(L+R)` with `z = Φ⁻¹(service level)`; inventory position `IP = on-hand + on-order`; order quantity `Q = ⌈(S − IP)⁺ / casePack⌉ · casePack`. Stockout risk `1 − Φ((IP − μ_L)/σ_L)` and expiry risk `Φ((on-hand − μ_shelf)/σ_shelf)` are reported alongside days of cover and excess stock.
- **Replenishment Score (0–100).** `RHS = 100 · [0.40·(1 − P_stockout) + 0.25·(1 − min(1, excess/S)) + 0.20·(1 − P_expiry) + 0.15·(1 − WAPE)]`, with bands Healthy ≥ 95, Watch ≥ 85, At risk ≥ 70, Critical < 70. The weights are explicit, bounded and exposed in the lab so the score is auditable rather than arbitrary.
- **Interactive lab (`src/components/labs/FmcgLab.tsx`).** KPI cards (7-day forecast, reorder point, safety stock, suggested order, days of cover, Replenishment Score), demand history + probabilistic forecast chart, weekly bars, inventory projection against ROP and S, risk cards and recommendation, what-if controls (service level, lead time, review period, on-hand, on-order, promo uplift, demand shift, volatility, model choice), score decomposition, model comparison table, six-SKU portfolio table, business insights, weekly table and formula card. Every control recomputes the engine through `useMemo`.
- **Guide (`src/content/algorithms/fmcg-demand.en.ts`).** Seven chapters (problem, demand, forecasting, uncertainty, replenishment, operations, interactive lab) with equations, tables, charts, worked examples, code, a 6-question quiz, 3 graded exercises (answers 581, 92.2, 276) and references; status `partial`.
- **Tests (`src/ml/fmcg.test.ts`, 11 tests).** Calendar and deterministic history, CDF/z quantiles, backtests, forecast bands and what-if response, aggregation, plan coherence, score bounds/weights, monotone what-if directions (lead time, service level, volatility, promo, demand shift, overstock, stockout, model switch) and finite scores for every SKU.
- **Identity.** Atmosphere family `w` ("Supply Drift"), environment `terran`, palette `harvest` (`#f0b35e`, `#6fd6a0`, `#fff4e2`), motif `supply`.

### 7.2 Planet 100 — Predictive Maintenance Intelligence (`applications/predictive-maintenance`)

- **Selection reasoning.** The 98-planet catalogue was audited for missing ML applications: it already covered finance risk, business demand, healthcare, education, image recognition, face pipelines and a semester project, but had **no industrial / manufacturing / IoT condition-monitoring application**. Predictive maintenance was chosen because it is (a) genuinely absent, (b) mathematically rich, (c) operationally important, and (d) visually and interactively distinct from every existing planet.
- **Engine (`src/ml/predictive.ts`).** Four pumps with hidden degradation physics: healthy `P-101` (no failure inside the horizon), cooling-degraded `P-102`, process-degraded `P-103` (near failure) and transfer-degraded `P-104`. Sensor channels: vibration, temperature, current and pressure, each with a load-dependent component, noise and a monotone wear curve `wear(t) = (e^{r·t/T} − 1)/(e^r − 1)`. Deviations are load-compensated, sign-corrected and combined into a weighted degradation index `D` and health index `HI = 100·(1 − D/D_fail)`.
- **Anomaly detection.** Robust z-scores against a healthy reference window (median + 1.4826·MAD) with a configurable threshold; precision, recall, F1 and true/false positives are reported against the hidden `wear > 0.12` ground truth.
- **Remaining useful life.** Ordinary least squares on `ln D(t) = a + b·t` over a configurable window; `RUL = ln(D_fail / D_now)/b` with `σ ≈ RUL·σ_b/b` and an 80% interval `RUL ± 1.2816σ`. A fit is only trusted when R² > 0.5 and n ≥ 7; otherwise the unit is labelled `Stable` and maintenance is deferred.
- **Cost-optimal decision (Barlow–Hunter age replacement).** Expected cost per operating day `R(k) = [C_pm·P(RUL ≥ k) + C_fail·P(RUL < k)] / [E[min(RUL, k)] + d_pm·P(RUL ≥ k) + d_fail·P(RUL < k)]`; the lab minimises `R(k)` over k and reports the savings against run-to-failure.
- **Interactive lab (`src/components/labs/PredictiveLab.tsx`).** Pump tabs, KPI cards (health index, RUL with 80% interval and hidden truth, risk band, optimal maintenance day, cost per operating day, anomaly alerts), health-index history with anomaly flags, degradation curve with fitted trend and projected threshold crossing, expected-cost curve with optimum, sensor cards, what-if controls (z threshold, trend window, D_fail, preventive cost, failure cost, load normalisation, calibration gain, noise multiplier), fleet table, anomaly-score card with threshold trade-off table and method card.
- **Guide (`src/content/algorithms/predictive-maintenance.en.ts`).** Seven chapters (problem, condition monitoring, RUL, decision, anomaly detection, practice, interactive lab) with equations, tables, charts, worked examples, code, a 6-question quiz, 3 graded exercises (answers 43.6, 2.5, 51700) and references; status `partial`.
- **Tests (`src/ml/predictive.test.ts`, 7 tests).** Deterministic telemetry and monotone wear, bounded health index, anomaly precision/recall/F1 and threshold monotonicity, log-trend fit and RUL interval, RUL accuracy against hidden truth (P-102 and P-103 within tolerance, P-101 unreliable/defer), interior cost optimum and savings, and what-if directions (failure cost, preventive cost, D_fail, noise, calibration gain, window, z threshold).
- **Identity.** Atmosphere family `m` ("Turbine Haze"), environment `forge`, palette `forge` (`#f0a35e`, `#7fd0ff`, `#f5f3ec`), motif `turbine`.

### 7.3 Count references updated to 100

- `src/components/planet/PlanetExperience.tsx` now derives "N knowledge worlds" from `GALAXIES` (100) instead of a hardcoded 97.
- `index.html` meta description and `scripts/generate-prerender.mjs` description: "ten galaxies, 100 learning planets".
- `README.md` status table updated (100 planets, 100 registered guides, 54 labs, 0 planets without a guide).
- `public/sitemap.xml` regenerated: 113 URLs (100 planets + 10 galaxies + 3 static pages).
- `docs/CONTENT_STATUS.md` regenerated for 100 planets (Complete 0 / Partial 100 / Pending 0).
- `src/audio/engine.ts` comment, `scripts/signature_verify.mjs` comment and test assertions in `universe.test.ts`, `planets.test.ts`, `planetKnowledge.test.ts`, `questions.test.ts`, `settle.test.ts` and `signatures.test.ts` updated to 100.
- Historical documents (`ACADEMIC_GUIDES_LEDGER.md`, `BATCH_PROGRESS.md`, `FINAL_97_PLANET_AUDIT.md`, `HANDOFF_PROMPT.md`, `CINEMATIC_UNIVERSE_2026.md`, `AUDIO_EXPERIENCE.md`, `PLANET_DATA_AND_VISUALIZATION_STANDARD.md`) describe earlier snapshots and carry a header note pointing to the current 100-planet counts; unrelated numbers (CSS values, data points, quiz answers) were left untouched.

---

## 8. Realistic animation refinements (no cartoon style, no generic rings)

### 8.1 DactyloVox — from pictogram palms to tracking-landmark realism

`src/three/DactyloVoxOrbit.tsx` was rewritten. The earlier cartoon palm silhouettes, mouth shape and two solid torus orbit rings were removed. It now renders:

- three floating hands as **21-landmark MediaPipe-style skeletons** (wrist, thumb CMC/MCP/IP/TIP, four fingers MCP/PIP/DIP/TIP) joined by a palm arch and finger chains — the wrist connects only to the index and pinky knuckles and the thumb base closes the palm, so each hand reads as a hand, not a fan;
- joint and fingertip point clouds (soft radial sprites) and bone line segments, tinted cyan with one coral hand;
- a **front speech equalizer** of 40 instanced bars with per-bar colour (cyan, indigo, coral) whose heights follow a multi-frequency speech envelope;
- **directed acoustic wavefront arcs** (three partial arcs, not full circles) expanding and fading from a voice emitter;
- four pulsing recognition nodes connected by three signal arcs with travelling pulses, and a dotted telemetry track instead of a solid orbit ring.

Reduced motion freezes all motion at a composed still; geometry is created once and disposed on unmount.

### 8.2 New motif `supply` — FMCG demand and replenishment

A front-facing composition with no orbit ring: (1) a 32-bar **demand signal** wrapped across the upper limb with a weekly rhythm, a slow ripple and occasional promotion spikes; (2) two open, undulating **supply lanes** crossing the front of the world with instanced parcels streaming left to right; (3) three **depots** whose instanced crates drain toward a reorder-point tick and refill in a sawtooth replenishment cycle. Four draw calls (three `InstancedMesh` groups plus one `Field`), deterministic, frozen under reduced motion.

### 8.3 New motif `turbine` — predictive maintenance

A two-stage **bladed turbine rotor** beside the world: front stage (rim, hub, pitched steel-blue blades) and rear stage (smaller warm rim and blades) counter-rotate about their own tilted axis; a **vibration trace** (high-frequency ripple on a slow envelope) runs along the lower limb; a **degradation curve** climbs on the right toward a dashed failure-threshold line, with a marker tracking the curve and a highlighted threshold point. The rotor spins like machinery; nothing is an orbit ring. Reduced motion holds the rotor at fixed angles.

### 8.4 Material and ring policy

- The two new motifs deliberately avoid closed torus/ellipse rings around the planet; the only rings in `turbine` are the rotor rims (machine parts) and the partial wavefront arcs in DactyloVox.
- Existing 98 signatures and planet surfaces, halos, clouds, rings and weather layers were preserved; the new motifs use the same additive, depth-tested material language as the rest of the system so they sit naturally in the universe.
- Visual checks at 3× device scale confirmed the new compositions are legible and correctly framed: hands fully inside the hero frame, depots and vibration trace clear of the caption overlay.

---

## 9. HD rendering policy and audio review

### 9.1 HD on every screen

| Setting | Before | After |
| --- | --- | --- |
| Hero canvas DPR (`PlanetHero.tsx`) | desktop `[1, 1.35]`; touch capped 1.25 on light tier | device DPR up to **2×** on desktop, laptop, tablet and mobile; the light tier no longer drops the hero below 1.5× |
| Hero WebGL context | `antialias: false` | `antialias: true` (MSAA on the small hero canvas) |
| Touch DPR policy (`state/resolution.ts`) | light cap 1.25 / 1.0 Mpx; balanced cap 2 / 2.4 Mpx; floor 0.85 | light cap 1.5 / 1.8 Mpx; balanced cap 2 / 4.2 Mpx; floor 1.0 |
| 2D overlays | atmosphere canvas ≤ 1.5×; particle field 1.25× coarse / 1.75× fine | both up to 2× |
| Hero camera / composition | unchanged (z = 5.0, fov 38; ringed z = 8) | unchanged; new signatures authored to fit the frame |

Performance is still governed by the existing quality tiers (effect density, star counts, particle budgets), adaptive DPR governor and `frameloop` pause when the hero scrolls out of view. Verified hero backing-store ratios: desktop 1440×900 @2× → 2.0; tablet 820×1180 @2× → 2.0; mobile 390×844 @3× → 2.0 (capped); 1280×800 @1× → 1.0.

### 9.2 Audio system review

The audio system was reviewed separately from visuals: one `AudioManager` owns at most one `AudioContext` and one engine; `start()` is idempotent and resumes rather than re-creating; `boot()` builds the engine once; the master bus is trimmed (0.55) into a `DynamicsCompressor` (threshold −16 dB, knee 20, ratio 3.2) so layered chords and effects do not clip; music fades in over 8.5 s and fades out over 1.2 s before sources are stopped; `startTransition()` stops any previous travel layer before starting a new one and `stopTransition()` ramps it out and disconnects nodes; every sound effect is rate-limited per name (hover 180 ms, galaxy 250 ms, planet 350 ms, result 1200 ms, correct 200 ms, complete 400 ms); visibility changes suspend/resume the context; `dispose()` stops the scheduler, music, effects and transition. Both new labs carry `data-lab="interactive"` so slider releases and select changes trigger the existing quiet result tick. The audio identity (synthesised score, per-galaxy tones, per-planet resonant layer) is unchanged.

**Playback testing:** `AUDIO_BASE=http://127.0.0.1:5173 node scripts/audio_verify.mjs` was run against the dev server in headless Chrome (SwiftShader, `--autoplay-policy=user-gesture-required`, plus a simulated blocked-autoplay browser) so the script can read its diagnostics handle: **43/43 checks passed** — one AudioContext across landing → universe → galaxy → planet navigation, mute/unmute and reload cycles; active voices on automatic start and after the first gesture; gentle default levels (music 0.32, effects 0.40); volume sliders and switches persisted; travel layers started on navigation; mute stops all music voices; missing Web Audio degrades to "Audio unavailable" without breaking lessons; blocked autoplay stays silent until the first ordinary gesture; mixer panels fit at 390 and 360 px and desktop 1440/1920; no console or page errors. Three stale assertions in the script were updated: route changes now start the camera-driven travel layer (checked by oscillator creation on the same context) rather than a one-shot effect, and the HUD logo selector now uses the current `.ns-hud-brand` markup.

---

## 10. Verification evidence (100-planet pass)

- `npx tsc --noEmit`: clean.
- `npx vitest run --testTimeout=30000`: **66 files, 776 tests passed** (including 7 signature tests, 11 FMCG engine tests, 7 predictive-maintenance tests, 100 guide-render tests, 54 lab-render tests and 203 registry audits).
- Production build: `npx vite build --outDir dist-sig --emptyOutDir false` succeeded (pre-existing >500 kB chunk warning only). Note: `npm run build` was blocked by the sandbox because Vite's default `emptyOutDir` would delete `dist/assets`; the build was therefore verified into a separate output directory without deleting existing files.
- `scripts/_qa100.mjs` (temporary, removed before commit) — Playwright device QA: **37/37 checks passed** at 1440×900 @2×, 1280×800, 820×1180 @2× touch, 390×844 @3× touch and 360×780 @2× touch: hero DPR, no horizontal overflow, both new labs mounted, FMCG controls (lead time, demand shift, service level, model switch, SKU tabs) and predictive controls (failure cost, noise multiplier, calibration gain, pump tabs) genuinely update the computed KPIs, no console or page errors.
- `SWEEP_ONLY=1 node scripts/signature_verify.mjs` — route sweep of all **100** planet routes: **100/100 loaded, 0 route errors, 0 failures** (`.artifacts/signatures/results.json`).
- Visual inspection: high-resolution hero crops of `fmcg-demand`, `predictive-maintenance` and `dactylovox` were inspected after the final tuning pass; galaxy orbit views of `artifacts` and `applications` were rendered without errors.

### Known limitations (100-planet pass)

- All data in the two new planets is **synthetic and deterministic** (seeded), designed for teaching; the engines are not fitted to a real retailer's or plant's data.
- The Replenishment Score weights (0.40 / 0.25 / 0.20 / 0.15) are a documented design choice, not an industry standard; the lab exposes them so they can be challenged.
- Browser checks ran under software WebGL (SwiftShader) in headless Chrome; they verify rendering, layout, HD backing-store sizes and interaction logic, not frame rates on physical mobile GPUs.
- Audio was verified by automated Web Audio instrumentation (context count, active voices, state transitions) in headless Chrome, not by listening on physical speakers or iOS Safari; subjective mix quality on real devices remains for the owner to judge.
- Audio diagnostics (`window.__noesitaraAudio`) exist only in development builds, so the audio script must run against the dev server; the production preview was verified for absence of errors and layout, not for internal audio counters.


---

## 11. Environment, biome and weather pass (branch `feat/planet-environment-audit`)

This pass followed the 100-planet expansion. It did not add or rename planets; it made every world's environment match its subject and removed the remaining placeholder sections.

### 11.1 What changed

- **Biomes** — `src/data/biomes.ts` defines 32 biomes grouped under the 11 surface kinds and assigns one explicitly to each of the 100 planets. Each biome carries its own atmosphere, climate, signature phenomenon, topic link and weather family; `ATMOSPHERES` and the weather labels were regenerated from it.
- **Surface shaders** — the planet fragment shader now takes a `uBiome` uniform and branches inside each kind on the biome (e.g. terran ocean / forest / savanna / tundra / volcanic arc; ice glacier / snowball / cryo; desert dunes / mesa; gas banded / ice giant / hot Jupiter / ringed; storm cyclone / supercell / hurricane; crystal geode / glass / prism; aurora magnetic / ice / sea; forge foundry / magma / slag; data circuit / server / fibre; lava rivers; rocky cratered / canyon). Fluid worlds (gas, storm, aurora) use a smooth silhouette instead of the lumpy rock displacement. `BIOME_STYLE` gives each biome its own palette, roughness, metalness and halo.
- **Weather** — `src/components/planet/weather.ts` paints the overlay per biome and kind: diamond dust vs blowing snow, storm rain with sheet lightning and ripples, aurora curtains and rays, freezing fog banks, biome-tinted sand sheets, pollen/fireflies/leaves, jet-stream streaks or fibre light pulses, scanning beams or refracted shafts, embers with ash and heat shimmer, ring-plane ice grains. Settled material now includes ash; the cartoon snowman was removed.
- **World & Atmosphere section** — new `#environment` section on every planet page with a biome dossier and a computed one-dimensional energy-balance climate model (stellar flux, albedo, greenhouse, internal heat and rotation → mean temperature, pole–equator contrast, ice line, circulation cells, wind belts) drawn on a latitude-band globe.
- **Concept workbench** — the 46 planets without a full lab now show a genuinely computed, topic-aware workbench (`ConceptProbe`, eleven numerical engines in `probes.ts`, assigned in `data/conceptProbes.ts`) instead of a seeded random schematic and "being developed" copy. The "LAB MODULE — planned" card was replaced by a practical protocol derived from the planet's knowledge record.
- **Motif corrections** — `Face` in `src/three/signatures/motifs-b.tsx` was rebuilt as a landmark mesh (it previously read as a cartoon smiley face); `Surface` in `motifs-a.tsx` variants 1 and 4 were rebuilt as a bowl surface with contours and spokes (they previously read as floating orbit rings).
- **Audio** — `PlanetPlayer.stop()` in `src/audio/cosmic.ts` now releases oscillators that were already scheduled for the next bar when the planet is muted or switched away, so a muted page leaves no sources running (fixes the `audio_verify.mjs` mute check). The audio engine, scores and mixer behaviour are otherwise unchanged.
- **Mobile** — long KaTeX display formulas inside laboratories scroll inside their own box instead of widening the page at 360 px.

### 11.2 Verification (environment pass)

- `npx tsc --noEmit`: clean.
- `npx vitest run --testTimeout=30000 --pool=forks --poolOptions.forks.singleFork`: **73 files, 810 tests passed** (adds `biomes.test.ts`, `probes.test.ts` for the 11 workbench engines and the climate model).
- Production build: `npx vite build --outDir dist-sig --emptyOutDir false` succeeded.
- `SWEEP_ONLY=1 node scripts/signature_verify.mjs`: all 100 planet routes loaded with 0 route errors.
- `AUDIO_BASE=http://127.0.0.1:5173 node scripts/audio_verify.mjs`: 43/43 checks pass after the `PlanetPlayer.stop()` fix (one AudioContext, mute leaves 0 active oscillators, unmute restarts on the same context).
- Headless Chrome (SwiftShader) hero captures of all 11 kinds and interactive checks of the workbench and world model on desktop and mobile; 360 px overflow re-checked on the production build.
- Per-planet audit table: `docs/ENVIRONMENT_AUDIT_100.md`.

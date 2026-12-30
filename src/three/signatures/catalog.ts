/**
 * Planet animation identities: one hand-written, subject-specific signature recipe per planet.
 *
 * Each recipe names the motif that renders the planet's signature, the palette it uses and the
 * parameters that make its motion unique. Related topics may share a motif family, but every
 * planet gets its own variant, count, speed, tilt and palette so no two worlds animate alike.
 */
export type MotifId =
  | 'gesture' | 'constellation' | 'ridges' | 'densities' | 'histogram' | 'montecarlo' | 'bayes' | 'sigmoid'
  | 'regression' | 'margin' | 'branches' | 'grove' | 'flowchart' | 'centroids' | 'mosaic' | 'orbits' | 'outlier'
  | 'ellipse' | 'eigen' | 'collapse' | 'projection' | 'manifold' | 'tangent' | 'bowl' | 'paraboloid' | 'valley'
  | 'descent' | 'overfit' | 'complexity' | 'converge' | 'fan' | 'boundary' | 'neural' | 'training' | 'scatter2d'
  | 'noise' | 'lattice' | 'tensor' | 'gapfill' | 'onehot' | 'checklist' | 'table' | 'pixels' | 'bars' | 'rings'
  | 'linechart' | 'roc' | 'stairs' | 'abacus' | 'progress' | 'candle' | 'gallery' | 'race' | 'folds' | 'stream'
  | 'reshape' | 'sieve' | 'pipeline' | 'assemble' | 'milestones' | 'tokens' | 'landmark' | 'detector'
  | 'facepipeline' | 'archive' | 'gears' | 'scale' | 'radar' | 'dials' | 'sliders' | 'dialogue' | 'choices'
  | 'pulse' | 'flask' | 'ribbon' | 'polyhedra' | 'cube' | 'timeline' | 'metric' | 'shrink' | 'funnel'
  | 'supply' | 'turbine'

export type Palette = [string, string, string]

export interface PlanetSignature {
  motif: MotifId
  /** Short name of the visual language, shown in the planet's signature caption. */
  title: string
  /** One sentence on how the animation communicates the subject. */
  meaning: string
  colors: Palette
  count: number
  speed: number
  tilt: number
  variant: number
}

export type SignatureRecipe = Pick<PlanetSignature, 'motif' | 'title' | 'meaning' | 'colors'> & Partial<Pick<PlanetSignature, 'count' | 'speed' | 'tilt' | 'variant'>>

const P = {
  gold: ['#e7b45b', '#7aa7ff', '#f5f3ec'] as Palette,
  ice: ['#7fd0ff', '#a9b8ff', '#f2fbff'] as Palette,
  signal: ['#55d9ef', '#9c8cff', '#ffb49c'] as Palette,
  ember: ['#ff8a3d', '#ffc46b', '#ffe9d2'] as Palette,
  forest: ['#7fd6a0', '#e7b45b', '#d8f5e6'] as Palette,
  rose: ['#e88aa8', '#ffc38a', '#ffe6ee'] as Palette,
  violet: ['#b59cff', '#6fd6ff', '#f0eaff'] as Palette,
  teal: ['#5fd6c0', '#7aa7ff', '#eafffb'] as Palette,
  sand: ['#e7c48a', '#c98f5a', '#fff3df'] as Palette,
  mint: ['#8fe3c8', '#5fb8ff', '#f0fff9'] as Palette,
  python: ['#f2c94c', '#4b8bbe', '#f5f3ec'] as Palette,
  pandas: ['#e7b45b', '#4b8bbe', '#f5f3ec'] as Palette,
  sklearn: ['#f2a65a', '#4b8bbe', '#f5f3ec'] as Palette,
  cyan: ['#55d9ef', '#9c8cff', '#f5f3ec'] as Palette,
  harvest: ['#f0b35e', '#6fd6a0', '#fff4e2'] as Palette,
  forge: ['#f0a35e', '#7fd0ff', '#f5f3ec'] as Palette,
} as const

const S = (motif: MotifId, title: string, meaning: string, colors: Palette, opts: Partial<Pick<PlanetSignature, 'count' | 'speed' | 'tilt' | 'variant'>> = {}): SignatureRecipe => ({ motif, title, meaning, colors, ...opts })

export const PLANET_SIGNATURES: Record<string, SignatureRecipe> = {
  /* ---------------------------------------------------------------- 1 · Algorithms */
  'knn': S('constellation', 'Neighbour Constellation', 'A query star links to its three nearest neighbours; they glow, join into a voting triangle, and pulses travel the links.', P.gold, { count: 9, speed: 0.05, tilt: 0.24 }),
  'naive-bayes': S('ridges', 'Posterior Ridges', 'Two class densities rise around the limb; their crossing point marks the decision boundary and a pulse rides between the peaks.', P.gold, { count: 16, speed: 0.045, tilt: -0.2, variant: 0 }),
  'linear-regression': S('regression', 'Least-Squares Belt', 'A scatter of observations wraps the planet while a fitted line threads through them and residual stems pulse back to it.', P.gold, { count: 16, speed: 0.04, tilt: 0.3, variant: 0 }),
  'logistic-regression': S('sigmoid', 'Sigmoid Threshold', 'An S-shaped probability curve climbs around the limb, cut by a decision meridian where the classes trade places.', P.ice, { count: 12, speed: 0.05, tilt: -0.25, variant: 0 }),
  'svm': S('margin', 'Maximum-Margin Street', 'Two classes sit either side of a three-line street; the support vectors glow on the margin walls as a pulse crosses between them.', P.gold, { count: 16, speed: 0.045, tilt: 0.2, variant: 0 }),
  'decision-trees': S('branches', 'Impurity Branches', 'A binary tree grows outward from the limb; two pulses race root-to-leaf along different branches.', P.forest, { count: 10, speed: 0.05, tilt: 0.14, variant: 0 }),
  'random-forests': S('grove', 'Bagged Grove', 'Five small trees ring the planet, each voting on its own; pulses circulate through the grove.', P.forest, { count: 10, speed: 0.04, tilt: -0.16, variant: 1 }),
  'k-means': S('centroids', 'Centroid Orbits', 'Three groups of points huddle around their centroids; spokes tie each centroid to its members while a marker tours them.', P.gold, { count: 24, speed: 0.05, tilt: 0.22, variant: 0 }),
  'pca': S('ellipse', 'Principal Ellipse', 'A scatter of samples projects onto the first principal axis with residual stems, both axes and the variance ellipse around the world.', P.violet, { count: 12, speed: 0.05, tilt: 0.35, variant: 0 }),
  'manifold-learning': S('manifold', 'Swiss Roll', 'A rolled sheet of points curls around the planet, its two boundary ribbons tracing the intrinsic manifold.', P.teal, { count: 40, speed: 0.06, tilt: 0.3, variant: 0 }),
  'face-detection': S('landmark', 'Landmark Mask', 'A facial contour and landmark points wrap the front hemisphere while a scanning meridian sweeps across the face.', P.ice, { count: 12, speed: 0.05, tilt: 0.04, variant: 0 }),

  /* ---------------------------------------------------------------- 2 · Digital Artifacts */
  'student-performance': S('bars', 'Forecast Bars', 'A rising row of forecast bars follows the learner around the limb, with a trend line and a lit final prediction.', P.sand, { count: 6, speed: 0.05, tilt: 0.25, variant: 0 }),
  'customer-segmentation': S('mosaic', 'Segment Mosaic', 'Coloured customer segments form a broken mosaic ring; a marker tours the segments as they breathe apart.', P.rose, { count: 16, speed: 0.04, tilt: -0.2, variant: 1 }),
  'house-price': S('candle', 'Market Candles', 'Candlestick bodies and wicks ring the planet, rising and falling with an orbiting market pulse.', P.sand, { count: 12, speed: 0.04, tilt: 0.2, variant: 8 }),
  'text-classifier': S('tokens', 'Token Stream', 'Typed tokens orbit the world; flagged tokens glow and a classifier pulse tours the stream.', P.cyan, { count: 12, speed: 0.05, tilt: -0.2, variant: 6 }),
  'eval-workbench': S('checklist', 'Evaluation Tiles', 'A grid of check tiles circles the planet; passing cells carry a tick while a scanner sweeps across the rows.', P.mint, { count: 12, speed: 0.04, tilt: 0.25, variant: 4 }),
  'churn': S('funnel', 'Retention Funnel', 'Four narrowing rings form a funnel around the limb; one pulse falls through to the retained core while others drift away.', P.ember, { count: 12, speed: 0.05, tilt: 0.18, variant: 0 }),
  'dimred-studio': S('collapse', 'Collapsing Cloud', 'A spherical cloud of high-dimensional points breathes flat into its projection rings, then unfolds again.', P.violet, { count: 44, speed: 0.04, tilt: 0.3, variant: 2 }),
  'face-demo': S('detector', 'Detector Brackets', 'The landmark face is framed by detection brackets and confidence bars while the scan meridian checks it.', P.mint, { count: 12, speed: 0.05, tilt: 0.06, variant: 1 }),
  'dactylovox': S('gesture', 'Gesture Signal Network', 'Floating hand gestures, speech waves, signal nodes and luminous arcs orbit the Earth-like globe, translating sign into speech.', P.signal, { count: 18, speed: 0.035, tilt: 0, variant: 0 }),
  'fmcg-demand': S('supply', 'Demand & Replenishment Flow', 'A weekly demand signal with promotion spikes runs across the upper limb while parcels stream left to right along two wavy supply lanes and three depots stack and drain their crates in a reorder cycle.', P.harvest, { count: 18, speed: 0.045, tilt: 0.18, variant: 0 }),

  /* ---------------------------------------------------------------- 3 · Mathematical Foundations */
  'linear-algebra': S('lattice', 'Basis Lattice', 'A lattice of points on the faces of an enclosing cube visualises the vector space spanned by the basis.', P.ice, { count: 5, speed: 0.05, tilt: 0.3, variant: 0 }),
  'probability': S('densities', 'Three Densities', 'Three bell curves of different spread share the band, with sample points and a pulse riding the middle one.', P.violet, { count: 22, speed: 0.04, tilt: 0.2, variant: 1 }),
  'statistics': S('histogram', 'Sample Histogram', 'A histogram of samples stands around the limb under a fitted bell curve, with the mean marked by a bright pulse.', P.ice, { count: 11, speed: 0.04, tilt: -0.2, variant: 2 }),
  'calculus': S('tangent', 'Tangent Sheet', 'A curved sheet floats above the pole with a tangent plane resting at one point and a pulse tracing the slope.', P.ice, { count: 9, speed: 0.05, tilt: 0.25, variant: 0 }),
  'optimization': S('bowl', 'Descent Bowl', 'Contour rings mark the walls of a bowl above the world; a bright marker spirals down to the minimum.', P.ember, { count: 12, speed: 0.06, tilt: 0.2, variant: 1 }),
  'vectors-matrices': S('tensor', 'Matrix Slice', 'A four-by-four-by-four lattice of vectors encloses the world, its top face highlighted, showing rows and columns at once.', P.violet, { count: 4, speed: 0.05, tilt: -0.3, variant: 1 }),
  'eigen': S('eigen', 'Eigen Ellipses', 'Two ellipses of different eccentricity share their centre, with eigenvector tips glowing at the axes.', P.violet, { count: 12, speed: 0.05, tilt: 0.3, variant: 1 }),
  'distance': S('metric', 'Calibrated Arc', 'Two worlds are joined by a tick-marked metric arc inside concentric neighbourhood rings; a pulse measures the gap.', P.teal, { count: 12, speed: 0.05, tilt: 0.18, variant: 0 }),
  'loss-functions': S('valley', 'Loss Valley', 'A U-shaped valley floats above the planet with its minimum lit and a marker sliding along the curve.', P.ember, { count: 12, speed: 0.05, tilt: 0.15, variant: 3 }),
  'gradient-descent': S('descent', 'Descent Spiral', 'A trail spirals down the contour rings of a bowl, with a bright marker following the path to the minimum.', P.ember, { count: 12, speed: 0.055, tilt: 0.2, variant: 4 }),
  'bayes': S('bayes', 'Posterior Exchange', 'Two overlapping hypotheses trade weight around the limb while prior and posterior bars update on opposite meridians.', P.violet, { count: 14, speed: 0.05, tilt: 0.2, variant: 0 }),
  'regularization': S('shrink', 'Penalty Pull', 'Coefficient bars around the ring repeatedly shrink toward zero as the penalty ring pulses around them.', P.ice, { count: 14, speed: 0.05, tilt: -0.2, variant: 0 }),

  /* ---------------------------------------------------------------- 4 · Data Science */
  'acquisition': S('stream', 'Acquisition Streams', 'Three streams of records arc inward from the outer ring and converge on a glowing collector.', P.teal, { count: 12, speed: 0.05, tilt: 0.2, variant: 0 }),
  'scraping': S('pixels', 'Scraper Beams', 'Three page tiles orbit the world and send beams of extracted fields into a central collector.', P.cyan, { count: 12, speed: 0.04, tilt: -0.2, variant: 1 }),
  'representation': S('tensor', 'Tensor Lattice', 'A four-by-four-by-four lattice of data cells encloses the planet, its top slice marked with bright cells while a marker tours the cube.', P.teal, { count: 4, speed: 0.045, tilt: -0.3, variant: 1 }),
  'exploration': S('radar', 'Exploration Sweep', 'A radar sweep circles the planet and lights up sample points as it passes them.', P.teal, { count: 16, speed: 0.05, tilt: 0.25, variant: 0 }),
  'wrangling': S('reshape', 'Reshaping Tables', 'Three curved tables bend and align around the limb, their rows merging into one tidy view.', P.teal, { count: 12, speed: 0.04, tilt: -0.2, variant: 1 }),
  'missing-values': S('gapfill', 'Gap Fill', 'A regular grid of data points has holes; bright markers arrive one by one to fill the gaps.', P.ice, { count: 11, speed: 0.05, tilt: 0.15, variant: 2 }),
  'outliers': S('outlier', 'Distant Outlier', 'A tight, well-behaved population sits on the band while one distant point glows far from the crowd.', P.ember, { count: 28, speed: 0.04, tilt: 0.25, variant: 3 }),
  'feature-engineering': S('gears', 'Feature Gears', 'Three interlocking gears turn around the limb, transforming raw inputs into engineered features.', P.sand, { count: 12, speed: 0.05, tilt: 0.2, variant: 0 }),
  'scaling': S('scale', 'Unit Scale', 'Rings mark the unit range while bars around the planet pulse into a common scale.', P.cyan, { count: 12, speed: 0.04, tilt: 0.2, variant: 0 }),
  'encoding': S('onehot', 'One-Hot Slots', 'Two rings of category slots orbit the world; one slot in each ring is lit to show the active code.', P.violet, { count: 12, speed: 0.05, tilt: -0.2, variant: 3 }),
  'dataset-repository': S('archive', 'Living Archive', 'A stacked data archive floats beside the planet while records orbit the world on a bright ring.', P.teal, { count: 12, speed: 0.04, tilt: 0.2, variant: 0 }),
  'preprocessing': S('sieve', 'Cleaning Sieve', 'Raw particles fall through three sieve rings and emerge as clean, uniformly spaced samples.', P.mint, { count: 12, speed: 0.05, tilt: 0.2, variant: 2 }),

  /* ---------------------------------------------------------------- 5 · Visualization & Animation */
  'viz-2d': S('scatter2d', 'Coordinate Frame', 'A flat grid with axes and a scatter floats above the pole, its trend line traced by a moving pulse.', P.rose, { count: 14, speed: 0.04, tilt: 0.05, variant: 0 }),
  'viz-3d': S('cube', 'Spatial Cube', 'A wireframe coordinate cube encloses the world with points suspended inside and a marker touring its edges.', P.rose, { count: 26, speed: 0.06, tilt: 0.35, variant: 0 }),
  'animation-lab': S('timeline', 'Keyframe Ring', 'Keyframes sit around the orbit like a timeline; a bright playhead traces the ring and one frame stays lit.', P.gold, { count: 8, speed: 0.05, tilt: 0.2, variant: 0 }),
  'neural-net': S('neural', 'Layered Signal', 'Four layers of nodes wrap the limb in an arc, fully connected by edges with pulses running through the network.', P.rose, { count: 5, speed: 0.05, tilt: 0.1, variant: 0 }),
  'decision-boundary': S('boundary', 'Living Contour', 'Two populations of points are divided by a wavy contour that breathes around the planet.', P.rose, { count: 30, speed: 0.05, tilt: 0.2, variant: 0 }),
  'regression-surface': S('paraboloid', 'Fitted Paraboloid', 'A wireframe paraboloid floats above the pole with sample points hovering around the fitted surface.', P.gold, { count: 10, speed: 0.05, tilt: 0.25, variant: 2 }),
  'clustering-viz': S('orbits', 'Orbital Clusters', 'Three clusters of points hang in space around the planet, tied to centroids that a marker visits in turn.', P.rose, { count: 24, speed: 0.05, tilt: 0.3, variant: 2 }),
  'dimred-viz': S('projection', 'Projection Halo', 'A high-dimensional cloud flattens toward its projection ring and unfolds again, with axes glowing at the tips.', P.violet, { count: 40, speed: 0.04, tilt: 0.3, variant: 3 }),
  'geometry-lab': S('polyhedra', 'Nested Polyhedra', 'A wireframe icosahedron and octahedron nest around the world with vertex lights and an orbiting pulse.', P.gold, { count: 12, speed: 0.05, tilt: 0.3, variant: 0 }),
  'plot-gallery': S('gallery', 'Gallery of Plots', 'Three miniature plots orbit together, each with its own frame, line and glowing data points.', P.rose, { count: 9, speed: 0.04, tilt: 0.2, variant: 9 }),

  /* ---------------------------------------------------------------- 6 · Simulation */
  'training-sim': S('training', 'Training Loop', 'The layered network runs beside an equator loss curve whose marker slides down as training proceeds.', P.ember, { count: 5, speed: 0.05, tilt: -0.1, variant: 1 }),
  'gd-sim': S('descent', 'Descent Trail', 'A bright trail spirals down a bowl of contour rings above the world, marking each optimisation step.', P.ember, { count: 12, speed: 0.07, tilt: -0.2, variant: 4 }),
  'classification-sim': S('boundary', 'Class Frontier', 'Two populations share the band; a living contour and a second frontier show the classifier separating them.', P.violet, { count: 34, speed: 0.05, tilt: -0.2, variant: 1 }),
  'regression-sim': S('regression', 'Fitted Lines', 'Observations ring the planet while a fitted line and a second candidate line compete for them.', P.ember, { count: 18, speed: 0.05, tilt: -0.25, variant: 1 }),
  'clustering-sim': S('centroids', 'Cluster Migration', 'Three clusters orbit the band, their spokes pulsing as points are reassigned to the nearest centroid.', P.violet, { count: 27, speed: 0.06, tilt: -0.25, variant: 0 }),
  'probability-sim': S('montecarlo', 'Monte Carlo Bell', 'Samples rain into a band of bins under the true density while a pulse sweeps across the histogram.', P.violet, { count: 26, speed: 0.045, tilt: 0.22, variant: 3 }),
  'overfitting-sim': S('overfit', 'Wiggle Fit', 'A smooth truth curve is chased by a wildly wiggly fit through noisy samples; both wrap the limb.', P.rose, { count: 16, speed: 0.05, tilt: 0.2, variant: 5 }),
  'validation-sim': S('folds', 'Cross-Validation Folds', 'The ring is split into five validation folds; one held-out fold glows while a pulse tours the rest.', P.mint, { count: 10, speed: 0.05, tilt: 0.18, variant: 11 }),
  'hyperparameter-sim': S('dials', 'Tuning Dials', 'Four dials around the limb each search their own range, their pointers swinging independently.', P.violet, { count: 12, speed: 0.05, tilt: 0.2, variant: 0 }),
  'performance-sim': S('roc', 'ROC Curve', 'A smooth ROC arc rises above the pole beside the diagonal chance line, with an operating point sliding along it.', P.ember, { count: 10, speed: 0.05, tilt: 0.15, variant: 3 }),

  /* ---------------------------------------------------------------- 7 · What-if & Comparison */
  'playground': S('sliders', 'Parameter Sliders', 'Three slider tracks wrap the limb, their knobs sliding back and forth as parameters change.', P.violet, { count: 12, speed: 0.04, tilt: 0.2, variant: 0 }),
  'hyperparameter-explorer': S('dials', 'Search Ring', 'Four tuning dials ring the planet while a bright marker tours an outer search orbit.', P.cyan, { count: 12, speed: 0.05, tilt: -0.2, variant: 1 }),
  'model-comparison': S('race', 'Racing Hypotheses', 'Two candidate curves wrap the band and race around the planet at different speeds.', P.violet, { count: 12, speed: 0.05, tilt: 0.2, variant: 10 }),
  'learning-rate': S('stairs', 'Learning-Rate Stairs', 'A descending staircase traces successive optimisation steps while a pulse walks down the steps.', P.ember, { count: 12, speed: 0.05, tilt: 0.2, variant: 4 }),
  'threshold': S('sigmoid', 'Threshold Sweep', 'The sigmoid curve wraps the limb while a bright marker sweeps back and forth across the decision cut.', P.cyan, { count: 12, speed: 0.06, tilt: 0.25, variant: 1 }),
  'scaling-experiments': S('scale', 'Scale Trials', 'Three scale rings surround pulsing bars while a marker tours the outer orbit, comparing normalisations.', P.cyan, { count: 14, speed: 0.05, tilt: -0.2, variant: 1 }),
  'noise-experiments': S('noise', 'Noisy Samples', 'A jittering cloud of noisy observations surrounds a calm underlying signal traced by a pulse.', P.violet, { count: 34, speed: 0.04, tilt: 0.2, variant: 0 }),
  'complexity-experiments': S('complexity', 'Complexity Fan', 'Three hypothesis curves of growing flexibility wrap the band, from a gentle wave to a restless ripple.', P.violet, { count: 12, speed: 0.05, tilt: 0.2, variant: 6 }),
  'initialization': S('converge', 'Converging Starts', 'Scattered starting points drift inward along curved paths and settle onto the orbit ring.', P.cyan, { count: 30, speed: 0.04, tilt: 0.25, variant: 7 }),
  'sensitivity': S('fan', 'Sensitivity Fan', 'A fan of rays spreads from one point on the limb, each tip marking how strongly the output responds.', P.ember, { count: 12, speed: 0.04, tilt: 0.2, variant: 8 }),

  /* ---------------------------------------------------------------- 8 · Applications */
  'healthcare': S('pulse', 'Heartbeat Trace', 'An electrocardiogram trace wraps the limb with two beats per circuit and a bright pulse reading it.', P.mint, { count: 12, speed: 0.06, tilt: 0.15, variant: 0 }),
  'finance': S('candle', 'Market Ring', 'Candlesticks ring the planet, rising and falling with an orbiting market pulse.', P.gold, { count: 14, speed: 0.04, tilt: -0.2, variant: 8 }),
  'education': S('stairs', 'Learning Stairs', 'An ascending staircase climbs around the limb inside a full orbit ring, with a pulse walking upward.', P.mint, { count: 12, speed: 0.04, tilt: 0.2, variant: 5 }),
  'business': S('rings', 'Business Gauges', 'A circular bar chart of varying heights wraps the planet inside a glowing donut gauge.', P.gold, { count: 14, speed: 0.04, tilt: 0.25, variant: 1 }),
  'image-recognition': S('pixels', 'Detector Pixels', 'A pixel field floats above the pole with a detector box locked onto a patch and a pulse touring the box.', P.mint, { count: 25, speed: 0.04, tilt: 0.05, variant: 0 }),
  'face-pipeline': S('facepipeline', 'Detection Pipeline', 'The landmark face is encircled by three stage rings whose markers move from detection to evaluation.', P.mint, { count: 12, speed: 0.05, tilt: -0.05, variant: 2 }),
  'case-studies': S('constellation', 'Case Web', 'Nine real-world cases form a web around the planet; each links to its two closest neighbours with pulses on the links.', P.gold, { count: 9, speed: 0.04, tilt: 0.25, variant: 1 }),
  'semester-project': S('milestones', 'Milestone Chain', 'Six project milestones sit along a bright arc; a pulse advances from the first stage to the finished one.', P.mint, { count: 12, speed: 0.04, tilt: -0.2, variant: 5 }),
  'predictive-maintenance': S('turbine', 'Degrading Turbine', 'A two-stage turbine rotor spins beside the world while a vibration trace runs along the lower limb and a degradation curve climbs toward the dashed failure threshold.', P.forge, { count: 14, speed: 0.06, tilt: 0.2, variant: 0 }),

  /* ---------------------------------------------------------------- 9 · Python & Scientific Computing */
  'python-basics': S('ribbon', 'Twin Ribbons', 'Two intertwined ribbons wind around the planet, a quiet nod to the language\'s twin snakes.', P.python, { count: 12, speed: 0.06, tilt: 0.2, variant: 0 }),
  'numpy': S('lattice', 'Array Lattice', 'A four-by-four-by-four array of data cells encloses the world, with a marker touring the lattice edges.', P.python, { count: 4, speed: 0.04, tilt: -0.25, variant: 0 }),
  'pandas': S('table', 'Data Table', 'A curved table of rows and columns wraps the limb, one highlighted column pulsing as a marker scans it.', P.pandas, { count: 5, speed: 0.04, tilt: 0.2, variant: 5 }),
  'matplotlib': S('linechart', 'Line Chart', 'Axes and a jagged line chart float above the pole, its data points glowing as a pulse traces the series.', P.python, { count: 14, speed: 0.04, tilt: 0.05, variant: 2 }),
  'sklearn': S('pipeline', 'Estimator Pipeline', 'Four estimator blocks sit in sequence around the limb with a pulse flowing from fit to predict.', P.sklearn, { count: 4, speed: 0.05, tilt: 0.2, variant: 3 }),
  'model-implementation': S('assemble', 'Assembling Blocks', 'Four model components fly in from scattered positions and lock into a ring around the planet.', P.python, { count: 4, speed: 0.04, tilt: -0.2, variant: 4 }),
  'code-examples': S('tokens', 'Code Tokens', 'Typed code tokens orbit the limb, the highlighted ones marking the lines that matter.', P.cyan, { count: 12, speed: 0.05, tilt: 0.2, variant: 6 }),
  'python-lab': S('flask', 'Bubbling Flask', 'A glass flask floats beside the world with bubbles rising through its liquid while the whole rig turns slowly.', P.signal, { count: 12, speed: 0.04, tilt: 0.1, variant: 0 }),

  /* ---------------------------------------------------------------- 10 · Assessment */
  'mcq': S('choices', 'Option Bubbles', 'Four option bubbles orbit the planet; the correct one glows bright while a pulse tours the choices.', P.cyan, { count: 4, speed: 0.04, tilt: 0.2, variant: 0 }),
  'numerical': S('abacus', 'Abacus Beads', 'Four rods of beads wrap the limb, each row sliding back and forth like a working abacus.', P.cyan, { count: 12, speed: 0.04, tilt: 0.2, variant: 6 }),
  'algorithm-questions': S('flowchart', 'Flowchart Loop', 'Decision nodes and a looping path circle the planet with two pulses circulating in opposite directions.', P.cyan, { count: 5, speed: 0.05, tilt: 0.2, variant: 2 }),
  'math-challenges': S('polyhedra', 'Proof Polyhedra', 'Nested wireframe polyhedra and a bright equator ring surround the world, with a pulse tracing the outer shell.', P.violet, { count: 12, speed: 0.06, tilt: -0.25, variant: 1 }),
  'quizzes': S('choices', 'Timed Quiz', 'Five option bubbles ring the planet under a timer arc, the correct answer glowing as a pulse circles them.', P.violet, { count: 5, speed: 0.05, tilt: -0.2, variant: 1 }),
  'feedback': S('dialogue', 'Response Ripples', 'Three response rings ripple outward from the planet, each carrying a pulse at its own pace.', P.mint, { count: 12, speed: 0.04, tilt: 0.2, variant: 1 }),
  'viva': S('dialogue', 'Oral Exchange', 'Two speech nodes trade wave-shaped signals across the limb with pulses travelling both ways.', P.gold, { count: 12, speed: 0.04, tilt: -0.2, variant: 0 }),
  'progress': S('progress', 'Progress Arc', 'A bright progress arc sweeps around the limb with milestone ticks and a pulse at its leading edge.', P.cyan, { count: 12, speed: 0.04, tilt: 0.2, variant: 7 }),
}

export const SIGNATURE_DEFAULTS: Pick<PlanetSignature, 'count' | 'speed' | 'tilt' | 'variant'> = { count: 12, speed: 0.05, tilt: 0.2, variant: 0 }
export const FALLBACK_COLORS: Palette = ['#7aa7ff', '#e7b45b', '#f5f3ec']

/** Complete, deterministic recipe for a planet (falls back to a quiet constellation for unknown ids). */
export function signatureFor(id: string): PlanetSignature {
  const r = PLANET_SIGNATURES[id]
  if (!r) return { ...SIGNATURE_DEFAULTS, colors: FALLBACK_COLORS, motif: 'constellation', title: 'Signature Web', meaning: 'A quiet web of linked points marks this world.' }
  return { ...SIGNATURE_DEFAULTS, ...r }
}

/** Every motif id that the renderer knows how to draw. */
export const SIGNATURE_MOTIFS: readonly MotifId[] = [
  'gesture', 'constellation', 'ridges', 'densities', 'histogram', 'montecarlo', 'bayes', 'sigmoid', 'regression', 'margin', 'branches',
  'grove', 'flowchart', 'centroids', 'mosaic', 'orbits', 'outlier', 'ellipse', 'eigen', 'collapse', 'projection', 'manifold',
  'tangent', 'bowl', 'paraboloid', 'valley', 'descent', 'overfit', 'complexity', 'converge', 'fan', 'boundary', 'neural',
  'training', 'scatter2d', 'noise', 'lattice', 'tensor', 'gapfill', 'onehot', 'checklist', 'table', 'pixels', 'bars',
  'rings', 'linechart', 'roc', 'stairs', 'abacus', 'progress', 'candle', 'gallery', 'race', 'folds', 'stream',
  'reshape', 'sieve', 'pipeline', 'assemble', 'milestones', 'tokens', 'landmark', 'detector', 'facepipeline', 'archive', 'gears',
  'scale', 'radar', 'dials', 'sliders', 'dialogue', 'choices', 'pulse', 'flask', 'ribbon', 'polyhedra', 'cube', 'timeline', 'metric', 'shrink', 'funnel',
  'supply', 'turbine',
]

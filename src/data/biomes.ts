import type { AtmosphereFamily } from './planetAtmospheres'

/**
 * Planetary environments.
 *
 * Every world in NOESITARA is one of eleven physical surface models (`PlanetKind`, each a separate
 * branch of the surface shader) and one of thirty-two named biomes. A biome fixes the surface
 * structure (dunes, crevasses, lava channels, cloud belts, …), the weather family that plays over
 * it, and the scientific explanation shown on the planet page. Each planet is assigned its biome
 * explicitly in `PLANET_BIOMES` — nothing is chosen at random at render time.
 */
export type PlanetKind =
  | 'rocky' | 'terran' | 'gas' | 'ice' | 'lava' | 'desert'
  | 'crystal' | 'storm' | 'aurora' | 'forge' | 'data'

export const PLANET_KINDS: readonly PlanetKind[] = [
  'rocky', 'terran', 'gas', 'ice', 'lava', 'desert', 'crystal', 'storm', 'aurora', 'forge', 'data',
]

export type BiomeId =
  | 'ocean' | 'forest' | 'savanna' | 'tundra' | 'volcanic-arc'
  | 'lava-rivers'
  | 'glacier' | 'snowball' | 'cryo'
  | 'dunes' | 'mesa'
  | 'banded' | 'ice-giant' | 'hot-jupiter' | 'ringed'
  | 'cratered' | 'canyon'
  | 'cyclone' | 'supercell' | 'hurricane'
  | 'geode' | 'glass' | 'prism'
  | 'magnetic' | 'ice-aurora' | 'sea-aurora'
  | 'foundry' | 'magma' | 'slag'
  | 'circuit' | 'server' | 'fibre'

export interface Biome {
  id: BiomeId
  kind: PlanetKind
  /** Shader branch index inside the kind (0 = the kind's canonical model). */
  index: number
  /** Short physical name, e.g. "Lava-river basalt world". */
  label: string
  /** What the world is made of and how its surface behaves. */
  summary: string
  /** Atmosphere family whose particles and surface layer play over this world. */
  weather: AtmosphereFamily
  /** Illustrative atmospheric composition for this learning world (not a measurement). */
  atmosphere: string
  /** Illustrative climate / light conditions for this learning world. */
  climate: string
  /** What the weather physically does on this world. */
  phenomenon: string
  /** Why this kind of world is used to represent its topic. */
  link: string
}

const B = (id: BiomeId, kind: PlanetKind, index: number, label: string, summary: string, weather: AtmosphereFamily, atmosphere: string, climate: string, phenomenon: string, link: string): Biome =>
  ({ id, kind, index, label, summary, weather, atmosphere, climate, phenomenon, link })

export const BIOMES: Record<BiomeId, Biome> = {
  // ---------------------------------------------------------------- terran worlds
  ocean: B('ocean', 'terran', 0, 'Ocean world',
    'A deep global ocean broken by volcanic island arcs and shallow turquoise shelves. Water covers most of the surface, so the climate is mild and cloud bands wrap the tropics.',
    'r', 'N₂–O₂ with water vapour and sea salt aerosol', 'Temperate; bright specular sunlight on open water',
    'Warm sea air rises into rain showers over the islands; squall lines drift with the prevailing wind.',
    'Open water is the data lake: one continuous body that stores everything and is explored by navigating it.'),
  forest: B('forest', 'terran', 1, 'Forest world',
    'Continents clad in dense vegetation, cut by river networks that drain toward shallow seas. Dark canopy absorbs most sunlight; the air is humid and rich in oxygen and pollen.',
    'l', 'N₂–O₂, humid, high pollen and volatile organics', 'Warm and humid; dappled light under cloud',
    'Pollen drifts on thermal updrafts by day and fireflies glow in the canopy at night.',
    'A forest is a neighbourhood: each tree stands near others, and what surrounds a point defines it.'),
  savanna: B('savanna', 'terran', 2, 'Savanna world',
    'Broad grasslands and scattered woodland with seasonal rivers. Dry golden grasses alternate with green river corridors; dust and pollen travel far on steady trade winds.',
    'l', 'N₂–O₂ with dust and grass pollen', 'Hot days, cool nights; long dry season',
    'Grass pollen and seed down ride the trade winds; dry-season gusts lift pale dust from the plains.',
    'A working landscape: inputs arrive, are processed and are carried away — supply moving across open country.'),
  tundra: B('tundra', 'terran', 3, 'Tundra world',
    'Cold steppe and moss over permafrost, with dark seas fringed by sea ice. Low vegetation and a thin atmosphere leave the ground exposed to frost and wind.',
    's', 'Thin N₂–O₂, low water vapour, wind-blown ice crystals', 'Cold; low sun; long polar night',
    'Fine dry snow and ice crystals stream across the ground on strong surface winds.',
    'A sparse, careful environment: every observation is scarce, so each one has to work harder.'),
  'volcanic-arc': B('volcanic-arc', 'terran', 4, 'Volcanic-arc world',
    'A young chain of volcanic islands rising from a warm sea. Basalt flows glow in fissures while ash drifts across the coast and fertilises the slopes.',
    'p', 'N₂–CO₂ with water vapour, SO₂ and ash', 'Warm sea, hot vents, hazy light',
    'Ash and glowing cinders fall near the vents; steam condenses into cloud downwind of the islands.',
    'A restless testbed: change one input and the whole system responds, sometimes dramatically.'),

  // ---------------------------------------------------------------- lava world
  'lava-rivers': B('lava-rivers', 'lava', 0, 'Lava-river basalt world',
    'Cold black basalt plates rafted over a glowing magma ocean. Molten rock wells up along rift channels and runs for hundreds of kilometres as incandescent rivers before crusting over.',
    'p', 'CO₂–SO₂ with volcanic ash; no free oxygen', 'Extremely hot; dark crust at 500 K, rivers above 1,200 K',
    'Glowing cinders and ash fall from eruption plumes; heat shimmer distorts the horizon above the flows.',
    'Most points behave, but a few sit far from the pattern — and those outliers matter most.'),

  // ---------------------------------------------------------------- ice worlds
  glacier: B('glacier', 'ice', 0, 'Glacier world',
    'Thick flowing ice sheets scored by blue crevasses and wind-carved snow ridges. Clean ice scatters blue light, so shaded fractures look deeper blue than the bright surface.',
    's', 'Thin N₂ with frost and blowing snow', 'Far below freezing; pale low sun',
    'Blowing snow snakes across the ice; diamond dust sparkles in the low sunlight.',
    'Change accumulates like ice: small, steady steps build the structure that calculus describes.'),
  snowball: B('snowball', 'ice', 1, 'Snowball world',
    'A frozen ocean sealed by a cracked white shell. Long fractures cross the globe where tidal stress has broken the ice; frost covers everything.',
    's', 'Thin CO₂–N₂, frozen surface, drifting ice crystals', 'Global freeze; weak sunlight',
    'Fine diamond dust hangs in the still air and glints where it catches the sun.',
    'A frozen model: nothing moves until the temperature is right, then structure appears all at once.'),
  cryo: B('cryo', 'ice', 2, 'Cryovolcanic world',
    'Dark silicate rock patched with bright ice and active vents that vent water vapour and ammonia into space. Frost fringes every vent and spreads in fans downwind.',
    'm', 'Thin N₂–CH₄ with water-ice haze', 'Very cold; vent plumes bright against dark rock',
    'Freezing fog pools in low ground and drifts slowly past the vents.',
    'What is absent shapes the whole picture — the gaps define the terrain as much as the ice does.'),

  // ---------------------------------------------------------------- desert worlds
  dunes: B('dunes', 'desert', 0, 'Dune-sea world',
    'Endless fields of wind-shaped sand. Dunes form where saltating grains pile up: gentle windward slopes, sharp crests and steep slip faces aligned across the prevailing wind.',
    'd', 'Thin CO₂–N₂ with suspended silicate dust', 'Hot days, cold nights; dry',
    'Sand sheets stream along the surface and dust haze reddens the low sun.',
    'A clean trend line: fit the underlying pattern and the residuals show what the sand hides.'),
  mesa: B('mesa', 'desert', 1, 'Mesa & canyon world',
    'Layered sedimentary plateaus cut by deep canyons. Each band of colour is a different mineral layer laid down over millions of years and exposed by wind and ancient water.',
    'd', 'CO₂ with fine ochre dust', 'Dry; strong day–night contrast',
    'Dust devils spin across the flats and thin haze softens the distant canyon walls.',
    'Strata and tables: layers stacked in order, read column by column, exactly like a data frame.'),

  // ---------------------------------------------------------------- gas giants
  banded: B('banded', 'gas', 0, 'Banded gas giant',
    'A hydrogen–helium giant with alternating east–west jet streams. Different cloud decks produce cream, ochre and rust belts, and a long-lived anticyclone can persist for centuries.',
    'w', 'H₂–He with ammonia, ammonium hydrosulfide and water cloud decks', 'No solid surface; cold top of cloud',
    'Jet streams draw cloud into long streaks; high-altitude haze veils the poles.',
    'A smooth S-curve: probability rises steadily, and the banded belts mark where the decision flips.'),
  'ice-giant': B('ice-giant', 'gas', 1, 'Ice giant',
    'A cold giant of water, ammonia and methane ices beneath a hydrogen–helium envelope. Methane absorbs red light, leaving a deep blue world with faint, narrow bands and a small dark storm.',
    'w', 'H₂–He–CH₄; methane gives the blue colour', 'Very cold upper cloud deck; fast winds',
    'High cirrus streaks and a thin methane haze drift with powerful zonal winds.',
    'Searching a vast space: most of it is calm, and a few narrow regions hold the answer.'),
  'hot-jupiter': B('hot-jupiter', 'gas', 2, 'Hot Jupiter',
    'A gas giant orbiting close to its star. Dayside heat drives extreme winds that tear clouds into turbulent filaments; the whole world glows faintly in the infrared.',
    'w', 'H₂–He with vaporised silicates and iron clouds', 'Scorching dayside; fierce day–night winds',
    'Cloud filaments shear past each other at kilometres per second; thermal glow warms the haze.',
    'Highly sensitive: a small change in one parameter produces a large, visible response.'),
  ringed: B('ringed', 'gas', 3, 'Ringed gas giant',
    'A pale gas giant surrounded by a thin disc of ice and dust. The rings are thousands of narrow particle bands with clear gaps, kept sharp by small shepherd moons.',
    'o', 'H₂–He with ammonia ice clouds; ring of water ice', 'Cold; soft golden light',
    'Fine ice grains drift out of the ring plane and fall slowly through the upper haze.',
    'Many models compared side by side: each ring is a different trade-off, and gaps show where one fails.'),

  // ---------------------------------------------------------------- rocky worlds
  cratered: B('cratered', 'rocky', 0, 'Cratered rock world',
    'An airless, heavily cratered surface shaped by impacts over billions of years. Regolith dust softens the oldest craters while young craters keep sharp rims and bright ejecta rays.',
    'd', 'Trace exosphere; no substantial atmosphere', 'Extreme day–night contrast; no weather',
    'Fine regolith dust lifts briefly at the terminator and settles back in the vacuum.',
    'Distance is geometry: every crater rim is a metric, and every pair of points has a length.'),
  canyon: B('canyon', 'rocky', 1, 'Canyon rock world',
    'A rust-red desert world of buttes, plateaus and a vast rift canyon system. Iron oxide dust coats the surface and wind sculpts yardangs along the prevailing direction.',
    'd', 'Thin CO₂ with iron-oxide dust', 'Cold and dry; thin but dusty air',
    'Dust devils wander the canyon floors and thin haze fills the rift at dawn.',
    'Unfolding a surface: a folded sheet seen from the right angle becomes a simple, flat map.'),

  // ---------------------------------------------------------------- storm worlds
  cyclone: B('cyclone', 'storm', 0, 'Cyclone world',
    'A deep blue ocean world under permanent storm systems. Warm seas feed towering clouds, and the largest cyclones carry clear eyes and spiral rainbands hundreds of kilometres wide.',
    'r', 'N₂–O₂ with saturated water vapour', 'Mild surface, violent weather aloft',
    'Squall bands spiral inward, lightning flickers in the eyewall and rain sweeps the sea.',
    'Uncertainty is weather: evidence arrives in squalls, and a prior is what you expect before looking.'),
  supercell: B('supercell', 'storm', 1, 'Supercell world',
    'A turbulent ocean of cloud driven by strong vertical shear. Rotating supercells line the tropics and continuous lightning lights the anvils from inside.',
    'r', 'N₂–H₂O with strong convection', 'Warm ocean, cold cloud tops',
    'Frequent intra-cloud lightning and heavy rain curtains sweep across the surface.',
    'Randomness and structure together: chance events, measured over many trials, settle into a shape.'),
  hurricane: B('hurricane', 'storm', 2, 'Hurricane world',
    'A single vast hurricane dominates the hemisphere: a clear eye, a dense eyewall and spiral bands that reach the mid-latitudes over a dark, warm sea.',
    'r', 'N₂–O₂ with heavy water vapour', 'Hot sea; violent winds near the eyewall',
    'Spiral rainbands rotate slowly around the eye while lightning flickers in the wall cloud.',
    'One dominant pattern pulls everything into its orbit; the question is what belongs to the cluster.'),

  // ---------------------------------------------------------------- crystal worlds
  geode: B('geode', 'crystal', 0, 'Geode world',
    'A fractured crust lined with faceted crystals. Mineral veins glow faintly along the fractures and glints flash where crystal faces catch the sun.',
    's', 'Thin silicate vapour; sparkling crystal dust', 'Cold, clear; hard specular light',
    'Fine crystal dust hangs in the air and flashes as individual facets catch the light.',
    'Rigid structure, bases and coordinates: a crystal lattice is linear algebra made visible.'),
  glass: B('glass', 'crystal', 1, 'Glass world',
    'A smooth obsidian-like surface broken by long conchoidal fractures. Almost all light reflects from the surface, so the world reads as a dark mirror with sharp bright lines.',
    'b', 'Trace volcanic gases; glassy silicate surface', 'Cool; strong specular reflection',
    'Rays of refracted light sweep slowly across the surface as the world turns.',
    'A boundary you can see: sharp, thin and decisive, like a threshold drawn through a space.'),
  prism: B('prism', 'crystal', 2, 'Prism world',
    'Transparent crystal plains that split light into colour. Veins of different minerals shift hue with viewing angle, giving the surface an iridescent sheen.',
    'b', 'Thin atmosphere; prismatic crystal dust', 'Clear; spectral highlights',
    'Spectral glints travel across the facets as the sun moves.',
    'Decomposition into independent directions: each crystal axis is an eigenvector, each colour a component.'),

  // ---------------------------------------------------------------- aurora worlds
  magnetic: B('magnetic', 'aurora', 0, 'Magnetic aurora world',
    'A dark rocky world with a strong magnetic field. Charged particles funnelled toward the poles excite oxygen and nitrogen high in the atmosphere, painting green and violet curtains above both polar regions.',
    'a', 'Thin N₂–O₂; auroral emission from excited O and N₂', 'Cold; dark surface under bright polar light',
    'Aurora curtains brighten and ripple along the polar ovals as particle flux varies.',
    'Signals flowing through layers: each node passes activation to the next, and the whole network lights up.'),
  'ice-aurora': B('ice-aurora', 'aurora', 1, 'Aurora ice world',
    'An ice-covered world inside a strong magnetosphere. Auroral light reflects off the bright ice, so the polar caps glow twice: once from above and once from the ground.',
    'a', 'Thin N₂–CH₄ over water ice; auroral glow', 'Very cold; high albedo amplifies aurora light',
    'Curtains of green and violet light drift over the ice and mirror faintly on the surface.',
    'Where a model fits too well to its own data, the glow of memorisation shows at the edges.'),
  'sea-aurora': B('sea-aurora', 'aurora', 2, 'Aurora ocean world',
    'A dark ocean world under polar auroras. The sea is almost black, so the aurora and its reflection provide most of the visible light.',
    'a', 'N₂–O₂ over deep ocean; auroral emission', 'Cold sea; long nights',
    'Aurora curtains shimmer over the poles while their light ripples on the water below.',
    'Motion made visible: each frame of the animation is a point traced along a curve of light.'),

  // ---------------------------------------------------------------- forge worlds
  foundry: B('foundry', 'forge', 0, 'Foundry world',
    'A dark industrial crust split by thin molten seams. Heat from below glows through the cracks and escapes as sparse embers — a world that looks like a furnace seen through its casing.',
    'p', 'CO₂–SO₂ with soot and metal-vapour haze', 'Hot crust; glowing fissures',
    'Sparks and embers rise from the fissures and cool into dark ash as they drift.',
    'Optimisation is a foundry: you heat the parameters, follow the gradient downhill and let the loss cool.'),
  magma: B('magma', 'forge', 1, 'Magma-sea world',
    'Wide lakes of molten rock between dark rafts of cooled crust. Bright seams of fresh lava push between the plates and glow white-hot at the centre.',
    'p', 'CO₂–SO₂–H₂O volcanic gases', 'Extremely hot; bright thermal emission',
    'Incandescent spatter and embers arc above the lakes; heat shimmer blurs the horizon.',
    'A sharp loss surface: a little heat, a steep slope, and the minimum is found quickly.'),
  slag: B('slag', 'forge', 2, 'Slag-field world',
    'A cooled slag plain of dark glassy rock scattered with slowly glowing embers. Most of the surface has solidified, but heat still leaks out in patches.',
    'p', 'CO₂ with ash and metallic dust', 'Warm; dull red glow in the cracks',
    'Embers and fine ash drift low over the plain, brightening where the wind finds a hot patch.',
    'A process pipeline: raw material goes in, heat and pressure are applied, and a cleaner output comes out.'),

  // ---------------------------------------------------------------- data worlds
  circuit: B('circuit', 'data', 0, 'Circuit world',
    'A silicon world etched with luminous circuit traces. Gates open and close as pulses travel along the tracks, so the surface looks like computation made geography.',
    'p', 'Sealed N₂; dust of silicon and metal oxides', 'Cool; light emitted by active traces',
    'Tiny motes of data-dust rise from active traces and drift away as the pulses pass.',
    'Every operation is a step along a trace: load, transform, compute, return.'),
  server: B('server', 'data', 1, 'Server world',
    'A dark rack-like world of rectangular cells. Some cells are lit — active storage and computation — while most stay dark, waiting for work.',
    'b', 'Sealed N₂; dry, particle-free air', 'Cool and stable; light from active cells',
    'Thin scanning beams sweep across the surface, reading rows of cells as they pass.',
    'Storage and retrieval: rows, columns and indexes arranged so the right record can be found fast.'),
  fibre: B('fibre', 'data', 2, 'Optical-fibre world',
    'A dark world threaded with long glass filaments. Light pulses race along the fibres in one direction, carrying data across whole hemispheres.',
    'w', 'Sealed N₂; glass-fibre surface', 'Cool; light carried inside the fibres',
    'Pulses of light streak along the fibres from pole to pole while the surface stays dark.',
    'A stream of records in motion: each pulse is one observation arriving at the speed of light.'),
}

/** Explicit environment for every registered planet. */
export const PLANET_BIOMES: Record<string, BiomeId> = {
  // Algorithms
  'knn': 'forest', 'naive-bayes': 'cyclone', 'linear-regression': 'dunes', 'logistic-regression': 'banded',
  'svm': 'prism', 'decision-trees': 'forest', 'random-forests': 'forest', 'k-means': 'supercell',
  'pca': 'magnetic', 'manifold-learning': 'canyon', 'face-detection': 'circuit',
  // Digital artifacts
  'student-performance': 'tundra', 'customer-segmentation': 'server', 'house-price': 'mesa', 'text-classifier': 'fibre',
  'eval-workbench': 'circuit', 'churn': 'hurricane', 'dimred-studio': 'magnetic', 'face-demo': 'server',
  'dactylovox': 'savanna', 'fmcg-demand': 'savanna',
  // Mathematical foundations
  'linear-algebra': 'geode', 'probability': 'supercell', 'statistics': 'dunes', 'calculus': 'glacier',
  'optimization': 'foundry', 'vectors-matrices': 'prism', 'eigen': 'prism', 'distance': 'cratered',
  'loss-functions': 'magma', 'gradient-descent': 'foundry', 'bayes': 'cyclone', 'regularization': 'snowball',
  // Data science
  'acquisition': 'fibre', 'scraping': 'supercell', 'representation': 'geode', 'exploration': 'mesa',
  'wrangling': 'circuit', 'missing-values': 'cryo', 'outliers': 'lava-rivers', 'feature-engineering': 'magnetic',
  'scaling': 'glass', 'encoding': 'server', 'dataset-repository': 'ocean', 'preprocessing': 'slag',
  // Visualization & animation
  'viz-2d': 'circuit', 'viz-3d': 'prism', 'animation-lab': 'sea-aurora', 'neural-net': 'magnetic',
  'decision-boundary': 'glass', 'regression-surface': 'dunes', 'clustering-viz': 'hurricane', 'dimred-viz': 'ice-aurora',
  'geometry-lab': 'geode', 'plot-gallery': 'fibre',
  // Simulation
  'training-sim': 'foundry', 'gd-sim': 'foundry', 'classification-sim': 'glass', 'regression-sim': 'mesa',
  'clustering-sim': 'magnetic', 'probability-sim': 'supercell', 'overfitting-sim': 'ice-aurora', 'validation-sim': 'prism',
  'hyperparameter-sim': 'hot-jupiter', 'performance-sim': 'server',
  // What-if & comparison
  'playground': 'volcanic-arc', 'hyperparameter-explorer': 'ice-giant', 'model-comparison': 'geode', 'learning-rate': 'magma',
  'threshold': 'glass', 'scaling-experiments': 'prism', 'noise-experiments': 'supercell', 'complexity-experiments': 'ringed',
  'initialization': 'sea-aurora', 'sensitivity': 'slag',
  // Applications
  'healthcare': 'forest', 'finance': 'server', 'education': 'savanna', 'business': 'circuit',
  'image-recognition': 'fibre', 'face-pipeline': 'circuit', 'case-studies': 'canyon', 'semester-project': 'foundry',
  'predictive-maintenance': 'slag',
  // Python & scientific computing
  'python-basics': 'circuit', 'numpy': 'geode', 'pandas': 'mesa', 'matplotlib': 'magnetic',
  'sklearn': 'foundry', 'model-implementation': 'glass', 'code-examples': 'fibre', 'python-lab': 'server',
  // Assessment
  'mcq': 'geode', 'numerical': 'prism', 'algorithm-questions': 'server', 'math-challenges': 'glass',
  'quizzes': 'cyclone', 'feedback': 'ice-aurora', 'viva': 'glacier', 'progress': 'sea-aurora',
}

/** Default biome per kind, used if a new planet is added before its biome is chosen. */
const DEFAULT_BIOME: Record<PlanetKind, BiomeId> = {
  terran: 'ocean', lava: 'lava-rivers', ice: 'glacier', desert: 'dunes', gas: 'banded',
  rocky: 'cratered', storm: 'cyclone', crystal: 'geode', aurora: 'magnetic', forge: 'foundry', data: 'circuit',
}

export function biomeFor(id: string, kind: PlanetKind): Biome {
  const biome = PLANET_BIOMES[id]
  if (biome && BIOMES[biome] && BIOMES[biome].kind === kind) return BIOMES[biome]
  return BIOMES[DEFAULT_BIOME[kind]]
}

/** Number of planets in each biome (useful for coverage checks and the audit ledger). */
export function biomeCoverage(): Record<BiomeId, number> {
  const out = Object.fromEntries(Object.keys(BIOMES).map(id => [id, 0])) as Record<BiomeId, number>
  for (const id of Object.values(PLANET_BIOMES)) out[id] = (out[id] ?? 0) + 1
  return out
}

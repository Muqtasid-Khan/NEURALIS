import { ATMOSPHERES, type AtmosphereFamily } from '../data/planetAtmospheres'
import { GALAXIES } from '../data/universe'
import { biomeFor, PLANET_KINDS, type BiomeId, type PlanetKind } from '../data/biomes'

/**
 * The eleven physical surface models used by the galaxy view. Each is a genuinely
 * different fragment-shader model (not a recoloured sphere): rock, ocean world, gas
 * giant, ice, lava, desert, crystal, storm, aurora, forge and data world. Within each
 * model, a named biome (see `src/data/biomes.ts`) selects the surface structure.
 */
export type { PlanetKind } from '../data/biomes'
export { PLANET_KINDS } from '../data/biomes'

/** Shader index for each atmosphere family (must match the branches in planets.tsx). */
export const WEATHER_INDEX: Record<AtmosphereFamily, number> = {
  s: 0, // snow / frost
  r: 1, // rain / storm cells and lightning
  a: 2, // aurora curtains
  m: 3, // mist
  d: 4, // dust bands
  l: 5, // flora / bioluminescence
  o: 6, // orbital bands
  w: 7, // wave / wind bands
  b: 8, // scanning beams
  p: 9, // sparks / embers
}

export interface PlanetEnvironment {
  kind: PlanetKind
  /** Named biome of this world (structure, weather, scientific explanation). */
  biome: BiomeId
  /** Shader branch index of the biome inside its kind. */
  biomeIndex: number
  biomeLabel: string
  /** The planet's own atmosphere family from the curriculum-wide atmosphere registry. */
  weather: AtmosphereFamily
  weatherLabel: string
  weatherIndex: number
}

/**
 * Topic-to-environment affinities. These make the mathematical identity legible at a
 * glance: optimisation worlds are forge worlds, probability worlds are storm worlds,
 * linear-algebra / eigen worlds are crystalline, neural and dimensionality worlds are
 * aurora worlds, data / Python worlds are data worlds, and so on.
 */
const SEMANTIC: Record<string, PlanetKind> = {
  // Algorithms
  'knn': 'terran', 'naive-bayes': 'storm', 'linear-regression': 'desert', 'logistic-regression': 'gas',
  'svm': 'crystal', 'decision-trees': 'terran', 'random-forests': 'terran', 'k-means': 'storm',
  'pca': 'aurora', 'manifold-learning': 'rocky', 'face-detection': 'data',
  // Artifacts
  'student-performance': 'terran', 'customer-segmentation': 'data', 'house-price': 'desert',
  'text-classifier': 'data', 'eval-workbench': 'data', 'churn': 'storm', 'dimred-studio': 'aurora', 'face-demo': 'data',
  'dactylovox': 'terran', 'fmcg-demand': 'terran',
  // Mathematical foundations
  'linear-algebra': 'crystal', 'probability': 'storm', 'statistics': 'desert', 'calculus': 'ice',
  'optimization': 'forge', 'vectors-matrices': 'crystal', 'eigen': 'crystal', 'distance': 'rocky',
  'loss-functions': 'forge', 'gradient-descent': 'forge', 'bayes': 'storm', 'regularization': 'ice',
  // Data science
  'acquisition': 'data', 'scraping': 'storm', 'representation': 'crystal', 'exploration': 'desert',
  'wrangling': 'data', 'missing-values': 'ice', 'outliers': 'lava', 'feature-engineering': 'aurora',
  'scaling': 'crystal', 'encoding': 'data', 'dataset-repository': 'terran', 'preprocessing': 'forge',
  // Visualization & animation
  'viz-2d': 'data', 'viz-3d': 'crystal', 'animation-lab': 'aurora', 'neural-net': 'aurora',
  'decision-boundary': 'crystal', 'regression-surface': 'desert', 'clustering-viz': 'storm',
  'dimred-viz': 'aurora', 'geometry-lab': 'crystal', 'plot-gallery': 'data',
  // Simulation
  'training-sim': 'forge', 'gd-sim': 'forge', 'classification-sim': 'crystal', 'regression-sim': 'desert',
  'clustering-sim': 'aurora', 'probability-sim': 'storm', 'overfitting-sim': 'aurora',
  'validation-sim': 'crystal', 'hyperparameter-sim': 'gas', 'performance-sim': 'data',
  // What-if & comparison
  'playground': 'terran', 'hyperparameter-explorer': 'gas', 'model-comparison': 'crystal',
  'learning-rate': 'forge', 'threshold': 'crystal', 'scaling-experiments': 'crystal',
  'noise-experiments': 'storm', 'complexity-experiments': 'gas', 'initialization': 'aurora', 'sensitivity': 'forge',
  // Applications
  'healthcare': 'terran', 'finance': 'data', 'education': 'terran', 'business': 'data',
  'image-recognition': 'data', 'face-pipeline': 'data', 'case-studies': 'rocky', 'semester-project': 'forge', 'predictive-maintenance': 'forge',
  // Python & scientific computing
  'python-basics': 'data', 'numpy': 'crystal', 'pandas': 'desert', 'matplotlib': 'aurora',
  'sklearn': 'forge', 'model-implementation': 'crystal', 'code-examples': 'data', 'python-lab': 'data',
  // Assessment
  'mcq': 'crystal', 'numerical': 'crystal', 'algorithm-questions': 'data', 'math-challenges': 'crystal',
  'quizzes': 'storm', 'feedback': 'aurora', 'viva': 'ice', 'progress': 'aurora',
}

/** Fallback palette per galaxy so unlisted planets still match their neighbourhood. */
const GALAXY_BIAS: Record<string, PlanetKind[]> = {
  algorithms: ['terran', 'gas', 'rocky', 'ice', 'storm', 'aurora'],
  artifacts: ['terran', 'desert', 'data', 'gas', 'forge'],
  mathematics: ['crystal', 'ice', 'aurora', 'desert', 'forge', 'storm'],
  'data-science': ['data', 'terran', 'ice', 'desert', 'gas', 'storm'],
  visualization: ['aurora', 'storm', 'gas', 'terran', 'crystal', 'data'],
  simulation: ['forge', 'storm', 'desert', 'ice', 'aurora', 'gas'],
  'what-if': ['gas', 'crystal', 'aurora', 'storm', 'terran'],
  applications: ['terran', 'desert', 'data', 'ice', 'rocky'],
  python: ['data', 'forge', 'ice', 'aurora', 'gas'],
  assessment: ['crystal', 'desert', 'storm', 'ice', 'gas'],
}

const hashId = (id: string) => { let h = 2166136261; for (let i = 0; i < id.length; i++) { h ^= id.charCodeAt(i); h = Math.imul(h, 16777619) } return h >>> 0 }

/**
 * Deterministic environment for every planet. The surface kind comes from the topic
 * (with a galaxy-biased fallback) and the weather overlay always comes from the
 * planet's own atmosphere profile, so the 3D world and the planet-page weather agree.
 */
export function environmentFor(id: string, galaxyIndex: number, index: number): PlanetEnvironment {
  const h = hashId(id)
  const mix = (h ^ Math.imul(galaxyIndex + 1, 0x9e3779b1) ^ Math.imul(index + 17, 0x85ebca6b)) >>> 0
  const galaxyId = GALAXIES[galaxyIndex]?.id ?? ''
  const bias = GALAXY_BIAS[galaxyId] ?? PLANET_KINDS
  const kind = SEMANTIC[id] ?? bias[(mix >>> 5) % bias.length]
  const biome = biomeFor(id, kind)
  const profile = ATMOSPHERES[id]
  const weather: AtmosphereFamily = profile?.family ?? biome.weather
  return {
    kind,
    biome: biome.id,
    biomeIndex: biome.index,
    biomeLabel: biome.label,
    weather,
    weatherLabel: profile?.label ?? biome.label,
    weatherIndex: WEATHER_INDEX[weather],
  }
}

/** Number of planets in each surface kind, useful for coverage checks. */
export function environmentCoverage(): Record<PlanetKind, number> {
  const out = Object.fromEntries(PLANET_KINDS.map(k => [k, 0])) as Record<PlanetKind, number>
  GALAXIES.forEach((g, gi) => g.planets.forEach((p, i) => { out[environmentFor(p.id, gi, i).kind]++ }))
  return out
}

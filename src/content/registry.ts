// English-only learning registry. A planet is registered only when an English guide exists.
import type { PlanetContent, ContentStatus } from './types'
type Loader = () => Promise<{ default: PlanetContent }>
type Versions = { en: Loader }

export const GUIDES: Record<string, Versions> = {
  'knn': { en: () => import('./algorithms/knn.en') },
  'naive-bayes': { en: () => import('./algorithms/naive-bayes.en') },
  'linear-regression': { en: () => import('./algorithms/linear-regression.en') },
  'logistic-regression': { en: () => import('./algorithms/logistic-regression.en') },
  'svm': { en: () => import('./algorithms/svm.en') },
  'decision-trees': { en: () => import('./algorithms/decision-trees.en') },
  'random-forests': { en: () => import('./algorithms/random-forests.en') },
  'k-means': { en: () => import('./algorithms/k-means.en') },
  'pca': { en: () => import('./algorithms/pca.en') },
  'manifold-learning': { en: () => import('./algorithms/manifold-learning.en') },
  'linear-algebra': { en: () => import('./algorithms/linear-algebra.en') },
  'probability': { en: () => import('./algorithms/probability.en') },
  'statistics': { en: () => import('./algorithms/statistics.en') },
  'calculus': { en: () => import('./algorithms/calculus.en') },
  'optimization': { en: () => import('./algorithms/optimization.en') },
  'vectors-matrices': { en: () => import('./algorithms/vectors-matrices.en') },
  'eigen': { en: () => import('./algorithms/eigen.en') },
  'distance': { en: () => import('./algorithms/distance.en') },
  'loss-functions': { en: () => import('./algorithms/loss-functions.en') },
  'gradient-descent': { en: () => import('./algorithms/gradient-descent.en') },
  'bayes': { en: () => import('./algorithms/bayes.en') },
  'regularization': { en: () => import('./algorithms/regularization.en') },
  'acquisition': { en: () => import('./algorithms/acquisition.en') },
  'scraping': { en: () => import('./algorithms/scraping.en') },
  'representation': { en: () => import('./algorithms/representation.en') },
  'exploration': { en: () => import('./algorithms/exploration.en') },
  'wrangling': { en: () => import('./algorithms/wrangling.en') },
  'missing-values': { en: () => import('./algorithms/missing-values.en') },
  'outliers': { en: () => import('./algorithms/outliers.en') },
  'feature-engineering': { en: () => import('./algorithms/feature-engineering.en') },
}

export const languagesFor = (_versions: Versions): ['en'] => ['en']
export const CONTENT: Record<string, Loader> = Object.fromEntries(
  Object.entries(GUIDES).map(([id, versions]) => [id, versions.en])
)
export const CONTENT_STATUS: Record<string, ContentStatus> = {
  'knn': 'partial',
  'naive-bayes': 'partial',
  'linear-regression': 'partial',
  'logistic-regression': 'partial',
  'svm': 'partial',
  'decision-trees': 'partial',
  'random-forests': 'partial',
  'k-means': 'partial',
  'pca': 'partial',
  'manifold-learning': 'partial',
  'linear-algebra': 'partial',
  'probability': 'partial',
  'statistics': 'partial',
  'calculus': 'partial',
  'optimization': 'partial',
  'vectors-matrices': 'partial',
  'eigen': 'partial',
  'distance': 'partial',
  'loss-functions': 'partial',
  'gradient-descent': 'partial',
  'bayes': 'partial',
  'regularization': 'partial',
  'acquisition': 'partial',
  'scraping': 'partial',
  'representation': 'partial',
  'exploration': 'partial',
  'wrangling': 'partial',
  'missing-values': 'partial',
  'outliers': 'partial',
  'feature-engineering': 'partial',
}

// English-only learning registry. A planet is registered only when an English guide exists.
import type { PlanetContent, ContentStatus } from './types'
type Loader = () => Promise<{ default: PlanetContent }>
type Versions = { en: Loader }

export const GUIDES: Record<string, Versions> = {
  'knn': { en: () => import('./algorithms/knn.en') },
  'naive-bayes': { en: () => import('./algorithms/naive-bayes.en') },
  'linear-regression': { en: () => import('./algorithms/linear-regression.en') },
  'logistic-regression': { en: () => import('./algorithms/logistic-regression.en') },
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
}

// Maps planet id -> lazily loaded guides by language. `CONTENT_STATUS` may say 'complete' only if audit.ts agrees (see registry.test.ts).
import type { PlanetContent, ContentStatus, ContentLanguage } from './types'
type Loader = () => Promise<{ default: PlanetContent }>
type Versions = Partial<Record<ContentLanguage, Loader>>
// One entry per planet. Add an English guide as `en:` beside `ur:`; never replace the Urdu one.
export const GUIDES: Record<string, Versions> = {
  'knn': { en: () => import('./algorithms/knn.en'), ur: () => import('./algorithms/knn') },
  'naive-bayes': { en: () => import('./algorithms/naive-bayes.en'), ur: () => import('./algorithms/naive-bayes') },
}
// English first, so it is the default wherever it exists.
export const languagesFor = (v: Versions): ContentLanguage[] => (['en', 'ur'] as const).filter(l => v[l])
export const CONTENT: Record<string, Loader> = Object.fromEntries(Object.entries(GUIDES).map(([id, v]) => [id, v[languagesFor(v)[0]]!]))
export const CONTENT_STATUS: Record<string, ContentStatus> = {
  'knn': 'partial',
  'naive-bayes': 'partial',
}

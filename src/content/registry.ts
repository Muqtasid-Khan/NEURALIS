// Maps planet id -> lazily loaded Urdu content. `CONTENT_STATUS` may say 'complete' only if audit.ts agrees (see registry.test.ts).
import type { PlanetContent, ContentStatus } from './types'
type Loader = () => Promise<{ default: PlanetContent }>
export const CONTENT: Record<string, Loader> = {
  'knn': () => import('./algorithms/knn'),
}
export const CONTENT_STATUS: Record<string, ContentStatus> = {
  'knn': 'complete',
}

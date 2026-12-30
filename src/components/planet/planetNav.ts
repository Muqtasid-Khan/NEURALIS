// Shared planet-interior navigation: one contents panel for sections and guide chapters.
export const PLANET_SECTIONS = [
  { id: 'overview', label: 'Overview' },
  { id: 'visual', label: 'Visual laboratory' },
  { id: 'environment', label: 'World & atmosphere' },
  { id: 'foundations', label: 'Mathematical foundations' },
  { id: 'investigation', label: 'Worked investigation' },
  { id: 'pathway', label: 'Learning pathway' },
  { id: 'practice', label: 'Practical laboratory' },
  { id: 'resources', label: 'Research & resources' },
  { id: 'assessment', label: 'Assessment' },
] as const

const CHAPTER_EVENT = 'noesitara:chapter'
const CHAPTER_STATE_EVENT = 'noesitara:chapter-state'
const pending = new Map<string, number>()

/** Smooth motion is reserved for nearby jumps; long jumps arrive at once instead of animating across the whole page. */
export function scrollBehaviorFor(target: Element | null, reduced: boolean): ScrollBehavior {
  if (reduced || !target) return 'auto'
  return Math.abs(target.getBoundingClientRect().top) > window.innerHeight * 2.5 ? 'auto' : 'smooth'
}

/** Ask the mounted reader to open a chapter; remembered if the reader is still loading. */
export function requestChapter(planetId: string, index: number) {
  pending.set(planetId, index)
  window.dispatchEvent(new CustomEvent(CHAPTER_EVENT, { detail: { planetId, index } }))
}

export function takePendingChapter(planetId: string): number | null {
  if (!pending.has(planetId)) return null
  const index = pending.get(planetId)!
  pending.delete(planetId)
  return index
}

export function onChapterRequest(planetId: string, fn: (index: number) => void): () => void {
  const handler = (event: Event) => {
    const detail = (event as CustomEvent<{ planetId?: string; index?: number }>).detail
    if (detail?.planetId !== planetId || typeof detail.index !== 'number') return
    pending.delete(planetId)
    fn(detail.index)
  }
  window.addEventListener(CHAPTER_EVENT, handler)
  return () => window.removeEventListener(CHAPTER_EVENT, handler)
}

/** Reader announces its current chapter so the contents panel can highlight it. */
export function announceChapter(planetId: string, index: number) {
  window.dispatchEvent(new CustomEvent(CHAPTER_STATE_EVENT, { detail: { planetId, index } }))
}

export function onChapterState(planetId: string, fn: (index: number) => void): () => void {
  const handler = (event: Event) => {
    const detail = (event as CustomEvent<{ planetId?: string; index?: number }>).detail
    if (detail?.planetId !== planetId || typeof detail.index !== 'number') return
    fn(detail.index)
  }
  window.addEventListener(CHAPTER_STATE_EVENT, handler)
  return () => window.removeEventListener(CHAPTER_STATE_EVENT, handler)
}

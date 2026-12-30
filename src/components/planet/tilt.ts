const CARDS = '.pw-feature-card,.pw-math-card,.pw-side-note,.pw-path-card,.pw-resource-card,.pw-world-card,.pw-deep-grid article'
/** Pointer tilt (at most 2 degrees) for text cards. Cards holding graphs or controls are left flat. */
export function attachTilt(root: HTMLElement) {
  let last: HTMLElement | null = null
  const reset = () => { last?.style.removeProperty('--rx'); last?.style.removeProperty('--ry'); last = null }
  const move = (e: PointerEvent) => {
    const card = e.pointerType === 'mouse' ? (e.target as Element).closest<HTMLElement>(CARDS) : null
    if (card !== last) reset()
    if (!card || card.querySelector('svg,canvas,input,select,table') || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
    const b = card.getBoundingClientRect()
    card.style.setProperty('--ry', `${(((e.clientX - b.left) / b.width - 0.5) * 4).toFixed(2)}deg`)
    card.style.setProperty('--rx', `${((0.5 - (e.clientY - b.top) / b.height) * 4).toFixed(2)}deg`)
    last = card
  }
  root.addEventListener('pointermove', move)
  root.addEventListener('pointerleave', reset)
  return () => { root.removeEventListener('pointermove', move); root.removeEventListener('pointerleave', reset); reset() }
}
const bound = new WeakSet<HTMLElement>()
/** Ref callback: listeners are added once per element and are collected with it. */
export function bindTilt(el: HTMLElement | null) {
  if (el && !bound.has(el)) { bound.add(el); attachTilt(el) }
}

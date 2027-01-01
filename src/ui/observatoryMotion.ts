import { useEffect } from 'react'

/**
 * NOESITARA observatory motion system.
 *
 * One delegated controller gives every `[data-float]` card its own entrance,
 * pointer tilt/spotlight and on-screen state. It uses only CSS custom
 * properties and transform/opacity, pauses off-screen loops, and never binds
 * tilt to touch, reduced-motion, chart or control-heavy surfaces.
 */

export type FloatPersonality =
  | 'knowledge' | 'formula' | 'application' | 'decision'
  | 'chart' | 'resource' | 'path' | 'cosmic' | 'note' | 'metric' | 'study'

/** Maximum pointer tilt in degrees. Zero means the surface stays flat. */
const TILT_MAX: Partial<Record<FloatPersonality, number>> = {
  knowledge: 2.4,
  application: 2.8,
  decision: 2.0,
  resource: 1.8,
  path: 1.6,
  note: 1.4,
  metric: 1.2,
}

/** Interactive or mathematical content that must never move under the pointer. */
const FLAT: ReadonlySet<string> = new Set(['formula', 'chart', 'cosmic', 'study'])

const SELECTOR = '[data-float]'
const INTERACTIVE = 'input,select,textarea,button,a,label,summary,canvas,table'

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))

/** Convert a pointer position (-1..1 on each axis) to clamped rotateX/rotateY degrees. */
export function tiltAngles(nx: number, ny: number, maxDeg: number): { rx: number; ry: number } {
  const x = clamp(nx, -1, 1), y = clamp(ny, -1, 1)
  return { rx: Number((-y * maxDeg).toFixed(2)), ry: Number((x * maxDeg).toFixed(2)) }
}

/** Tilt budget for a card personality; charts, formulas and cosmic panels stay flat. */
export function tiltMaxFor(kind: string): number {
  if (FLAT.has(kind)) return 0
  return TILT_MAX[kind as FloatPersonality] ?? 0
}

/** True when a card can safely tilt: pointer is fine, motion is on and no control sits inside. */
export function canTilt(card: HTMLElement, finePointer: boolean, motionOn: boolean): boolean {
  const kind = card.dataset.float ?? ''
  return finePointer && motionOn && tiltMaxFor(kind) > 0 && !card.querySelector(INTERACTIVE)
}

function markReduced(root: HTMLElement) {
  root.dataset.motion = 'off'
  document.querySelectorAll<HTMLElement>(SELECTOR).forEach(el => {
    el.removeAttribute('data-tilting')
    el.dataset.motion = 'in'
    el.dataset.onscreen = 'false'
    for (const prop of ['--rx', '--ry', '--mx', '--my', '--lift']) el.style.removeProperty(prop)
  })
}

/**
 * Mount once at the app shell. `reduced` comes from the app's own motion
 * preference (OS setting or the visitor's toggle).
 */
export function useObservatoryMotion(reduced: boolean) {
  useEffect(() => {
    if (typeof window === 'undefined' || typeof document === 'undefined') return
    const root = document.documentElement
    const osReduced = () => typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduced || osReduced()) {
      markReduced(root)
      return
    }

    root.dataset.motion = 'on'
    const registered = new Set<HTMLElement>()
    const fine = typeof window.matchMedia === 'function' && window.matchMedia('(hover: hover) and (pointer: fine)').matches

    const io = typeof IntersectionObserver === 'undefined' ? null : new IntersectionObserver(entries => {
      for (const entry of entries) {
        const el = entry.target as HTMLElement
        if (entry.isIntersecting) {
          el.dataset.motion = 'in'
          el.dataset.onscreen = 'true'
        } else {
          el.dataset.onscreen = 'false'
        }
      }
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.06 })

    let active: HTMLElement | null = null
    let frame = 0
    let pending: PointerEvent | null = null

    const clearActive = () => {
      if (active) {
        active.removeAttribute('data-tilting')
        for (const prop of ['--rx', '--ry', '--mx', '--my', '--lift']) active.style.removeProperty(prop)
      }
      active = null
      pending = null
      if (frame) { cancelAnimationFrame(frame); frame = 0 }
    }

    const register = (el: HTMLElement) => {
      if (registered.has(el)) return
      registered.add(el)
      const parent = el.parentElement
      if (parent && !el.style.getPropertyValue('--i')) {
        const peers = Array.from(parent.children).filter(c => c.hasAttribute('data-float'))
        el.style.setProperty('--i', String(Math.min(5, Math.max(0, peers.indexOf(el)))))
      }
      el.dataset.motion = 'pending'
      el.dataset.onscreen = 'false'
      if (io) io.observe(el)
      else { el.dataset.motion = 'in'; el.dataset.onscreen = 'true' }
    }
    const unregister = (el: HTMLElement) => {
      if (!registered.delete(el)) return
      io?.unobserve(el)
      if (active === el) clearActive()
    }
    const scan = (node: Element | Document) => {
      if (node instanceof HTMLElement && node.matches(SELECTOR)) register(node)
      node.querySelectorAll<HTMLElement>(SELECTOR).forEach(register)
    }

    scan(document)

    const mo = typeof MutationObserver === 'undefined' ? null : new MutationObserver(records => {
      for (const record of records) {
        record.addedNodes.forEach(node => { if (node instanceof Element) scan(node) })
        record.removedNodes.forEach(node => {
          if (!(node instanceof Element)) return
          if (node instanceof HTMLElement && node.matches(SELECTOR)) unregister(node)
          node.querySelectorAll<HTMLElement>(SELECTOR).forEach(unregister)
        })
      }
    })
    if (mo && document.body) mo.observe(document.body, { childList: true, subtree: true })

    const applyTilt = () => {
      frame = 0
      if (!active || !pending) return
      const rect = active.getBoundingClientRect()
      if (rect.width < 1 || rect.height < 1) return
      const nx = ((pending.clientX - rect.left) / rect.width - 0.5) * 2
      const ny = ((pending.clientY - rect.top) / rect.height - 0.5) * 2
      const max = tiltMaxFor(active.dataset.float ?? '')
      const { rx, ry } = tiltAngles(nx, ny, max)
      active.style.setProperty('--rx', `${rx}deg`)
      active.style.setProperty('--ry', `${ry}deg`)
      active.style.setProperty('--mx', `${Math.round(pending.clientX - rect.left)}px`)
      active.style.setProperty('--my', `${Math.round(pending.clientY - rect.top)}px`)
      active.style.setProperty('--lift', active.dataset.float === 'knowledge' || active.dataset.float === 'application' ? '-4px' : '-2px')
    }

    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse' || osReduced() || root.dataset.motion !== 'on') return
      const target = event.target instanceof Element ? event.target.closest<HTMLElement>(SELECTOR) : null
      const next = target && canTilt(target, fine, true) ? target : null
      if (next !== active) {
        clearActive()
        if (!next) return
        active = next
        active.dataset.tilting = 'true'
      }
      pending = event
      if (!frame) frame = requestAnimationFrame(applyTilt)
    }

    const onLeave = () => clearActive()
    document.addEventListener('pointermove', onMove, { passive: true })
    document.addEventListener('pointerleave', onLeave)
    window.addEventListener('blur', onLeave)
    window.addEventListener('scroll', onLeave, { passive: true })

    return () => {
      clearActive()
      io?.disconnect()
      mo?.disconnect()
      registered.forEach(el => {
        el.removeAttribute('data-tilting')
        for (const prop of ['--rx', '--ry', '--mx', '--my', '--lift']) el.style.removeProperty(prop)
      })
      registered.clear()
      document.removeEventListener('pointermove', onMove)
      document.removeEventListener('pointerleave', onLeave)
      window.removeEventListener('blur', onLeave)
      window.removeEventListener('scroll', onLeave)
    }
  }, [reduced])
}

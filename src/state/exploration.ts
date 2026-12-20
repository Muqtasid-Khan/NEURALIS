import { useCallback, useEffect, useReducer, useRef } from 'react'
import { diag } from './diagnostics'

interface State { selected: string | null; hovered: string | null; entering: string | null }
type Action = { type: 'select'; id: string | null } | { type: 'hover'; id: string | null } | { type: 'begin'; id: string }
function reduce(s: State, a: Action): State {
  if (s.entering) return s                                   // a transition is running: ignore everything until the page changes
  switch (a.type) {
    case 'select': return { ...s, selected: a.id }
    case 'hover': return s.hovered === a.id ? s : { ...s, hovered: a.id }
    case 'begin': return { selected: a.id, hovered: null, entering: a.id }
  }
}
interface Options { reduced: boolean; go: (id: string) => void; back: () => void; delay?: number }

/**
 * One selection/navigation state machine for every exploration level.
 * - exactly one thing can be selected; `enter(id)` always opens the id it is given (or the current selection)
 * - the transition is locked synchronously, so Enter / double-click / button can never start two transitions
 * - Enter opens the selection, Escape clears it and then goes back a level
 */
export function useExploration({ reduced, go, back, delay = 1100 }: Options) {
  const [state, dispatch] = useReducer(reduce, { selected: null, hovered: null, entering: null })
  const live = useRef({ state, go, back, reduced, delay }); live.current = { state, go, back, reduced, delay }
  const lock = useRef(false), timer = useRef(0), lastSel = useRef(0)
  const DOUBLE_MS = 700                                           // a second tap within this window opens the selection (touch + mouse double-tap)
  useEffect(() => () => window.clearTimeout(timer.current), [])

  const enter = useCallback((id?: string | null) => {
    const target = id ?? live.current.state.selected
    if (!target || lock.current) return
    lock.current = true; diag('nav-enter', { id: target }); dispatch({ type: 'begin', id: target })
    if (live.current.reduced) live.current.go(target)
    else timer.current = window.setTimeout(() => live.current.go(target), live.current.delay)
  }, [])
  const select = useCallback((id: string | null) => {
    if (lock.current) return
    const now = performance.now(), cur = live.current.state.selected
    if (id === null) { if (now - lastSel.current < DOUBLE_MS) return; diag('nav-deselect'); dispatch({ type: 'select', id }); return }   // a "miss" right after selecting is the 2nd click of a double-click: the camera already moved the target
    if (id === cur) { if (now - lastSel.current < DOUBLE_MS) enter(id); return }                                    // quick second tap on the selection opens it
    if (cur !== null && now - lastSel.current < 350) return                                                        // camera is still flying: ignore re-targeting clicks
    lastSel.current = now; diag('nav-select', { id }); dispatch({ type: 'select', id })
  }, [enter])
  const hover = useCallback((id: string | null) => { if (!lock.current) dispatch({ type: 'hover', id }) }, [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.repeat || e.metaKey || e.ctrlKey || e.altKey || lock.current) return
      const t = e.target as HTMLElement | null
      if (t?.closest('input,textarea,select,[contenteditable="true"]')) return
      if (e.key === 'Enter') {
        if (t?.closest('button,a,[role="button"]')) return          // a focused control handles its own Enter
        if (live.current.state.selected) { e.preventDefault(); enter() }
      } else if (e.key === 'Escape') {
        if (live.current.state.selected) dispatch({ type: 'select', id: null }); else live.current.back()
      }
    }
    const onDbl = (e: MouseEvent) => { if (e.target instanceof HTMLCanvasElement && !lock.current && live.current.state.selected && performance.now() - lastSel.current < 1200) enter() }
    window.addEventListener('keydown', onKey); window.addEventListener('dblclick', onDbl)
    return () => { window.removeEventListener('keydown', onKey); window.removeEventListener('dblclick', onDbl) }
  }, [enter])
  return { selected: state.selected, hovered: state.hovered, entering: !!state.entering, select, hover, enter }
}

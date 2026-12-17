import { useEffect, useRef } from 'react'
import { useReducedMotion } from '../state/prefs'
// Luminous dot + outer ring. Mouse/pen only; touch devices and reduced-motion get the plain (or a non-animated) cursor.
// Native pointer behaviour is untouched: text selection, inputs and focus all work; only the arrow glyph is replaced.
export default function CustomCursor() {
  const reduced = useReducedMotion(), dot = useRef<HTMLDivElement>(null), ring = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!matchMedia('(pointer: fine)').matches || reduced) return
    const root = document.documentElement; root.classList.add('nc')
    let x = -100, y = -100, rx = -100, ry = -100, mode = 'default', down = false, planet = false, raf = 0, mag: Element | null = null
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return
      x = e.clientX; y = e.clientY
      const t = e.target as Element | null
      mag = t?.closest('a,button,[role="button"],summary,label[for]') ?? null
      mode = planet ? 'planet' : mag ? 'link' : 'default'
    }
    const onCursor = (e: Event) => { planet = (e as CustomEvent).detail === 'planet'; mode = planet ? 'planet' : mag ? 'link' : 'default' }
    const loop = () => {
      let tx = x, ty = y
      if (mag && mode === 'link') { const b = mag.getBoundingClientRect(), cx = b.left + b.width / 2, cy = b.top + b.height / 2; tx = x + (cx - x) * 0.18; ty = y + (cy - y) * 0.18 } // slight magnetic pull
      rx += (tx - rx) * 0.18; ry += (ty - ry) * 0.18
      const s = mode === 'planet' ? 1.9 : mode === 'link' ? 1.5 : 1, k = down ? s * 0.8 : s
      if (dot.current) dot.current.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%)`
      if (ring.current) { ring.current.style.transform = `translate(${rx}px,${ry}px) translate(-50%,-50%) scale(${k})`; ring.current.dataset.mode = mode }
      raf = requestAnimationFrame(loop)
    }
    const d = () => { down = true }, u = () => { down = false }
    addEventListener('pointermove', onMove); addEventListener('pointerdown', d); addEventListener('pointerup', u); addEventListener('neuralis:cursor', onCursor)
    raf = requestAnimationFrame(loop)
    return () => { cancelAnimationFrame(raf); root.classList.remove('nc'); removeEventListener('pointermove', onMove); removeEventListener('pointerdown', d); removeEventListener('pointerup', u); removeEventListener('neuralis:cursor', onCursor) }
  }, [reduced])
  return <><div ref={ring} className="nc-ring" aria-hidden="true" /><div ref={dot} className="nc-dot" aria-hidden="true" /></>
}

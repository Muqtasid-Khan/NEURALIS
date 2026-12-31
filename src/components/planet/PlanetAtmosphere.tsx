import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useReducedMotion } from '../../state/prefs'
import { getQuality } from '../../state/quality'
import { MAX_PIXELS } from '../../state/resolution'
import './atmosphere.css'
import SettledWeather from './SettledWeather'
import { createWeatherState, paintWeather, weatherSpec, type WeatherState } from './weather'

const KEY = 'noesitara-atmospheres'

function readEnabled() {
  try { return localStorage.getItem(KEY) !== 'off' } catch { return true }
}

/**
 * Full-screen planetary weather overlay. The behaviour comes from `weatherSpec(planetId)` — the
 * planet's own biome — so each world has its own phenomenon (blowing snow, sand sheets, pollen and
 * fireflies, jet streams, embers and ash, refracted light, aurora, ring dust, …).
 */
export default function PlanetAtmosphere({ planetId, children }: { planetId: string; children: ReactNode }) {
  const spec = useMemo(() => weatherSpec(planetId), [planetId])
  const reduced = useReducedMotion()
  const [enabled, setEnabled] = useState(readEnabled)
  const canvas = useRef<HTMLCanvasElement>(null)
  const active = Boolean(spec && enabled && !reduced)
  useEffect(() => {
    if (!active || !spec || !canvas.current) return
    const el = canvas.current
    const ctx = el.getContext('2d')
    if (!ctx) return
    let w = 0, h = 0, frame = 0, last = 0, elapsed = 0
    let state: WeatherState = { particles: [], ripples: [], nextFlash: 3, flash: 0 }
    let pointer = { x: -1000, y: -1000, time: 0 }
    const mobile = window.matchMedia('(pointer: coarse)').matches
    const resize = () => {
      const widthChanged = window.innerWidth !== w
      w = window.innerWidth; h = window.innerHeight
      const dpr = getQuality().tier === 'light' ? 1 : Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(MAX_PIXELS / Math.max(1, w * h)))
      el.width = Math.round(w * dpr); el.height = Math.round(h * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      // A phone's address bar changes only the height while scrolling: keep the particles instead of rebuilding them.
      if (widthChanged) state = createWeatherState(spec, w, h, mobile)
    }
    const move = (e: PointerEvent) => {
      pointer = { x: e.clientX, y: e.clientY, time: performance.now() }
      if (spec.family === 'r' && e.pointerType === 'touch' && state.ripples.length < 12)
        state.ripples.push({ x: e.clientX, y: e.clientY, age: 0 })
    }
    const down = (e: PointerEvent) => {
      move(e)
      if (spec.family === 'r' && state.ripples.length < 16) state.ripples.push({ x: e.clientX, y: e.clientY, age: 0 })
    }
    const leave = () => { pointer = { x: -1000, y: -1000, time: 0 } }
    const draw = (now: number) => {
      if (last && now - last < 32) { frame = requestAnimationFrame(draw); return }
      const dt = last ? Math.min((now - last) / 1000, 0.08) : 0
      last = now; elapsed += dt
      ctx.clearRect(0, 0, w, h)
      paintWeather(ctx, spec, state, w, h, elapsed, dt, { x: pointer.x, y: pointer.y, recent: now - pointer.time < 1200 }, reduced)
      frame = requestAnimationFrame(draw)
    }
    const visibility = () => {
      cancelAnimationFrame(frame); last = 0
      if (!document.hidden) frame = requestAnimationFrame(draw)
      else ctx.clearRect(0, 0, w, h)
    }
    resize()
    window.addEventListener('resize', resize)
    window.addEventListener('pointermove', move, { passive: true })
    window.addEventListener('pointerdown', down, { passive: true })
    document.documentElement.addEventListener('pointerleave', leave)
    document.addEventListener('visibilitychange', visibility)
    visibility()
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('resize', resize)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerdown', down)
      document.documentElement.removeEventListener('pointerleave', leave)
      document.removeEventListener('visibilitychange', visibility)
      ctx.clearRect(0, 0, w, h)
    }
  }, [active, spec, reduced])
  if (!spec) return <>{children}</>
  return <>
    {children}
    {active && <canvas ref={canvas} className="planet-atmosphere" data-weather={spec.biome} aria-hidden="true" />}
    {active && <SettledWeather key={planetId} biome={spec.biome} />}
    <button type="button" className="planet-atmosphere-toggle" aria-pressed={active}
      disabled={reduced} title={reduced ? 'Enable motion to use atmospheres' : 'Toggle planetary atmosphere'}
      onClick={() => {
        const next = !enabled
        setEnabled(next)
        try { localStorage.setItem(KEY, next ? 'on' : 'off') } catch { /* storage unavailable */ }
      }}>
      <span className="planet-atmosphere-dot" aria-hidden="true" /> {spec.label} · {active ? 'On' : 'Off'}
    </button>
  </>
}

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useReducedMotion } from '../../state/prefs'
import './atmosphere.css'

type Weather = 'snow' | 'rain' | 'aurora'
const WEATHER: Record<string, Weather> = {
  knn: 'snow',
  'naive-bayes': 'rain',
  pca: 'aurora',
}
const LABEL: Record<Weather, string> = { snow: 'Snowfall', rain: 'Rainfall', aurora: 'Aurora' }
const KEY = 'noesitara-atmospheres'

function readEnabled() {
  try { return localStorage.getItem(KEY) !== 'off' } catch { return true }
}

type Particle = { x: number; y: number; speed: number; size: number; phase: number }
type Ripple = { x: number; y: number; age: number }
export default function PlanetAtmosphere({ planetId, children }: { planetId: string; children: ReactNode }) {
  const weather = WEATHER[planetId]
  const reduced = useReducedMotion()
  const [enabled, setEnabled] = useState(readEnabled)
  const canvas = useRef<HTMLCanvasElement>(null)
  const active = Boolean(weather && enabled && !reduced)
  useEffect(() => {
    if (!active || !weather || !canvas.current) return
    const el = canvas.current
    const ctx = el.getContext('2d')
    if (!ctx) return
    let w = 0, h = 0, frame = 0, last = 0, elapsed = 0
    let particles: Particle[] = [], ripples: Ripple[] = []
    let pointer = { x: -1000, y: -1000, time: 0 }
    const mobile = window.matchMedia('(pointer: coarse)').matches
    const resize = () => {
      w = window.innerWidth; h = window.innerHeight
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
      el.width = Math.round(w * dpr); el.height = Math.round(h * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      const count = weather === 'snow' ? (mobile ? 34 : 75) : weather === 'rain' ? (mobile ? 38 : 85) : 0
      particles = Array.from({ length: count }, () => ({
        x: Math.random() * w, y: Math.random() * h,
        speed: 0.5 + Math.random() * 0.9, size: 1 + Math.random() * 2.3, phase: Math.random() * 6.28
      }))
      ripples = []
    }
    const move = (e: PointerEvent) => {
      pointer = { x: e.clientX, y: e.clientY, time: performance.now() }
      if (weather === 'rain' && e.pointerType === 'touch' && ripples.length < 12)
        ripples.push({ x: e.clientX, y: e.clientY, age: 0 })
    }
    const down = (e: PointerEvent) => {
      move(e)
      if (weather === 'rain') ripples.push({ x: e.clientX, y: e.clientY, age: 0 })
    }
    const leave = () => { pointer = { x: -1000, y: -1000, time: 0 } }
    const draw = (now: number) => {
      const dt = last ? Math.min((now - last) / 1000, 0.05) : 0
      last = now; elapsed += dt
      ctx.clearRect(0, 0, w, h)
      const px = pointer.x, py = pointer.y
      const recent = now - pointer.time < 1200
      if (weather === 'snow') {
        for (const p of particles) {
          p.y += (15 + p.speed * 23) * dt
          p.x += Math.sin(elapsed * 0.7 + p.phase) * 10 * dt
          const dx = p.x - px, dy = p.y - py, d = Math.hypot(dx, dy)
          if (recent && d < 95 && d > 0.1) {
            p.x += dx / d * (95 - d) * dt * 1.7
            p.y += dy / d * (95 - d) * dt * 1.7
          }
          if (p.y > h + 8) { p.y = -8; p.x = Math.random() * w }
          if (p.x < -10) p.x = w + 5
          if (p.x > w + 10) p.x = -5
          ctx.beginPath(); ctx.fillStyle = 'rgba(215,235,255,' + (0.24 + p.size * 0.12) + ')'
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill()
        }
      } else if (weather === 'rain') {
        ctx.strokeStyle = 'rgba(130,195,235,0.30)'; ctx.lineWidth = 1
        ctx.beginPath()
        for (const p of particles) {
          p.y += (180 + p.speed * 170) * dt; p.x -= 30 * dt
          if (p.y > h + 15) { p.y = -15; p.x = Math.random() * w }
          if (p.x < -10) p.x = w + 5
          ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - 3, p.y + 8 + p.size * 2)
        }
        ctx.stroke()
        if (recent && Math.random() < dt * 5 && ripples.length < 16) ripples.push({ x: px, y: py, age: 0 })
        ripples = ripples.filter(r => r.age < 0.65)
        for (const r of ripples) {
          r.age += dt
          ctx.beginPath(); ctx.strokeStyle = 'rgba(145,210,255,' + (0.5 * (1 - r.age / 0.7)) + ')'
          ctx.ellipse(r.x, r.y, 4 + r.age * 34, 2 + r.age * 16, 0, 0, Math.PI * 2); ctx.stroke()
        }
      } else {
        for (let i = 0; i < 3; i++) {
          const grad = ctx.createLinearGradient(0, 0, w, 0)
          grad.addColorStop(0, 'rgba(65,220,190,0)')
          grad.addColorStop(0.4, 'rgba(65,220,190,0.18)')
          grad.addColorStop(0.7, 'rgba(150,105,245,0.19)')
          grad.addColorStop(1, 'rgba(150,105,245,0)')
          ctx.beginPath(); ctx.moveTo(0, 0)
          for (let x = 0; x <= w + 20; x += 20) {
            const pull = recent ? Math.max(0, 1 - Math.abs(x - px) / 250) * Math.min(py * 0.1, 45) : 0
            const y = h * (0.08 + i * 0.045) + Math.sin(x / (140 + i * 35) + elapsed * 0.35 + i) * 24 + pull
            ctx.lineTo(x, y)
          }
          ctx.lineTo(w, 0); ctx.closePath(); ctx.fillStyle = grad; ctx.fill()
        }
      }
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
  }, [active, weather])
  if (!weather) return <>{children}</>
  return <>
    {children}
    {active && <canvas ref={canvas} className="planet-atmosphere" aria-hidden="true" />}
    <button type="button" className="planet-atmosphere-toggle" aria-pressed={active}
      disabled={reduced} title={reduced ? 'Enable motion to use atmospheres' : 'Toggle planetary atmosphere'}
      onClick={() => {
        const next = !enabled
        setEnabled(next)
        try { localStorage.setItem(KEY, next ? 'on' : 'off') } catch { /* storage unavailable */ }
      }}>
      <span aria-hidden="true">✧</span> {LABEL[weather]} · {active ? 'On' : 'Off'}
    </button>
  </>
}

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useReducedMotion } from '../../state/prefs'
import './atmosphere.css'
import SettledWeather from './SettledWeather'

import { ATMOSPHERES } from '../../data/planetAtmospheres'

const KEY = 'noesitara-atmospheres'

function readEnabled() {
  try { return localStorage.getItem(KEY) !== 'off' } catch { return true }
}

type Particle = { x: number; y: number; speed: number; size: number; phase: number }
type Ripple = { x: number; y: number; age: number }
export default function PlanetAtmosphere({ planetId, children }: { planetId: string; children: ReactNode }) {
  const profile = ATMOSPHERES[planetId]
  const weather = profile?.family
  const variant = profile?.variant ?? 0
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
      const count = mobile ? 28 + variant % 9 : 60 + variant % 17
      particles = Array.from({ length: count }, () => ({
        x: Math.random() * w, y: Math.random() * h,
        speed: 0.5 + Math.random() * 0.9, size: 1 + Math.random() * 2.3, phase: Math.random() * 6.28
      }))
      ripples = []
    }
    const move = (e: PointerEvent) => {
      pointer = { x: e.clientX, y: e.clientY, time: performance.now() }
      if (weather === 'r' && e.pointerType === 'touch' && ripples.length < 12)
        ripples.push({ x: e.clientX, y: e.clientY, age: 0 })
    }
    const down = (e: PointerEvent) => {
      move(e)
      if (weather === 'r' && ripples.length < 16) ripples.push({ x: e.clientX, y: e.clientY, age: 0 })
    }
    const leave = () => { pointer = { x: -1000, y: -1000, time: 0 } }
    const draw = (now: number) => {
      if (last && now - last < 32) { frame = requestAnimationFrame(draw); return }
      const dt = last ? Math.min((now - last) / 1000, 0.08) : 0
      last = now; elapsed += dt
      ctx.clearRect(0, 0, w, h)
      const px = pointer.x, py = pointer.y
      const recent = now - pointer.time < 1200
      if (weather !== 's' && weather !== 'r' && weather !== 'a') {
        drawSpecial(ctx, planetId, weather, variant, particles, w, h, elapsed, dt, px, py, recent)
      } else if (weather === 's') {
        for (const p of particles) {
          p.y += (15 + p.speed * 23) * (0.8 + (variant % 7) * 0.06) * dt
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
          ctx.arc(p.x, p.y, p.size * (0.85 + (variant % 5) * 0.07), 0, Math.PI * 2); ctx.fill()
        }
      } else if (weather === 'r') {
        ctx.strokeStyle = 'rgba(130,195,235,0.30)'; ctx.lineWidth = 1
        ctx.beginPath()
        for (const p of particles) {
          p.y += (180 + p.speed * 170) * (0.8 + (variant % 7) * 0.06) * dt; p.x -= 30 * dt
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
      } else if (weather === 'a') {
        for (let i = 0; i < 3; i++) {
          const grad = ctx.createLinearGradient(0, 0, w, 0)
          grad.addColorStop(0, 'rgba(65,220,190,0)')
          grad.addColorStop(0.4, 'rgba(65,220,190,0.18)')
          grad.addColorStop(0.7, 'rgba(150,105,245,0.19)')
          grad.addColorStop(1, 'rgba(150,105,245,0)')
          ctx.beginPath(); ctx.moveTo(0, 0)
          for (let x = 0; x <= w + 20; x += 20) {
            const pull = recent ? Math.max(0, 1 - Math.abs(x - px) / 250) * Math.min(py * 0.1, 45) : 0
            const y = h * (0.08 + i * 0.045) + Math.sin(x / (140 + i * 35) + elapsed * (0.28 + (variant % 7) * 0.025) + i + variant * 0.15) * 24 + pull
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
  }, [active, weather, variant])
  if (!weather) return <>{children}</>
  return <>
    {children}
    {active && <canvas ref={canvas} className="planet-atmosphere" aria-hidden="true" />}
    {active && weather && <SettledWeather key={planetId} family={weather} />}
    <button type="button" className="planet-atmosphere-toggle" aria-pressed={active}
      disabled={reduced} title={reduced ? 'Enable motion to use atmospheres' : 'Toggle planetary atmosphere'}
      onClick={() => {
        const next = !enabled
        setEnabled(next)
        try { localStorage.setItem(KEY, next ? 'on' : 'off') } catch { /* storage unavailable */ }
      }}>
      <span className="planet-atmosphere-dot" aria-hidden="true" /> {profile?.label} · {active ? 'On' : 'Off'}
    </button>
  </>
}

type Family = import('../../data/planetAtmospheres').AtmosphereFamily
const COLORS = [
  [160,205,255], [170,150,255], [90,220,205], [245,185,105],
  [120,185,255], [235,145,200], [145,225,170], [185,200,255]
]
function drawSpecial(ctx: CanvasRenderingContext2D, planetId: string, family: Family, v: number, particles: Particle[], w: number, h: number, t: number, dt: number, px: number, py: number, recent: boolean) {
  // The outliers world is the universe's lava planet: give it falling incandescent cinders,
  // not the upward-rising generic spark effect used by other planets.
  if (planetId === 'outliers') {
    ctx.save()
    ctx.globalCompositeOperation = 'lighter'
    ctx.lineCap = 'round'
    for (const p of particles) {
      const wind = Math.sin(t * 0.22 + p.phase) * 16
      const drift = wind + Math.sin(t * 1.15 + p.phase * 1.7) * 13
      p.y += (118 + p.speed * 152) * dt
      p.x += drift * dt
      if (p.y > h + 24) { p.y = -12 - Math.random() * 30; p.x = Math.random() * w }
      if (p.x < -24) p.x = w + 12
      if (p.x > w + 24) p.x = -12

      const chunk = p.phase > 5.35
      const radius = chunk ? 2.1 + p.size * 1.15 : 0.65 + p.size * 0.62
      const trail = (7 + p.speed * 11) * (chunk ? 1.45 : 1)
      const flicker = 0.72 + 0.28 * Math.sin(t * 8 + p.phase * 3)
      const tailX = p.x - drift * 0.035
      const tailY = p.y - trail

      ctx.shadowColor = chunk ? 'rgba(255,91,20,0.95)' : 'rgba(255,111,35,0.8)'
      ctx.shadowBlur = chunk ? 12 : 7
      ctx.strokeStyle = chunk ? 'rgba(255,105,31,0.78)' : 'rgba(255,119,43,0.48)'
      ctx.lineWidth = radius * (chunk ? 1.35 : 1.05)
      ctx.beginPath(); ctx.moveTo(tailX, tailY); ctx.lineTo(p.x, p.y); ctx.stroke()

      ctx.fillStyle = chunk ? 'rgba(255,139,48,' + flicker + ')' : 'rgba(255,157,65,' + (0.55 + flicker * 0.35) + ')'
      ctx.beginPath(); ctx.arc(p.x, p.y, radius, 0, Math.PI * 2); ctx.fill()
      ctx.shadowBlur = 0
      ctx.fillStyle = 'rgba(255,226,139,' + (chunk ? 0.92 : 0.72) * flicker + ')'
      ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(0.45, radius * 0.34), 0, Math.PI * 2); ctx.fill()
    }
    ctx.restore()
    return
  }
  if (family === 'l' && v === 5) {
    for (const p of particles.slice(0, 24)) {
      p.y += (18 + p.speed * 17) * dt
      p.x += Math.sin(t * 0.8 + p.phase) * 23 * dt
      const dx = p.x - px, dy = p.y - py, d = Math.hypot(dx, dy)
      if (recent && d > 0.1 && d < 90) {
        p.x += dx / d * (90 - d) * dt
        p.y += dy / d * (90 - d) * dt
      }
      if (p.y > h + 20) { p.y = -20; p.x = Math.random() * w }
      if (p.x < -20) p.x = w + 15
      if (p.x > w + 20) p.x = -15
      ctx.save()
      ctx.translate(p.x, p.y)
      ctx.rotate(p.phase + Math.sin(t * 0.9 + p.phase) * 0.65 + t * 0.12)
      const size = 4 + p.size * 2.4
      ctx.scale(size, size * (0.8 + 0.2 * Math.cos(t + p.phase)))
      const palette = ['#c64b2c', '#e18a36', '#b93229', '#d9a341', '#a94428']
      ctx.fillStyle = palette[Math.floor(p.phase * 10) % palette.length]
      ctx.globalAlpha = 0.78
      ctx.beginPath()
      ctx.moveTo(0, 0.65)
      ctx.lineTo(-0.72, 0.35); ctx.lineTo(-0.48, 0.15)
      ctx.lineTo(-1, -0.35); ctx.lineTo(-0.56, -0.28)
      ctx.lineTo(-0.66, -0.85); ctx.lineTo(-0.25, -0.55)
      ctx.lineTo(0, -1.35); ctx.lineTo(0.25, -0.55)
      ctx.lineTo(0.66, -0.85); ctx.lineTo(0.56, -0.28)
      ctx.lineTo(1, -0.35); ctx.lineTo(0.48, 0.15)
      ctx.lineTo(0.72, 0.35); ctx.closePath(); ctx.fill()
      ctx.strokeStyle = 'rgba(92,43,25,0.65)'; ctx.lineWidth = 0.065
      ctx.beginPath(); ctx.moveTo(0, 0.95); ctx.lineTo(0, -1.08)
      ctx.moveTo(0, 0.4); ctx.lineTo(-0.56, -0.65)
      ctx.moveTo(0, 0.4); ctx.lineTo(0.56, -0.65); ctx.stroke()
      ctx.restore()
    }
    return
  }
  const rgb = COLORS[v % COLORS.length].join(',')
  const color = (a: number) => 'rgba(' + rgb + ',' + a + ')'
  const speed = 0.7 + (v % 7) * 0.08
  ctx.lineWidth = 1
  if (family === 'm' || family === 'w') {
    for (let i = 0; i < 3; i++) {
      const grad = ctx.createLinearGradient(0, 0, w, 0)
      grad.addColorStop(0, color(0)); grad.addColorStop(0.5, color(family === 'm' ? 0.09 : 0.25)); grad.addColorStop(1, color(0))
      ctx.beginPath()
      const base = h * (0.12 + i * 0.2)
      ctx.moveTo(0, family === 'm' ? 0 : base)
      for (let x = 0; x <= w + 16; x += 16) {
        const influence = recent ? Math.max(0, 1 - Math.abs(x - px) / 200) * Math.min(py * 0.06, 25) : 0
        ctx.lineTo(x, base + Math.sin(x / (95 + v % 9 * 12) + t * speed * 0.4 + i + v * 0.37) * (14 + v % 12) + influence)
      }
      if (family === 'm') { ctx.lineTo(w, 0); ctx.closePath(); ctx.fillStyle = grad; ctx.fill() }
      else { ctx.strokeStyle = grad; ctx.stroke() }
    }
    return
  }
  if (family === 'b') {
    const x = ((t * (24 + v % 20) * speed + v * 37) % (w + 180)) - 90
    const grad = ctx.createLinearGradient(x - 70, 0, x + 70, 0)
    grad.addColorStop(0, color(0)); grad.addColorStop(0.5, color(0.13)); grad.addColorStop(1, color(0))
    ctx.fillStyle = grad; ctx.fillRect(x - 70, 0, 140, h)
    return
  }
  if (family === 'o') {
    for (const p of particles.slice(0, 7)) {
      const age = (t * speed * 0.22 + p.phase) % 1
      ctx.beginPath(); ctx.ellipse(p.x, p.y, 8 + age * (35 + v % 20), 4 + age * 22, 0, 0, Math.PI * 2)
      ctx.strokeStyle = color((1 - age) * 0.22); ctx.stroke()
    }
    return
  }
  for (const p of particles) {
    if (family === 'd') { p.x += Math.cos(p.phase + t * speed * 0.3) * 24 * dt; p.y += (10 + p.speed * 18) * dt }
    else if (family === 'p') { p.y -= (12 + p.speed * 25) * speed * dt; p.x += Math.sin(t + p.phase) * 10 * dt }
    else { p.y += (family === 'l' ? 20 : 12 + p.speed * 20) * speed * dt; p.x += Math.sin(t * 0.7 + p.phase) * 12 * dt }
    const dx = p.x - px, dy = p.y - py, d = Math.hypot(dx, dy)
    if (recent && d > 0.1 && d < 85) { p.x += dx / d * (85 - d) * dt; p.y += dy / d * (85 - d) * dt }
    if (p.y > h + 12) { p.y = -12; p.x = Math.random() * w }
    if (p.y < -12) { p.y = h + 12; p.x = Math.random() * w }
    if (p.x < -12) p.x = w + 8
    if (p.x > w + 12) p.x = -8
    ctx.fillStyle = color(0.18 + p.size * 0.09); ctx.strokeStyle = ctx.fillStyle
    ctx.beginPath()
    if (family === 'd') { ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - 7, p.y + 6 + p.size * 2); ctx.stroke() }
    else if (family === 'l') { ctx.ellipse(p.x, p.y, p.size * 1.8, p.size * 0.7, p.phase + t * 0.4, 0, Math.PI * 2); ctx.fill() }
    else { ctx.arc(p.x, p.y, p.size * (0.65 + 0.3 * Math.sin(t * 2 + p.phase)), 0, Math.PI * 2); ctx.fill() }
  }
}

import { ATMOSPHERES, type AtmosphereFamily } from '../../data/planetAtmospheres'
import { BIOMES, PLANET_BIOMES, type Biome, type BiomeId, type PlanetKind } from '../../data/biomes'

/**
 * Planet-specific weather.
 *
 * Weather is not a generic particle preset chosen per family: every planet's weather comes from
 * its biome (src/data/biomes.ts), so a lava world has falling cinders and heat shimmer, a glacier
 * has blowing snow, a dune sea has sand sheets, a forest has pollen and fireflies, a gas giant has
 * jet-stream streaks and a ringed giant has ice grains drifting out of its ring plane. This module
 * holds the pure specification and the canvas painting routine used by `PlanetAtmosphere`.
 */
export interface WeatherSpec {
  planetId: string
  family: AtmosphereFamily
  biome: BiomeId
  kind: PlanetKind
  label: string
  variant: number
  /** Particle budget multiplier for the full-screen overlay. */
  density: number
}

export function weatherSpec(planetId: string): WeatherSpec | null {
  const profile = ATMOSPHERES[planetId]
  const biomeId = PLANET_BIOMES[planetId]
  if (!profile || !biomeId) return null
  const biome = BIOMES[biomeId]
  const density = biome.kind === 'storm' ? 1.25 : biome.kind === 'gas' ? 0.6 : biome.kind === 'forge' || biome.kind === 'lava' ? 0.85 : biome.kind === 'crystal' || biome.kind === 'data' ? 0.7 : 1
  return { planetId, family: profile.family, biome: biomeId, kind: biome.kind, label: profile.label, variant: profile.variant, density }
}

/** What settles on cards and the ground for each world: snow, rain, sand, leaves, embers/ash or stardust. */
export type SettledMaterial = 'snow' | 'leaves' | 'water' | 'sand' | 'stardust' | 'ash'
export function settledMaterialFor(biomeId: BiomeId): SettledMaterial {
  const b = BIOMES[biomeId]
  if (b.weather === 's') return 'snow'
  if (b.weather === 'r') return 'water'
  if (b.weather === 'd') return 'sand'
  if (b.weather === 'l') return 'leaves'
  if (b.kind === 'lava' || b.kind === 'forge') return 'ash'
  return 'stardust'
}

export interface WeatherParticle { x: number; y: number; speed: number; size: number; phase: number }
export interface WeatherRipple { x: number; y: number; age: number }
export interface WeatherState { particles: WeatherParticle[]; ripples: WeatherRipple[]; nextFlash: number; flash: number }
export interface WeatherPointer { x: number; y: number; recent: boolean }

export function createWeatherState(spec: WeatherSpec, w: number, h: number, mobile: boolean): WeatherState {
  const base = mobile ? 26 : 56
  const count = Math.max(10, Math.round((base + (spec.variant % 11)) * spec.density))
  const particles: WeatherParticle[] = Array.from({ length: count }, () => ({
    x: Math.random() * w, y: Math.random() * h,
    speed: 0.5 + Math.random() * 0.9, size: 1 + Math.random() * 2.2, phase: Math.random() * 6.283,
  }))
  return { particles, ripples: [], nextFlash: 2 + Math.random() * 5, flash: 0 }
}

const rnd = (p: WeatherParticle, t: number, k: number) => Math.abs(Math.sin(p.phase * 13.7 + k * 7.3 + Math.floor(t * 0.6) * 3.1))
const alpha = (a: number) => Math.max(0, Math.min(1, a)).toFixed(3)

/** Paint one frame of the planet's weather. Deterministic given (spec, state, t, pointer). */
export function paintWeather(ctx: CanvasRenderingContext2D, spec: WeatherSpec, state: WeatherState, w: number, h: number, t: number, dt: number, pointer: WeatherPointer, reduced = false) {
  const { family, biome, kind } = spec
  const v = spec.variant
  const px = pointer.x, py = pointer.y, recent = pointer.recent
  const push = (p: WeatherParticle, radius: number, dx: number, dy: number) => {
    const d = Math.hypot(p.x - px, p.y - py)
    if (recent && d > 0.1 && d < 90) { p.x += (dx / d) * (90 - d) * dt; p.y += (dy / d) * (90 - d) * dt }
  }

  if (family === 's') {
    // Snow, blowing snow or crystal dust depending on the world.
    if (kind === 'crystal') {
      // Diamond dust: tiny twinkling crystal points drifting slowly; they flash as facets catch the light.
      for (const p of state.particles) {
        p.x += Math.sin(t * 0.35 + p.phase) * 8 * dt; p.y += (4 + p.speed * 5) * dt
        if (p.y > h + 6) { p.y = -6; p.x = Math.random() * w }
        const tw = 0.25 + 0.75 * Math.pow(Math.abs(Math.sin(t * (1.2 + p.speed) + p.phase * 3)), 6)
        const r = p.size * 0.55
        ctx.fillStyle = `rgba(225,236,255,${alpha(tw * 0.75)})`
        ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, 6.283); ctx.fill()
        if (tw > 0.8) {
          ctx.strokeStyle = `rgba(235,242,255,${alpha((tw - 0.8) * 2.2)})`; ctx.lineWidth = 0.8
          ctx.beginPath(); ctx.moveTo(p.x - r * 3, p.y); ctx.lineTo(p.x + r * 3, p.y); ctx.moveTo(p.x, p.y - r * 3); ctx.lineTo(p.x, p.y + r * 3); ctx.stroke()
        }
      }
      return
    }
    const wind = kind === 'terran' ? 0.7 : 1.15
    for (const p of state.particles) {
      p.y += (15 + p.speed * 24) * wind * (0.8 + (v % 7) * 0.05) * dt
      p.x += (Math.sin(t * 0.7 + p.phase) * 12 + (kind === 'terran' ? 26 : 8)) * dt
      push(p, 0, p.x - px, p.y - py)
      if (p.y > h + 8) { p.y = -8; p.x = Math.random() * w }
      if (p.x < -10) p.x = w + 5
      if (p.x > w + 10) p.x = -5
      ctx.fillStyle = `rgba(222,238,255,${alpha(0.2 + p.size * 0.13)})`
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (0.8 + (v % 5) * 0.06), 0, 6.283); ctx.fill()
    }
    return
  }

  if (family === 'r') {
    // Rain: light showers on ocean and forest worlds, heavy slanted rain and lightning on storm worlds.
    const storm = kind === 'storm'
    const slant = storm ? 0.42 : 0.18
    ctx.strokeStyle = storm ? 'rgba(150,200,240,0.34)' : 'rgba(140,200,235,0.26)'; ctx.lineWidth = storm ? 1.2 : 1
    ctx.beginPath()
    for (const p of state.particles) {
      const vy = (storm ? 300 + p.speed * 240 : 170 + p.speed * 160) * (0.85 + (v % 7) * 0.04)
      p.y += vy * dt; p.x -= vy * slant * dt
      if (p.y > h + 16) { p.y = -16; p.x = Math.random() * (w + 80) }
      if (p.x < -12) p.x = w + 6
      ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - 4 - p.size * 2 * slant * 2, p.y + 10 + p.size * 3)
    }
    ctx.stroke()
    if (storm && !reduced) {
      // Sheet lightning inside the cloud deck: brief, soft, never strobing.
      state.nextFlash -= dt
      if (state.nextFlash <= 0) { state.flash = 1; state.nextFlash = 3.5 + Math.random() * 6 }
      if (state.flash > 0) {
        state.flash = Math.max(0, state.flash - dt * 3.2)
        const g = ctx.createLinearGradient(0, 0, 0, h)
        g.addColorStop(0, `rgba(170,205,255,${alpha(state.flash * 0.1)})`); g.addColorStop(0.6, `rgba(170,205,255,${alpha(state.flash * 0.04)})`); g.addColorStop(1, 'rgba(170,205,255,0)')
        ctx.fillStyle = g; ctx.fillRect(0, 0, w, h)
      }
    }
    if (recent && Math.random() < dt * 4 && state.ripples.length < 16) state.ripples.push({ x: px, y: py, age: 0 })
    state.ripples = state.ripples.filter(r => r.age < 0.65)
    for (const r of state.ripples) {
      r.age += dt
      ctx.beginPath(); ctx.strokeStyle = `rgba(150,212,255,${alpha(0.5 * (1 - r.age / 0.7))})`
      ctx.ellipse(r.x, r.y, 4 + r.age * 34, 2 + r.age * 16, 0, 0, 6.283); ctx.stroke()
    }
    return
  }

  if (family === 'a') {
    // Aurora curtains with fine vertical rays; brighter over ice and sea worlds where they reflect.
    const gain = biome === 'ice-aurora' ? 1.15 : biome === 'sea-aurora' ? 0.95 : 0.85
    for (let i = 0; i < 3; i++) {
      const grad = ctx.createLinearGradient(0, 0, w, 0)
      grad.addColorStop(0, 'rgba(65,220,190,0)')
      grad.addColorStop(0.4, `rgba(65,220,190,${alpha(0.18 * gain)})`)
      grad.addColorStop(0.7, `rgba(150,105,245,${alpha(0.19 * gain)})`)
      grad.addColorStop(1, 'rgba(150,105,245,0)')
      ctx.beginPath(); ctx.moveTo(0, 0)
      for (let x = 0; x <= w + 20; x += 16) {
        const pull = recent ? Math.max(0, 1 - Math.abs(x - px) / 250) * Math.min(py * 0.1, 45) : 0
        const y = h * (0.07 + i * 0.045) + Math.sin(x / (130 + i * 35) + t * (0.26 + (v % 7) * 0.02) + i + v * 0.15) * 24 + pull
        ctx.lineTo(x, y)
      }
      ctx.lineTo(w, 0); ctx.closePath(); ctx.fillStyle = grad; ctx.fill()
      // vertical rays hanging below the curtain edge
      ctx.strokeStyle = `rgba(110,230,205,${alpha(0.05 * gain)})`; ctx.lineWidth = 1; ctx.beginPath()
      for (let x = 20; x < w; x += 34 + (v % 5) * 4) {
        const y = h * (0.1 + i * 0.04) + Math.sin(x / (140 + i * 30) + t * 0.3 + i) * 20
        ctx.moveTo(x, y); ctx.lineTo(x + Math.sin(t * 0.4 + x) * 6, y + 60 + 30 * Math.sin(x * 0.05 + i))
      }
      ctx.stroke()
    }
    return
  }

  if (family === 'm') {
    // Freezing fog: low drifting banks that pool in the lower half of the view.
    for (let i = 0; i < 3; i++) {
      const base = h * (0.42 + i * 0.16)
      const grad = ctx.createLinearGradient(0, base - 120, 0, h)
      grad.addColorStop(0, 'rgba(200,220,238,0)'); grad.addColorStop(1, `rgba(200,220,238,${alpha(0.05 + i * 0.03)})`)
      ctx.fillStyle = grad
      ctx.beginPath(); ctx.moveTo(0, h)
      for (let x = 0; x <= w + 24; x += 24) ctx.lineTo(x, base + Math.sin(x / (150 + i * 40) + t * (0.16 + i * 0.05) + v) * 26)
      ctx.lineTo(w, h); ctx.closePath(); ctx.fill()
    }
    return
  }

  if (family === 'd') {
    // Wind-blown sand and dust sheets close to the ground, with haze above.
    const tint = biome === 'mesa' || biome === 'canyon' ? [222, 158, 112] : biome === 'cratered' ? [186, 182, 172] : [228, 190, 134]
    const c = tint.join(',')
    const grad = ctx.createLinearGradient(0, h * 0.55, 0, h)
    grad.addColorStop(0, `rgba(${c},0)`); grad.addColorStop(1, `rgba(${c},${alpha(0.09)})`)
    ctx.fillStyle = grad; ctx.fillRect(0, h * 0.55, w, h * 0.45)
    ctx.lineCap = 'round'
    for (const p of state.particles) {
      const gust = 0.6 + 0.4 * Math.sin(t * 0.6 + p.phase)
      p.x += (70 + p.speed * 120) * gust * dt; p.y += Math.sin(t * 1.1 + p.phase * 2) * 14 * dt + 6 * dt
      push(p, 0, p.x - px, p.y - py)
      if (p.x > w + 40) { p.x = -40; p.y = h * (0.5 + Math.random() * 0.5) }
      if (p.y > h + 10) p.y = h * 0.45; if (p.y < 0) p.y = h * 0.7
      const len = 10 + p.speed * 26
      ctx.strokeStyle = `rgba(${c},${alpha(0.1 + p.size * 0.05)})`; ctx.lineWidth = 1 + p.size * 0.25
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - len, p.y - len * 0.08 + Math.sin(t + p.phase) * 2); ctx.stroke()
    }
    return
  }

  if (family === 'l') {
    // Pollen by day, fireflies at night, and a few drifting leaves on forest worlds.
    const forest = biome === 'forest'
    for (const p of state.particles) {
      p.y += (forest ? 14 + p.speed * 14 : 10 + p.speed * 12) * dt
      p.x += (Math.sin(t * 0.8 + p.phase) * 22 + 10) * dt
      push(p, 0, p.x - px, p.y - py)
      if (p.y > h + 16) { p.y = -16; p.x = Math.random() * w }
      if (p.x < -16) p.x = w + 12; if (p.x > w + 16) p.x = -12
      const glow = 0.35 + 0.65 * Math.pow(Math.abs(Math.sin(t * (0.7 + p.speed * 0.5) + p.phase * 2)), 3)
      const firefly = Math.sin(p.phase * 5.1) > 0.45
      ctx.fillStyle = firefly ? `rgba(205,250,170,${alpha(glow * 0.55)})` : `rgba(255,240,196,${alpha(0.22 + p.size * 0.07)})`
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (firefly ? 1.0 : 0.8), 0, 6.283); ctx.fill()
      if (forest && p.phase > 5.4) {
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.phase + Math.sin(t * 0.9 + p.phase) * 0.7 + t * 0.15)
        ctx.fillStyle = `rgba(${['198,120,60', '176,98,52', '214,150,70'][Math.floor(p.phase * 10) % 3]},0.62)`
        ctx.beginPath(); ctx.ellipse(0, 0, 5 + p.size, 2.4 + p.size * 0.4, 0, 0, 6.283); ctx.fill(); ctx.restore()
      }
    }
    return
  }

  if (family === 'w') {
    if (kind === 'data') {
      // Optical-fibre world: light pulses racing along faint horizontal filaments.
      for (const p of state.particles.slice(0, Math.max(8, Math.floor(state.particles.length / 3)))) {
        const lane = Math.floor(p.phase * 6) / 6
        const y = h * (0.12 + lane * 0.76)
        p.x += (260 + p.speed * 420) * dt
        if (p.x > w + 80) { p.x = -80; p.y = h * (0.12 + Math.floor(Math.random() * 6) / 6 * 0.76) }
        const g = ctx.createLinearGradient(p.x - 70, 0, p.x, 0)
        g.addColorStop(0, 'rgba(120,225,255,0)'); g.addColorStop(1, `rgba(140,232,255,${alpha(0.35 + p.size * 0.1)})`)
        ctx.strokeStyle = g; ctx.lineWidth = 1.2
        ctx.beginPath(); ctx.moveTo(p.x - 70, y); ctx.lineTo(p.x, y); ctx.stroke()
      }
      return
    }
    // Gas giants: long curved jet-stream cloud streaks drawn in perspective bands.
    for (let i = 0; i < 6; i++) {
      const y0 = h * (0.1 + i * 0.15)
      const grad = ctx.createLinearGradient(0, 0, w, 0)
      grad.addColorStop(0, 'rgba(214,226,245,0)'); grad.addColorStop(0.5, `rgba(214,226,245,${alpha(0.05 + (i % 2) * 0.025)})`); grad.addColorStop(1, 'rgba(214,226,245,0)')
      ctx.strokeStyle = grad; ctx.lineWidth = 1 + (i % 3)
      ctx.beginPath()
      for (let x = 0; x <= w + 24; x += 24) {
        const pull = recent ? Math.max(0, 1 - Math.abs(x - px) / 220) * Math.min(py * 0.05, 22) : 0
        ctx.lineTo(x, y0 + Math.sin(x / (210 + i * 40) + t * (0.3 + i * 0.04) + v * 0.2 + i) * (12 + (i % 3) * 5) + pull)
      }
      ctx.stroke()
    }
    return
  }

  if (family === 'b') {
    if (kind === 'data') {
      // Server world: a soft vertical scan column reading rows of cells.
      const x = ((t * (26 + (v % 18)) + v * 37) % (w + 200)) - 100
      const grad = ctx.createLinearGradient(x - 80, 0, x + 80, 0)
      grad.addColorStop(0, 'rgba(110,200,255,0)'); grad.addColorStop(0.5, 'rgba(110,200,255,0.11)'); grad.addColorStop(1, 'rgba(110,200,255,0)')
      ctx.fillStyle = grad; ctx.fillRect(x - 80, 0, 160, h)
      return
    }
    // Glass and prism worlds: refracted light sweeps in slanted shafts with a faint spectral fringe.
    for (let i = 0; i < 2; i++) {
      const x = ((t * (18 + (v % 14)) * (i ? -1 : 1) + i * 900 + v * 53) % (w + 320)) - 160
      const g = ctx.createLinearGradient(x - 120, 0, x + 120, 0)
      g.addColorStop(0, 'rgba(190,225,255,0)'); g.addColorStop(0.45, 'rgba(190,225,255,0.08)'); g.addColorStop(0.55, 'rgba(230,205,255,0.07)'); g.addColorStop(1, 'rgba(190,225,255,0)')
      ctx.save(); ctx.transform(1, 0, -0.28, 1, 0, 0); ctx.fillStyle = g; ctx.fillRect(x - 120, -40, 240, h + 80); ctx.restore()
    }
    return
  }

  if (family === 'p') {
    if (kind === 'data') {
      // Circuit world: data motes rising from active traces and drifting away.
      for (const p of state.particles) {
        p.y -= (10 + p.speed * 16) * dt; p.x += Math.sin(t * 0.9 + p.phase) * 10 * dt
        if (p.y < -8) { p.y = h + 8; p.x = Math.random() * w }
        const blink = 0.4 + 0.6 * Math.abs(Math.sin(t * (1.1 + p.speed) + p.phase * 2))
        ctx.fillStyle = `rgba(120,225,255,${alpha(blink * 0.4)})`
        ctx.fillRect(p.x, p.y, 1.6 + p.size * 0.5, 1.6 + p.size * 0.5)
      }
      return
    }
    // Lava, volcanic-arc and forge worlds: glowing embers rising, ash flakes falling and heat shimmer.
    ctx.save(); ctx.globalCompositeOperation = 'lighter'
    for (const p of state.particles) {
      const rise = Math.sin(p.phase * 3.1) > -0.25
      const flicker = 0.65 + 0.35 * Math.sin(t * (5 + p.speed * 4) + p.phase * 3)
      if (rise) {
        p.y -= (16 + p.speed * 30) * dt; p.x += (Math.sin(t * 0.9 + p.phase) * 16 + 8) * dt
        if (p.y < -10) { p.y = h + 10; p.x = Math.random() * w }
        const r = 0.8 + p.size * 0.55
        const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r * 3.2)
        g.addColorStop(0, `rgba(255,214,150,${alpha(0.85 * flicker)})`); g.addColorStop(0.35, `rgba(255,132,50,${alpha(0.5 * flicker)})`); g.addColorStop(1, 'rgba(255,90,20,0)')
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, r * 3.2, 0, 6.283); ctx.fill()
      } else {
        p.y += (22 + p.speed * 26) * dt; p.x += (Math.sin(t * 0.5 + p.phase) * 14 - 6) * dt
        if (p.y > h + 10) { p.y = -10; p.x = Math.random() * w }
        ctx.fillStyle = `rgba(120,112,108,${alpha(0.22 + p.size * 0.05)})`
        ctx.beginPath(); ctx.ellipse(p.x, p.y, 1.6 + p.size * 0.5, 0.9 + p.size * 0.3, p.phase + t * 0.4, 0, 6.283); ctx.fill()
      }
    }
    ctx.restore()
    // Heat shimmer: thin warm waves low in the view over molten worlds.
    const shimmer = ctx.createLinearGradient(0, h * 0.62, 0, h)
    shimmer.addColorStop(0, 'rgba(255,140,60,0)'); shimmer.addColorStop(1, 'rgba(255,140,60,0.06)')
    ctx.fillStyle = shimmer
    ctx.beginPath(); ctx.moveTo(0, h)
    for (let x = 0; x <= w + 20; x += 20) ctx.lineTo(x, h * 0.72 + Math.sin(x / 60 + t * 2.2) * 6 + Math.sin(x / 23 - t * 3.1) * 3)
    ctx.lineTo(w, h); ctx.closePath(); ctx.fill()
    return
  }

  if (family === 'o') {
    // Ringed giant: fine ice grains falling slowly out of the ring plane at a slant.
    for (const p of state.particles) {
      p.y += (12 + p.speed * 14) * dt; p.x -= (8 + p.speed * 10) * dt
      if (p.y > h + 6) { p.y = -6; p.x = Math.random() * w * 1.2 }
      if (p.x < -6) p.x = w + 6
      ctx.fillStyle = `rgba(240,234,220,${alpha(0.14 + p.size * 0.08)})`
      ctx.beginPath(); ctx.arc(p.x, p.y, 0.8 + p.size * 0.4, 0, 6.283); ctx.fill()
    }
  }
}

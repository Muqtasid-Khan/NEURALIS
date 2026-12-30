import type { Tier } from '../../state/tierPolicy'
import { weatherSpec } from './weather'

/**
 * 3D hero weather — pure plan and simulation.
 *
 * The full-screen 2D overlay in `PlanetAtmosphere` paints weather across the viewport. The hero
 * canvas needs weather that lives in the same 3D space as the planet: particles at real depth that
 * pass in front of and behind the sphere, perspective-scaled by distance, and lightning or lava
 * light that actually illuminates the planet shader (`uFlash` / `uFlashColor`).
 *
 * Only the families that read as volumetric phenomena are rendered here; aurora, pollen/fireflies,
 * gas-giant jet streams, prism refractions, data pulses and ring dust keep their existing overlay
 * identities (they are screen-space light effects, not falling or rising matter).
 */
export type HeroWeatherMode = 'rain' | 'storm' | 'snow' | 'diamond' | 'dust' | 'embers' | 'fog'

export interface HeroWeatherPlan {
  mode: HeroWeatherMode
  planetId: string
  family: string
  biome: string
  /** Particle budget for this device/tier. */
  count: number
  lightning: boolean
  /** 0..1 strength of the translucent haze shell (visibility reduction). */
  haze: number
  /** 0..1 lateral wind strength. */
  wind: number
  /** RGB 0..255 for dust, ash, fog and ember tint. */
  tint: [number, number, number]
  /** Hex colour of lightning flashes / lava heat glow. */
  flash: string
  label: string
  seed: number
}

/** Particle budget multiplier by graphics tier. */
export const HERO_WEATHER_TIER: Record<Tier, number> = { high: 1, balanced: 0.65, light: 0.35 }
/** Mobile / coarse-pointer multiplier on top of the tier. */
export const HERO_WEATHER_COARSE = 0.65
const BASE_COUNT: Record<HeroWeatherMode, number> = { rain: 200, storm: 260, snow: 230, diamond: 140, dust: 190, embers: 160, fog: 110 }

const DUST_TINT: Record<string, [number, number, number]> = {
  dunes: [228, 190, 134], mesa: [222, 158, 112], canyon: [206, 142, 100], cratered: [186, 182, 172],
}

export function hashId(id: string): number {
  let h = 2166136261
  for (let i = 0; i < id.length; i++) { h ^= id.charCodeAt(i); h = Math.imul(h, 16777619) }
  return h >>> 0
}

/** Small deterministic LCG so tests and first paint use the same sequence for a planet. */
export function seeded(seed: number): () => number {
  let s = seed >>> 0
  return () => { s = (Math.imul(1664525, s) + 1013904223) >>> 0; return s / 4294967296 }
}

/** Decide whether the hero gets 3D weather for this planet and how much. */
export function heroWeatherPlan(planetId: string, tier: Tier, coarse: boolean, reduced: boolean): HeroWeatherPlan | null {
  if (reduced) return null
  const spec = weatherSpec(planetId)
  if (!spec) return null
  const { family, kind, biome } = spec
  let mode: HeroWeatherMode | null = null
  if (family === 'r') mode = kind === 'storm' ? 'storm' : 'rain'
  else if (family === 's') mode = kind === 'crystal' ? 'diamond' : 'snow'
  else if (family === 'd') mode = 'dust'
  else if (family === 'p') mode = kind === 'data' ? null : 'embers'
  else if (family === 'm') mode = 'fog'
  if (!mode) return null
  const count = Math.max(18, Math.round(BASE_COUNT[mode] * HERO_WEATHER_TIER[tier] * (coarse ? HERO_WEATHER_COARSE : 1)))
  const haze = mode === 'dust' ? 0.55 : mode === 'fog' ? 0.5 : mode === 'embers' ? 0.28 : mode === 'storm' ? 0.24 : mode === 'snow' ? 0.16 : mode === 'rain' ? 0.12 : 0.08
  const wind = mode === 'dust' ? 1.35 : mode === 'snow' ? (kind === 'ice' ? 1 : 0.65) : mode === 'storm' ? 0.45 : mode === 'rain' ? 0.2 : mode === 'fog' ? 0.25 : 0.1
  const tint: [number, number, number] = mode === 'dust' ? (DUST_TINT[biome] ?? [228, 190, 134])
    : mode === 'embers' ? [255, 160, 80] : mode === 'fog' ? [200, 220, 238] : mode === 'storm' ? [190, 210, 235] : [225, 238, 255]
  const flash = mode === 'embers' ? '#ff8a3c' : mode === 'storm' ? '#b9d2ff' : mode === 'rain' ? '#a9c9ee' : '#ffffff'
  return { mode, planetId, family, biome, count, lightning: mode === 'storm', haze, wind, tint, flash, label: spec.label, seed: hashId(planetId) }
}

export const BURST_MAX = 56
const TAU = Math.PI * 2
const BOX = 2.55
const TOP = 2.05

export interface WeatherSim {
  plan: HeroWeatherPlan
  /** true for rain, storm and dust: `pos` holds 6 floats per particle (head xyz, tail xyz). */
  streak: boolean
  count: number
  pos: Float32Array
  vel: Float32Array
  phase: Float32Array
  size: Float32Array
  /** 0 = primary particle, 1 = ash (embers mode). */
  kind: Float32Array
  burstPos: Float32Array
  burstVel: Float32Array
  burstLife: Float32Array
  burstSize: Float32Array
  burstSeed: Float32Array
  time: number
  flash: number
  flashPos: [number, number, number]
  nextFlash: number
  nextEruption: number
  /** 0..1 heat pulse after an eruption (embers). */
  heat: number
  /** 0..1 light value written to the planet/cloud/halo `uFlash` uniforms. */
  glow: number
  rand: () => number
}

function shellPoint(rand: () => number, minR = 1.08, maxR = 2.35): [number, number, number] {
  for (let k = 0; k < 24; k++) {
    const x = (rand() * 2 - 1) * maxR, y = (rand() * 2 - 1) * 1.95, z = (rand() * 2 - 1) * maxR
    const r = Math.hypot(x, y, z)
    if (r >= minR && r <= maxR) return [x, y, z]
  }
  return [maxR, 0, 0]
}

export function createSim(plan: HeroWeatherPlan): WeatherSim {
  const rand = seeded(plan.seed ^ 0x9e3779b9)
  const streak = plan.mode === 'rain' || plan.mode === 'storm' || plan.mode === 'dust'
  const count = plan.count
  const pos = new Float32Array(count * (streak ? 6 : 3))
  const vel = new Float32Array(count * 3), phase = new Float32Array(count), size = new Float32Array(count), kind = new Float32Array(count)
  for (let i = 0; i < count; i++) {
    const p = shellPoint(rand)
    pos.set(p, i * (streak ? 6 : 3))
    if (streak) pos.set(p, i * 6 + 3)
    phase[i] = rand()
    kind[i] = plan.mode === 'embers' && rand() < 0.45 ? 1 : 0
    const base = plan.mode === 'snow' ? 0.075 : plan.mode === 'diamond' ? 0.07 : plan.mode === 'embers' ? 0.085 : plan.mode === 'fog' ? 0.06 : 0.1
    size[i] = base * (0.55 + rand() * 0.9)
  }
  const burstPos = new Float32Array(BURST_MAX * 3), burstVel = new Float32Array(BURST_MAX * 3), burstLife = new Float32Array(BURST_MAX), burstSize = new Float32Array(BURST_MAX), burstSeed = new Float32Array(BURST_MAX)
  for (let b = 0; b < BURST_MAX; b++) { burstPos[b * 3 + 1] = 50; burstSize[b] = 0.1 + rand() * 0.09; burstSeed[b] = rand() }
  return {
    plan, streak, count, pos, vel, phase, size, kind, burstPos, burstVel, burstLife, burstSize, burstSeed,
    time: 0, flash: 0, flashPos: [2.2, 0.8, 1.4], nextFlash: 1.6 + 2.4 * rand(), nextEruption: 1.2 + 2 * rand(), heat: 0, glow: 0, rand,
  }
}

function wrap(p: Float32Array, i: number, stride: number, rand: () => number, top: boolean) {
  const x = p[i * stride], y = p[i * stride + 1], z = p[i * stride + 2]
  if (top ? y > TOP : y < -TOP) {
    p[i * stride + 1] = top ? -TOP : TOP
    p[i * stride] = (rand() * 2 - 1) * 2.2
    p[i * stride + 2] = (rand() * 2 - 1) * 2.2
  } else if (x > BOX) p[i * stride] = -BOX
  else if (x < -BOX) p[i * stride] = BOX
  if (z > BOX) p[i * stride + 2] = -BOX
  else if (z < -BOX) p[i * stride + 2] = BOX
}

/** Advance the simulation by dt seconds. Pure with respect to the plan; deterministic for a given seed and dt sequence. */
export function stepSim(s: WeatherSim, dt: number) {
  const step = Math.max(0, Math.min(dt, 0.05))
  if (!step) return
  s.time += step
  const { plan, count, pos, phase, kind } = s, t = s.time, wind = plan.wind

  if (plan.mode === 'rain' || plan.mode === 'storm') {
    const storm = plan.mode === 'storm', slant = storm ? 0.42 : 0.18
    for (let i = 0; i < count; i++) {
      const speed = (storm ? 3.2 + 2.4 * phase[i] : 2.0 + 1.6 * phase[i]) * (0.9 + (plan.seed % 7) * 0.03)
      let x = pos[i * 6] - speed * slant * step, y = pos[i * 6 + 1] - speed * step, z = pos[i * 6 + 2] + Math.sin(t * 0.7 + phase[i] * 9) * 0.14 * step
      if (y < -TOP) { y = TOP; x = (s.rand() * 2 - 1) * 2.2; z = (s.rand() * 2 - 1) * 2.2 }
      if (x < -BOX) x = BOX; else if (x > BOX) x = -BOX
      if (z > BOX) z = -BOX; else if (z < -BOX) z = BOX
      const len = storm ? 0.09 : 0.07
      pos[i * 6] = x; pos[i * 6 + 1] = y; pos[i * 6 + 2] = z
      pos[i * 6 + 3] = x + speed * slant * len; pos[i * 6 + 4] = y + speed * len; pos[i * 6 + 5] = z
    }
  } else if (plan.mode === 'dust') {
    for (let i = 0; i < count; i++) {
      const gust = 0.7 + 0.3 * Math.sin(t * 0.9 + phase[i] * 11), vx = (1.5 + 1.6 * phase[i]) * gust * wind
      let x = pos[i * 6] + vx * step, y = pos[i * 6 + 1] + Math.sin(t * 1.4 + phase[i] * 13) * 0.3 * step + 0.05 * step, z = pos[i * 6 + 2] + Math.sin(t * 0.8 + phase[i] * 7) * 0.35 * step
      if (x > BOX) { x = -BOX; y = (s.rand() * 2 - 1) * 1.8; z = (s.rand() * 2 - 1) * 2.2 }
      if (y > 1.9) y = 1.9; else if (y < -1.9) y = -1.9
      if (z > BOX) z = -BOX; else if (z < -BOX) z = BOX
      const len = 0.055 + 0.05 * phase[i]
      pos[i * 6] = x; pos[i * 6 + 1] = y; pos[i * 6 + 2] = z
      pos[i * 6 + 3] = x - vx * len; pos[i * 6 + 4] = y - 0.02; pos[i * 6 + 5] = z
    }
  } else if (plan.mode === 'snow') {
    const cold = plan.biome === 'glacier' || plan.biome === 'snowball' || plan.biome === 'tundra' || plan.biome === 'ice-aurora'
    for (let i = 0; i < count; i++) {
      const p = phase[i], fall = (0.28 + 0.22 * p) * (cold ? 1.3 : 0.85)
      let x = pos[i * 3] + (0.35 * wind * (0.6 + 0.4 * Math.sin(t * 0.9 + p * 5)) + Math.sin(t * 1.3 + p * 7) * 0.18) * step
      let y = pos[i * 3 + 1] - fall * step, z = pos[i * 3 + 2] + Math.cos(t * 1.1 + p * 9) * 0.16 * step
      if (y < -TOP) { y = TOP; x = (s.rand() * 2 - 1) * 2.2; z = (s.rand() * 2 - 1) * 2.2 }
      if (x > BOX) x = -BOX; else if (x < -BOX) x = BOX
      if (z > BOX) z = -BOX; else if (z < -BOX) z = BOX
      pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z
    }
  } else if (plan.mode === 'diamond') {
    for (let i = 0; i < count; i++) {
      const p = phase[i]
      let x = pos[i * 3] + (Math.sin(t * 0.5 + p * 5) * 0.1 + 0.04) * step, y = pos[i * 3 + 1] - (0.06 + 0.07 * p) * step, z = pos[i * 3 + 2] + Math.cos(t * 0.6 + p * 7) * 0.1 * step
      if (y < -TOP) { y = TOP; x = (s.rand() * 2 - 1) * 2.2; z = (s.rand() * 2 - 1) * 2.2 }
      if (x > BOX) x = -BOX; else if (x < -BOX) x = BOX
      if (z > BOX) z = -BOX; else if (z < -BOX) z = BOX
      pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z
    }
  } else if (plan.mode === 'fog') {
    for (let i = 0; i < count; i++) {
      const p = phase[i]
      let x = pos[i * 3] + (0.08 + 0.12 * wind + Math.sin(t * 0.4 + p * 5) * 0.06) * step, y = pos[i * 3 + 1] - (0.04 + 0.08 * p) * step, z = pos[i * 3 + 2] + Math.cos(t * 0.35 + p * 7) * 0.08 * step
      if (y < -TOP) { y = TOP; x = (s.rand() * 2 - 1) * 2.2; z = (s.rand() * 2 - 1) * 2.2 }
      if (x > BOX) x = -BOX; else if (x < -BOX) x = BOX
      if (z > BOX) z = -BOX; else if (z < -BOX) z = BOX
      pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z
    }
  } else if (plan.mode === 'embers') {
    for (let i = 0; i < count; i++) {
      const p = phase[i]
      if (kind[i] < 0.5) {
        let x = pos[i * 3] + (Math.sin(t * 1.1 + p * 17) * 0.26 + 0.1 * wind) * step, y = pos[i * 3 + 1] + (0.34 + 0.46 * p) * step, z = pos[i * 3 + 2] + Math.cos(t * 0.9 + p * 13) * 0.24 * step
        if (y > TOP) { y = -TOP; x = (s.rand() * 2 - 1) * 2.2; z = (s.rand() * 2 - 1) * 2.2 }
        if (x > BOX) x = -BOX; else if (x < -BOX) x = BOX
        if (z > BOX) z = -BOX; else if (z < -BOX) z = BOX
        pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z
      } else {
        let x = pos[i * 3] + (Math.sin(t * 0.7 + p * 11) * 0.28 - 0.08) * step, y = pos[i * 3 + 1] - (0.2 + 0.24 * p) * step, z = pos[i * 3 + 2] + Math.cos(t * 0.6 + p * 5) * 0.2 * step
        if (y < -TOP) { y = TOP; x = (s.rand() * 2 - 1) * 2.2; z = (s.rand() * 2 - 1) * 2.2 }
        if (x > BOX) x = -BOX; else if (x < -BOX) x = BOX
        if (z > BOX) z = -BOX; else if (z < -BOX) z = BOX
        pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z
      }
    }
    // Eruptions: short-lived sparks thrown outward from a random surface point.
    if (t >= s.nextEruption) {
      let dx = s.rand() * 2 - 1, dy = s.rand() * 0.9 + 0.1, dz = s.rand() * 2 - 1
      const dl = Math.hypot(dx, dy, dz) || 1; dx /= dl; dy /= dl; dz /= dl
      const n = Math.min(BURST_MAX, Math.max(8, Math.round(count * 0.16)))
      for (let b = 0; b < n; b++) {
        const sp = 0.5 + 0.95 * s.rand()
        s.burstPos[b * 3] = dx * 1.04; s.burstPos[b * 3 + 1] = dy * 1.04; s.burstPos[b * 3 + 2] = dz * 1.04
        s.burstVel[b * 3] = dx * sp + (s.rand() - 0.5) * 0.35
        s.burstVel[b * 3 + 1] = dy * sp + 0.35 + 0.5 * s.rand()
        s.burstVel[b * 3 + 2] = dz * sp + (s.rand() - 0.5) * 0.35
        s.burstLife[b] = 0.85 + 0.65 * s.rand()
      }
      s.nextEruption = t + 2.4 + 3.0 * s.rand()
      s.heat = 1
    }
    for (let b = 0; b < BURST_MAX; b++) {
      if (s.burstLife[b] <= 0) { s.burstPos[b * 3 + 1] = 50; continue }
      s.burstLife[b] -= step
      if (s.burstLife[b] <= 0) { s.burstLife[b] = 0; s.burstPos[b * 3 + 1] = 50; continue }
      s.burstVel[b * 3 + 1] -= 1.15 * step
      s.burstPos[b * 3] += s.burstVel[b * 3] * step
      s.burstPos[b * 3 + 1] += s.burstVel[b * 3 + 1] * step
      s.burstPos[b * 3 + 2] += s.burstVel[b * 3 + 2] * step
    }
    s.heat = Math.max(0, s.heat - step * 1.5)
  }

  if (plan.mode === 'storm') {
    // Decay first so a fresh strike starts at full intensity and fades on later steps.
    s.flash = Math.max(0, s.flash - step * 3.4)
    s.nextFlash -= step
    if (s.nextFlash <= 0) {
      s.flash = 1
      s.nextFlash = 2.6 + 4.6 * s.rand()
      const a = s.rand() * TAU, y = (s.rand() * 2 - 1) * 0.7, r = Math.sqrt(Math.max(0, 1 - y * y)) * 2.1
      s.flashPos = [Math.cos(a) * r, y * 2.1, Math.sin(a) * r]
    }
  }

  s.glow = plan.mode === 'storm' ? s.flash : plan.mode === 'embers' ? Math.min(1, 0.16 + 0.07 * Math.sin(t * 3.1) + 0.62 * s.heat) : 0
}

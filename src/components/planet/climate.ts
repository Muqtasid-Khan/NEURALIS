import type { BiomeId, PlanetKind } from '../../data/biomes'

/**
 * Illustrative one-dimensional energy-balance climate model for the World & Atmosphere
 * section. It is a teaching parameterisation (not a GCM): absorbed stellar flux and
 * greenhouse warming set a mean surface temperature, a rotation-dependent latitudinal
 * contrast sets the pole-to-equator gradient, and the ice line and circulation cells are
 * derived from those two quantities.
 */
export interface ClimateParams { flux: number; albedo: number; greenhouse: number; rotation: number; internal: number }
export interface ClimateBand { lat0: number; lat1: number; temp: number; zone: WindZone }
export type WindZone = 'polar easterlies' | 'westerlies' | 'trades' | 'equatorial' | 'single cell'
export interface ClimateResult {
  tEff: number
  tSurface: number
  tEquator: number
  tPole: number
  contrast: number
  ice: { state: 'none' | 'partial' | 'global'; lat: number | null }
  cells: 1 | 3
  hadley: number
  wind: number
  bands: ClimateBand[]
}

export const CLIMATE_DEFAULTS: Record<PlanetKind, ClimateParams> = {
  terran: { flux: 1, albedo: 0.3, greenhouse: 33, rotation: 24, internal: 0.1 },
  lava: { flux: 1.4, albedo: 0.1, greenhouse: 25, rotation: 20, internal: 20 },
  ice: { flux: 1.05, albedo: 0.45, greenhouse: 9, rotation: 30, internal: 1 },
  desert: { flux: 1.1, albedo: 0.35, greenhouse: 12, rotation: 26, internal: 1 },
  gas: { flux: 0.05, albedo: 0.5, greenhouse: 0, rotation: 10, internal: 70 },
  rocky: { flux: 0.9, albedo: 0.2, greenhouse: 3, rotation: 28, internal: 3 },
  storm: { flux: 1, albedo: 0.45, greenhouse: 20, rotation: 14, internal: 5 },
  crystal: { flux: 0.7, albedo: 0.25, greenhouse: 6, rotation: 22, internal: 1 },
  aurora: { flux: 1, albedo: 0.35, greenhouse: 14, rotation: 26, internal: 1 },
  forge: { flux: 1.2, albedo: 0.12, greenhouse: 18, rotation: 18, internal: 35 },
  data: { flux: 1, albedo: 0.15, greenhouse: 10, rotation: 12, internal: 4 },
}

export const KIND_LABEL: Record<PlanetKind, string> = {
  rocky: 'Rocky world', terran: 'Ocean & land world', gas: 'Gas giant', ice: 'Ice world', lava: 'Lava world',
  desert: 'Desert world', crystal: 'Crystal world', storm: 'Storm world', aurora: 'Auroral world', forge: 'Forge world', data: 'Data world',
}

/** Biome-specific deviations from the kind defaults (e.g. a snowball is colder than a glacier). */
const BIOME_TWEAK: Partial<Record<BiomeId, Partial<ClimateParams>>> = {
  'snowball': { flux: 0.85, albedo: 0.6, greenhouse: 4 },
  'cryo': { flux: 0.7, albedo: 0.5, greenhouse: 2, internal: 8 },
  'hot-jupiter': { flux: 0.12, internal: 120 },
  'ice-giant': { flux: 0.03, internal: 55 },
  'banded': { flux: 0.05, internal: 70 },
  'ringed': { flux: 0.04, internal: 60 },
  'magma': { flux: 1.6, internal: 60, greenhouse: 30 },
  'volcanic-arc': { flux: 1.2, internal: 18, greenhouse: 28 },
  'ocean': { albedo: 0.24, greenhouse: 34 },
  'forest': { albedo: 0.26, greenhouse: 33 },
  'savanna': { albedo: 0.32, greenhouse: 30 },
  'tundra': { albedo: 0.42, greenhouse: 14 },
  'ice-aurora': { flux: 0.9, albedo: 0.5, greenhouse: 6 },
  'sea-aurora': { flux: 1.1, albedo: 0.28, greenhouse: 18 },
}

export function climateDefaults(kind: PlanetKind, biome?: BiomeId | null): ClimateParams {
  const base = CLIMATE_DEFAULTS[kind]
  return { ...base, ...(biome ? BIOME_TWEAK[biome] ?? {} : {}) }
}

export const clampP = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))

export function climateModel(p: ClimateParams): ClimateResult {
  const flux = Math.max(0.01, p.flux), albedo = clampP(p.albedo, 0, 0.9), gh = Math.max(0, p.greenhouse), rot = Math.max(1, p.rotation), internal = Math.max(0, p.internal)
  const tEff = 278.5 * flux ** 0.25 * (1 - albedo) ** 0.25
  const tSurface = tEff + gh + internal
  const contrast = (70 * (rot / 24) ** 0.22) / (1 + gh / 45)
  const tEquator = tSurface + contrast / 3
  const tPole = tSurface - (2 * contrast) / 3
  const cells: 1 | 3 = rot >= 120 ? 1 : 3
  const hadley = clampP(30 * (rot / 24) ** 0.3, 18, 60)
  const wind = clampP(2 + 16 * Math.sqrt(24 / rot) * (tSurface / 288), 0.5, 150)
  const ratio = contrast > 0 ? (tEquator - 273.15) / contrast : 0
  const ice: ClimateResult['ice'] = ratio <= 0 ? { state: 'global', lat: null } : ratio >= 1 ? { state: 'none', lat: null } : { state: 'partial', lat: (Math.asin(Math.sqrt(ratio)) * 180) / Math.PI }
  const zoneFor = (lat: number): WindZone => {
    if (cells === 1) return 'single cell'
    const a = Math.abs(lat)
    if (a < 8) return 'equatorial'
    if (a < hadley) return 'trades'
    if (a < 60) return 'westerlies'
    return 'polar easterlies'
  }
  const bands: ClimateBand[] = []
  for (let lat = -90; lat < 90; lat += 10) {
    const mid = lat + 5, s = Math.sin((mid * Math.PI) / 180)
    bands.push({ lat0: lat, lat1: lat + 10, temp: tSurface - contrast * (s * s - 1 / 3), zone: zoneFor(mid) })
  }
  return { tEff, tSurface, tEquator, tPole, contrast, ice, cells, hadley, wind, bands }
}

export const kelvinToC = (k: number) => k - 273.15

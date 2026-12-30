import * as THREE from 'three'
import { NOISE_GLSL } from './cosmos'
import { environmentFor, type PlanetKind } from './environments'
import { BIOMES, type BiomeId } from '../data/biomes'

export type { PlanetKind } from './environments'

/** Physical identities. Each is a different surface model in the shader, not a recoloured sphere. */
const KIND_ID: Record<PlanetKind, number> = {
  rocky: 0, terran: 1, gas: 2, ice: 3, lava: 4, desert: 5,
  crystal: 6, storm: 7, aurora: 8, forge: 9, data: 10,
}
const SEQUENCE: PlanetKind[] = ['terran', 'gas', 'rocky', 'ice', 'desert', 'lava', 'crystal', 'storm', 'aurora', 'forge', 'data']
const hashId = (id: string) => { let h = 2166136261; for (let i = 0; i < id.length; i++) { h ^= id.charCodeAt(i); h = Math.imul(h, 16777619) } return h >>> 0 }
export interface PlanetVisual {
  kind: PlanetKind; biome: number; biomeId: BiomeId; variant: number; seed: number; shape: number; spin: number;
  axis: 0 | 1 | 2; wobble: number; wobbleRate: number; phase: number;
  ringed: boolean; ringTilt: number; tilt: number;
  weather: import('../data/planetAtmospheres').AtmosphereFamily; weatherLabel: string; weatherIndex: number;
}
/** Stable identity from the planet ID: no two course planets share the same seed or animation signature. */
export function visualFor(id: string, galaxyIndex: number, index: number): PlanetVisual {
  const h = hashId(id), mix = (h ^ Math.imul(galaxyIndex + 1, 0x9e3779b1) ^ Math.imul(index + 17, 0x85ebca6b)) >>> 0
  const unit = (n: number) => ((mix >>> (n % 24)) ^ Math.imul(mix, n + 31)) >>> 0
  const signed = (n: number) => (unit(n) / 0xffffffff) * 2 - 1
  const env = environmentFor(id, galaxyIndex, index)
  return {
    // Shader noise coordinates must stay small: a seed in the tens keeps fbm and cell hashes precise on every GPU.
    kind: env.kind, biome: env.biomeIndex, biomeId: env.biome, variant: mix, seed: ((mix % 100000) / 100000) * 37,
    shape: unit(3) % 8, spin: signed(5) * (0.09 + (unit(7) % 100) / 520),
    axis: (unit(11) % 3) as 0 | 1 | 2, wobble: 0.008 + (unit(13) % 30) / 1000,
    wobbleRate: 0.25 + (unit(17) % 100) / 45, phase: (unit(19) % 6283) / 1000,
    ringed: hasRing(env.kind, unit(23) % 100), ringTilt: signed(29) * 0.7,
    tilt: signed(31) * 0.75,
    weather: env.weather, weatherLabel: env.weatherLabel, weatherIndex: env.weatherIndex,
  }
}
export const kindFor = (galaxyIndex: number, i: number, id?: string): PlanetKind => id ? visualFor(id, galaxyIndex, i).kind : SEQUENCE[(i + galaxyIndex * 3) % SEQUENCE.length]
export const SIZE_FACTOR: Record<PlanetKind, number> = {
  gas: 1.32, terran: 1.0, rocky: 0.8, ice: 0.92, lava: 0.84, desert: 0.9,
  crystal: 0.95, storm: 1.25, aurora: 0.98, forge: 0.88, data: 0.96,
}

interface Style { c1: string; c2: string; c3: string; atm: string; atmK: number; bump: number; spin: number; clouds: number }
const GAS: Style[] = [
  { c1: '#b99a72', c2: '#7d6148', c3: '#e3d2b6', atm: '#e2c391', atmK: 0.42, bump: 0, spin: 0.3, clouds: 0 },
  { c1: '#6d89a8', c2: '#3c5673', c3: '#c9d8e6', atm: '#a9c8ec', atmK: 0.46, bump: 0, spin: 0.28, clouds: 0 },
  { c1: '#9c6f58', c2: '#5c3c34', c3: '#d9b79c', atm: '#dfa67c', atmK: 0.38, bump: 0, spin: 0.34, clouds: 0 },
  { c1: '#6f6a8f', c2: '#3e3a5c', c3: '#c2b9da', atm: '#b8b0e0', atmK: 0.4, bump: 0, spin: 0.26, clouds: 0 },
]
const STYLE: Record<Exclude<PlanetKind, 'gas'>, Style> = {
  rocky: { c1: '#3b3a3f', c2: '#8b8175', c3: '#c9bfae', atm: '#b9b3a6', atmK: 0.12, bump: 2.2, spin: 0.1, clouds: 0 },
  terran: { c1: '#0b2d52', c2: '#3f5b3b', c3: '#9c8a63', atm: '#6ba7e8', atmK: 0.88, bump: 0.7, spin: 0.15, clouds: 1 },
  ice: { c1: '#7fa6c4', c2: '#e8f2fa', c3: '#4d7da3', atm: '#b9d8ff', atmK: 0.42, bump: 0.8, spin: 0.12, clouds: 0 },
  lava: { c1: '#1d1716', c2: '#4a2a22', c3: '#ff5a1c', atm: '#ff7a40', atmK: 0.26, bump: 1.6, spin: 0.09, clouds: 0 },
  desert: { c1: '#b07a4f', c2: '#6e4630', c3: '#d9ae7c', atm: '#e0a070', atmK: 0.3, bump: 1.2, spin: 0.12, clouds: 0 },
  crystal: { c1: '#4a4f7a', c2: '#aeb9e6', c3: '#e6ecff', atm: '#9fb6ff', atmK: 0.52, bump: 2.6, spin: 0.08, clouds: 0 },
  storm: { c1: '#1b2f52', c2: '#3c5a7a', c3: '#9fc4e0', atm: '#7fb7ff', atmK: 0.72, bump: 0, spin: 0.3, clouds: 2 },
  aurora: { c1: '#0b1f2c', c2: '#173743', c3: '#5fd6c0', atm: '#78f2d6', atmK: 0.78, bump: 1.0, spin: 0.11, clouds: 0 },
  forge: { c1: '#1b1614', c2: '#3a2820', c3: '#ff6e26', atm: '#ff8a4a', atmK: 0.34, bump: 1.9, spin: 0.09, clouds: 0 },
  data: { c1: '#0a1a26', c2: '#123044', c3: '#5fd8ff', atm: '#6fc8ff', atmK: 0.56, bump: 0.5, spin: 0.1, clouds: 0 },
}
/**
 * Biome palettes. A biome fixes the colours that make its surface legible: blue glacier ice with
 * deep-blue crevasses, black basalt with orange rivers, red mesa strata, pale ringed gas, and so on.
 * Planets without an override keep their kind palette with a restrained hue drift.
 */
const BIOME_STYLE: Partial<Record<string, Style>> = {
  ocean: { c1: '#0a3a66', c2: '#2f6a3a', c3: '#c9b58a', atm: '#6fb0f0', atmK: 0.9, bump: 0.6, spin: 0.14, clouds: 1 },
  forest: { c1: '#0a2f4a', c2: '#1f4a2a', c3: '#7f9a5c', atm: '#6fb8e8', atmK: 0.85, bump: 0.7, spin: 0.14, clouds: 1 },
  savanna: { c1: '#123a4a', c2: '#8a7a3e', c3: '#d9b86a', atm: '#9cc8e0', atmK: 0.6, bump: 0.6, spin: 0.13, clouds: 0 },
  tundra: { c1: '#1d3442', c2: '#5a5a48', c3: '#b9b8a8', atm: '#a8c8e0', atmK: 0.45, bump: 0.8, spin: 0.11, clouds: 0 },
  'volcanic-arc': { c1: '#0b2a44', c2: '#2a2422', c3: '#ff7a3a', atm: '#c98a6a', atmK: 0.5, bump: 1.0, spin: 0.12, clouds: 0 },
  'lava-rivers': { c1: '#15100f', c2: '#3a221c', c3: '#ff6a1c', atm: '#ff7a40', atmK: 0.3, bump: 1.2, spin: 0.08, clouds: 0 },
  glacier: { c1: '#5d8fb8', c2: '#eef6fc', c3: '#2f6f9e', atm: '#cfe6ff', atmK: 0.5, bump: 0.9, spin: 0.12, clouds: 0 },
  snowball: { c1: '#9fb8cc', c2: '#f2f7fb', c3: '#3d6c94', atm: '#c4dcf4', atmK: 0.4, bump: 0.5, spin: 0.1, clouds: 0 },
  cryo: { c1: '#2a2f36', c2: '#cfe2ee', c3: '#9fd8ff', atm: '#a8d0f0', atmK: 0.3, bump: 1.0, spin: 0.1, clouds: 0 },
  dunes: { c1: '#c08a55', c2: '#7a4e34', c3: '#e8c08a', atm: '#e0a878', atmK: 0.34, bump: 1.3, spin: 0.12, clouds: 0 },
  mesa: { c1: '#a5522f', c2: '#5e2f22', c3: '#e0a26a', atm: '#dd9a6a', atmK: 0.32, bump: 1.4, spin: 0.11, clouds: 0 },
  banded: { c1: '#c9a878', c2: '#7d5a40', c3: '#f0e0c0', atm: '#e2c391', atmK: 0.42, bump: 0, spin: 0.3, clouds: 0 },
  'ice-giant': { c1: '#2f5f9e', c2: '#1c3a6e', c3: '#9fd0f0', atm: '#7fb8f0', atmK: 0.5, bump: 0, spin: 0.28, clouds: 0 },
  'hot-jupiter': { c1: '#c98a5a', c2: '#7a3f2e', c3: '#ffd9a0', atm: '#ffb680', atmK: 0.5, bump: 0, spin: 0.36, clouds: 0 },
  ringed: { c1: '#d9c08a', c2: '#9a7f58', c3: '#f5e8c8', atm: '#e8d4a8', atmK: 0.4, bump: 0, spin: 0.3, clouds: 0 },
  cratered: { c1: '#3a3a40', c2: '#8a8478', c3: '#d0c8b8', atm: '#b9b3a6', atmK: 0.1, bump: 2.4, spin: 0.1, clouds: 0 },
  canyon: { c1: '#8a3f2a', c2: '#5a2a22', c3: '#d98a5a', atm: '#d08a62', atmK: 0.24, bump: 1.8, spin: 0.1, clouds: 0 },
  cyclone: { c1: '#10284a', c2: '#2f5580', c3: '#d8e8f8', atm: '#7fb7ff', atmK: 0.72, bump: 0, spin: 0.3, clouds: 2 },
  supercell: { c1: '#141c30', c2: '#2c3c5c', c3: '#b8d0f0', atm: '#7f9fe0', atmK: 0.7, bump: 0, spin: 0.32, clouds: 2 },
  hurricane: { c1: '#0a2440', c2: '#1f4a70', c3: '#e8f2ff', atm: '#8fc0ff', atmK: 0.74, bump: 0, spin: 0.28, clouds: 2 },
  geode: { c1: '#3a3560', c2: '#b9c4f2', c3: '#eef2ff', atm: '#9fb6ff', atmK: 0.5, bump: 2.4, spin: 0.08, clouds: 0 },
  glass: { c1: '#141a24', c2: '#4a5a6e', c3: '#bfe6ff', atm: '#8fb8e0', atmK: 0.4, bump: 0.6, spin: 0.09, clouds: 0 },
  prism: { c1: '#3c2f5e', c2: '#c9b8f0', c3: '#ffffff', atm: '#b8a8ff', atmK: 0.55, bump: 1.8, spin: 0.08, clouds: 0 },
  'ice-aurora': { c1: '#1b3a4a', c2: '#cfe6f2', c3: '#5fd6c0', atm: '#78f2d6', atmK: 0.7, bump: 0.7, spin: 0.11, clouds: 0 },
  'sea-aurora': { c1: '#071a26', c2: '#12303e', c3: '#5fd6c0', atm: '#78f2d6', atmK: 0.75, bump: 0.4, spin: 0.12, clouds: 0 },
  foundry: { c1: '#1b1614', c2: '#3a2820', c3: '#ff6e26', atm: '#ff8a4a', atmK: 0.34, bump: 1.9, spin: 0.09, clouds: 0 },
  magma: { c1: '#1a1210', c2: '#4a2418', c3: '#ff7a26', atm: '#ff9a5a', atmK: 0.4, bump: 1.4, spin: 0.08, clouds: 0 },
  slag: { c1: '#17171a', c2: '#3a3330', c3: '#ff5a20', atm: '#e88a5a', atmK: 0.26, bump: 1.7, spin: 0.08, clouds: 0 },
  circuit: { c1: '#0a1a26', c2: '#123044', c3: '#5fd8ff', atm: '#6fc8ff', atmK: 0.56, bump: 0.5, spin: 0.1, clouds: 0 },
  server: { c1: '#0a141e', c2: '#16283a', c3: '#6fe0ff', atm: '#6fc8ff', atmK: 0.45, bump: 0.3, spin: 0.09, clouds: 0 },
  fibre: { c1: '#06121c', c2: '#0f2c44', c3: '#8fe8ff', atm: '#7fd0ff', atmK: 0.5, bump: 0.2, spin: 0.11, clouds: 0 },
}

export const styleFor = (kind: PlanetKind, variant: number, biome?: string): Style => {
  const base = biome && BIOME_STYLE[biome] ? BIOME_STYLE[biome]! : kind === 'gas' ? GAS[variant % GAS.length] : STYLE[kind]
  // A restrained hue drift keeps every world distinct without turning the solar system into neon marbles.
  // Emissive accents (molten orange, data cyan, aurora teal) drift the least so each world stays legible.
  const hueShift = (((variant >>> 3) % 360) / 360 - 0.5) * 0.07
  const rotate = (hex: string, offset = 0, weight = 0.4, sat = 0.9) => {
    const color = new THREE.Color(hex), hsl = { h: 0, s: 0, l: 0 }
    color.getHSL(hsl)
    color.setHSL((hsl.h + hueShift * weight + offset + 1) % 1, Math.min(0.92, Math.max(0.06, hsl.s * sat)), hsl.l)
    return '#' + color.getHexString()
  }
  return { ...base, c1: rotate(base.c1), c2: rotate(base.c2, 0.015), c3: rotate(base.c3, 0, 0.15, 0.95), atm: rotate(base.atm, 0.03, 0.35) }
}
/** Rings: gas giants usually, ice/crystal worlds sometimes, otherwise rare. */
export const hasRing = (kind: PlanetKind, n: number) => kind === 'gas' ? n % 9 < 5 : kind === 'ice' || kind === 'crystal' ? n % 4 === 0 : kind === 'aurora' ? n % 6 === 0 : n % 11 === 2

/**
 * Per-planet organic silhouette. Built once per planet, never per frame.
 * Fluid worlds (gas giants, storm worlds and aurora worlds) stay close to a true sphere: a lumpy
 * silhouette makes a gas giant read as an asteroid, so only solid worlds take the stronger shapes.
 */
export function makePlanetGeometry(radius: number, segments: number, shape: number, seed: number, kind?: PlanetKind) {
  const fluid = kind === 'gas' || kind === 'storm' || kind === 'aurora'
  const form = fluid ? 0 : shape
  const geometry = new THREE.SphereGeometry(radius, segments, Math.max(16, Math.round(segments * 0.75)))
  const position = geometry.getAttribute('position') as THREE.BufferAttribute
  const phase = (seed % 997) * 0.017
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), y = position.getY(i), z = position.getZ(i)
    const n = Math.sin(x * 13.1 + phase) * Math.sin(y * 9.7 - phase * 0.7) * Math.cos(z * 11.3 + phase * 0.4)
    const wave = Math.sin(y * 18 + phase) * Math.cos(Math.atan2(z, x) * 5 + phase)
    let sx = 1, sy = 1, sz = 1, ripple = (fluid ? 0.003 : 0.014) * n
    switch (form) {
      case 1: sy = 0.76; ripple += 0.009 * wave; break
      case 2: sy = 1.24; ripple += 0.008 * wave; break
      case 3: sx = 0.84; sz = 1.16; ripple += 0.011 * n; break
      case 4: ripple += 0.036 * Math.sin(x * 23 + y * 17 + z * 19 + phase); break
      case 5: ripple += 0.044 * Math.pow(Math.max(0, Math.sin(Math.atan2(z, x) * 6 + phase)), 2) * (0.4 + Math.abs(y)); break
      case 6: ripple += 0.032 * Math.sin(y * 28 + phase) * (0.4 + Math.abs(x * z)); break
      case 7: sx = 0.9 + 0.07 * Math.sin(phase); sz = 0.9 + 0.07 * Math.cos(phase); ripple += 0.05 * n + 0.02 * wave; break
    }
    const scale = 1 + ripple
    position.setXYZ(i, x * sx * scale, y * sy * scale, z * sz * scale)
  }
  position.needsUpdate = true
  geometry.computeVertexNormals()
  geometry.computeBoundingSphere()
  return geometry
}

const VERT = `varying vec3 vP; varying vec3 vWP; varying vec3 vWN;
void main(){ vP = normalize(position); vec4 w = modelMatrix * vec4(position, 1.0); vWP = w.xyz; vWN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }`

const FRAG = `precision highp float;
varying vec3 vP; varying vec3 vWP; varying vec3 vWN;
uniform float uKind, uBiome, uSeed, uTime, uBump, uAtm, uWeather, uFlash; uniform vec3 uC1, uC2, uC3, uSun, uAtmC, uLightPosition, uFlashColor;
${NOISE_GLSL}
vec3 bumpN(vec3 N, vec3 P, float hh, float k){
  vec3 dpx = dFdx(P), dpy = dFdy(P); float dhx = dFdx(hh), dhy = dFdy(hh);
  vec3 r1 = cross(dpy, N), r2 = cross(N, dpx); float det = dot(dpx, r1);
  vec3 g = sign(det) * (dhx * r1 + dhy * r2); return normalize(abs(det) * N - k * g);
}
// Soft round lightning flash inside randomly chosen cells (never whole grid squares).
float boltAt(float lon, float lat, float t){
  vec2 g = vec2(lon * 3.6, lat * 5.4); vec2 id = floor(g); vec2 f = fract(g) - 0.5;
  float rnd = vnoise(vec3(id, floor(t * 2.3)));
  float d = length(f * vec2(1.0, 1.35));
  return step(0.80, rnd) * smoothstep(0.3, 0.02, d) * (0.3 + 0.7 * rnd);
}
void main(){
  vec3 N = normalize(vWN), V = normalize(cameraPosition - vWP), L = normalize(uLightPosition - vWP);
  vec3 q = vP + uSeed; vec3 albedo; vec3 emis = vec3(0.0); float h = 0.0, spec = 0.0, shin = 40.0;
  float b = uBiome;
  if (uKind < 0.5) {                       // rocky: cratered, canyon or regolith
    h = fbm(q * 2.2); float rg = 1.0 - abs(fbm(q * 4.5 + 3.0) * 2.0 - 1.0);
    if (b > 0.5) {                         // canyon world: layered buttes cut by a rift system
      float lon0 = atan(vP.z, vP.x);
      float rift = 1.0 - smoothstep(0.0, 0.085, abs(vP.y * 0.9 + sin(lon0 * 2.0 + uSeed) * 0.18 + (fbm(q * 2.4) - 0.5) * 0.3));
      float strata = fbm(vec3(q.x * 2.2, q.y * 9.0, q.z * 2.2));
      albedo = mix(uC1, uC2, smoothstep(0.25, 0.75, strata));
      albedo = mix(albedo, uC3, smoothstep(0.55, 0.9, rg) * 0.5);
      albedo *= 1.0 - 0.45 * rift;
      h = h * 0.55 + strata * 0.25 - rift * 0.35; spec = 0.03;
    } else {
      float cr = smoothstep(0.58, 0.64, fbm(q * 6.5));
      h = h * 0.65 + rg * 0.3 - cr * 0.12; albedo = mix(uC1, uC2, smoothstep(0.3, 0.8, h)); albedo = mix(albedo, uC3, smoothstep(0.72, 0.95, rg) * 0.45); spec = 0.04;
    }
  } else if (uKind < 1.5) {                // terran: ocean, forest, savanna, tundra or volcanic-arc
    h = fbm(q * 2.3); float lat = abs(vP.y); float land; float iceEdge; float shelf = 0.0;
    vec3 oceanC; vec3 landA; vec3 landB; vec3 iceC = vec3(0.9, 0.93, 0.97);
    if (b < 0.5) {                         // ocean world: deep sea, turquoise shelves, island arcs
      land = smoothstep(0.60, 0.615, h); shelf = smoothstep(0.555, 0.60, h) * (1.0 - land);
      oceanC = mix(uC1 * 0.22, uC1, smoothstep(0.3, 0.56, h));
      oceanC = mix(oceanC, vec3(0.18, 0.55, 0.62), shelf * 0.6);
      landA = uC2; landB = uC3; iceEdge = 0.88;
    } else if (b < 1.5) {                  // forest world: dense canopy, rivers, small seas
      land = smoothstep(0.47, 0.485, h);
      oceanC = mix(uC1 * 0.25, uC1, smoothstep(0.2, 0.47, h));
      float biome = fbm(q * 4.0 + 5.0);
      landA = mix(uC2 * 0.75, vec3(0.12, 0.30, 0.16), smoothstep(0.3, 0.7, biome));
      landB = mix(uC2, uC3, smoothstep(0.55, 0.85, h + (fbm(q * 5.5) - 0.5) * 0.25));
      iceEdge = 0.92;
    } else if (b < 2.5) {                  // savanna world: golden grassland and green river corridors
      land = smoothstep(0.475, 0.49, h);
      oceanC = mix(uC1 * 0.3, uC1, smoothstep(0.2, 0.47, h));
      float wet = fbm(q * 3.1 + 2.0);
      landA = mix(vec3(0.62, 0.50, 0.26), uC2, smoothstep(0.35, 0.6, wet));
      landB = mix(uC3, vec3(0.34, 0.38, 0.2), smoothstep(0.5, 0.8, wet));
      iceEdge = 0.93;
    } else if (b < 3.5) {                  // tundra world: moss and rock, frost from mid-latitudes, sea ice
      land = smoothstep(0.49, 0.505, h);
      oceanC = mix(uC1 * 0.35, uC1 * 0.8, smoothstep(0.2, 0.49, h));
      landA = mix(vec3(0.36, 0.36, 0.31), uC2, smoothstep(0.3, 0.7, h));
      landB = mix(uC3, vec3(0.55, 0.56, 0.52), smoothstep(0.4, 0.8, h));
      iceEdge = 0.45;
    } else {                               // volcanic-arc world: basalt islands with glowing fissures
      land = smoothstep(0.555, 0.57, h);
      oceanC = mix(uC1 * 0.3, uC1, smoothstep(0.2, 0.55, h));
      landA = vec3(0.16, 0.14, 0.13); landB = uC2; iceEdge = 0.95;
    }
    vec3 lc = mix(landA, landB, smoothstep(0.52, 0.8, h + (fbm(q * 5.5) - 0.5) * 0.3));
    float ice = smoothstep(iceEdge - 0.06, iceEdge + 0.06, lat + (fbm(q * 6.0) - 0.5) * 0.16);
    albedo = mix(oceanC, lc, land); albedo = mix(albedo, iceC, ice);
    if (b > 0.5 && b < 2.5) {              // rivers along the lowest land on wet worlds
      float riv = pow(1.0 - smoothstep(0.0, 0.035, abs(fbm(q * 3.1 + 4.0) * 2.0 - 1.0)), 2.0) * land * (1.0 - ice);
      albedo = mix(albedo, oceanC * 0.75, riv * 0.75); h -= riv * 0.08;
    }
    if (b > 3.5) {                         // volcanic arcs glow along fissures on land
      float fis = pow(1.0 - smoothstep(0.0, 0.05, abs(fbm(q * 4.6 + 1.3) * 2.0 - 1.0)), 2.0) * land;
      emis += vec3(1.0, 0.38, 0.12) * fis * (1.1 + 0.3 * sin(uTime * 0.8 + h * 10.0));
      albedo = mix(albedo, vec3(0.2, 0.19, 0.18), land * 0.5);
    }
    spec = (1.0 - land) * (1.0 - ice) * 0.85; shin = 90.0; h = land * h;
  } else if (uKind < 2.5) {                // gas giant: banded, ice giant, hot Jupiter or ringed giant
    float lat = vP.y;
    float shear = b > 1.5 && b < 2.5 ? 0.34 : (b > 0.5 && b < 1.5 ? 0.09 : 0.16);
    float freq = b > 0.5 && b < 1.5 ? 10.0 : (b > 2.5 ? 13.0 : 21.0);
    float tur = fbm(vec3(vP.x * 4.0, lat * (b > 1.5 && b < 2.5 ? 6.0 : 11.0), vP.z * 4.0) + uSeed + vec3(uTime * 0.02, 0.0, 0.0));
    float band = sin((lat + (tur - 0.5) * shear) * freq + uSeed * 3.0) * 0.5 + 0.5;
    float fine = fbm(vec3(lat * 55.0, tur * 3.0, uSeed + uTime * 0.004));
    albedo = mix(uC1, uC2, band);
    albedo = mix(albedo, uC3, fine * (b > 0.5 && b < 1.5 ? 0.25 : 0.5) * smoothstep(0.3, 0.75, tur));
    float lon = atan(vP.z, vP.x) - (uSeed * 2.0);
    if (b < 0.5 || b > 2.5) {              // long-lived anticyclone with a swirling rim
      vec2 d = vec2(sin(lon), lat - 0.28 + sin(uSeed) * 0.1) * vec2(2.6, 7.0);
      float g = exp(-dot(d, d));
      float swirl = sin(atan(d.y, d.x) * 3.0 + length(d) * 12.0 - uTime * 0.25) * 0.5 + 0.5;
      albedo = mix(albedo, uC3 * 1.05, g * 0.72);
      albedo = mix(albedo, uC1 * 0.8, g * swirl * 0.3);
    } else if (b < 1.5) {                  // ice giant: narrow faint bands and a small dark storm
      vec2 d = vec2(sin(lon - 0.9), lat + 0.22) * vec2(3.4, 9.0);
      albedo = mix(albedo, uC1 * 0.55, exp(-dot(d, d)) * 0.6);
    }
    if (b > 1.5 && b < 2.5) {              // hot Jupiter: sheared turbulent filaments and thermal glow
      float streak = fbm(vec3(lon * 3.0 + uTime * 0.05, lat * 18.0, uSeed));
      albedo = mix(albedo, uC3, smoothstep(0.6, 0.9, streak) * 0.35);
      emis += uC3 * 0.08 * band;
    }
    spec = 0.0;
  } else if (uKind < 3.5) {                // ice: glacier, snowball or cryovolcanic
    h = fbm(q * 2.2);
    if (b < 0.5) {                         // glacier: blue crevasses and wind-carved snow ridges
      float cre = pow(1.0 - smoothstep(0.0, 0.045, abs(fbm(vec3(q.x * 2.6, q.y * 7.0, q.z * 2.6) + 2.0) * 2.0 - 1.0)), 2.0);
      float drift = fbm(vec3(q.x * 2.0, q.y * 14.0, q.z * 2.0));
      albedo = mix(uC1, uC2, smoothstep(0.25, 0.75, drift));
      albedo = mix(albedo, uC3 * 0.75, cre * 0.7);
      albedo = mix(albedo, vec3(0.93, 0.96, 1.0), smoothstep(0.55, 0.85, drift) * 0.35);
      h = h * 0.45 + drift * 0.35 - cre * 0.4; spec = 0.5; shin = 110.0;
    } else if (b < 1.5) {                  // snowball: long tectonic fractures across a frozen shell
      float crack = pow(1.0 - smoothstep(0.0, 0.035, abs(fbm(vec3(q.x * 1.5, q.y * 1.5, q.z * 1.5) + 4.0) * 2.0 - 1.0)), 3.0);
      float crack2 = pow(1.0 - smoothstep(0.0, 0.03, abs(fbm(vec3(q.x * 3.6 + 7.0, q.y * 3.6, q.z * 3.6) + 1.0) * 2.0 - 1.0)), 3.0) * 0.6;
      albedo = mix(uC1, uC2, smoothstep(0.2, 0.8, h));
      albedo = mix(albedo, uC3 * 0.7, clamp(crack + crack2, 0.0, 1.0) * 0.65);
      h = h * 0.35 - (crack + crack2) * 0.25; spec = 0.35; shin = 80.0;
    } else {                               // cryovolcanic: dark rock, bright ice patches and active vents
      float iceMask = smoothstep(0.5, 0.68, fbm(q * 3.0 + 6.0));
      float vent = pow(1.0 - smoothstep(0.0, 0.05, abs(fbm(q * 4.0 + 9.0) * 2.0 - 1.0)), 2.0);
      albedo = mix(uC1 * 0.55, uC2, iceMask * 0.85 + h * 0.2);
      albedo = mix(albedo, uC3, vent * 0.35);
      emis += vec3(0.55, 0.82, 0.95) * vent * (0.35 + 0.2 * sin(uTime * 1.3 + h * 16.0));
      h = h * 0.5 - vent * 0.3; spec = 0.25 + 0.3 * iceMask; shin = 70.0;
    }
  } else if (uKind < 4.5) {                // lava: rivers of molten rock running between drifting basalt plates
    h = fbm(q * 2.2);
    vec3 flow = vec3(q.x * 1.5 + sin(q.y * 4.0 + uTime * 0.05) * 0.4, q.y * 2.2, q.z * 1.5 + cos(q.y * 3.0) * 0.3);
    float ridge = abs(fbm(flow * 1.7 + 1.7) * 2.0 - 1.0);
    float river = 1.0 - smoothstep(0.0, 0.10, ridge);
    float core = 1.0 - smoothstep(0.0, 0.03, ridge);
    float turb = fbm(flow * 4.5 + vec3(uTime * 0.10, 0.0, 0.0));
    albedo = mix(uC1, uC2, h) * (1.0 - 0.55 * river);
    float pulse = 0.85 + 0.15 * sin(uTime * 0.9 + ridge * 24.0);
    emis = uC3 * (core * 1.55 + river * (0.35 + 0.55 * turb)) * pulse;
    emis += vec3(1.0, 0.42, 0.1) * river * 0.25;
    h = h * 0.6 - river * 0.45; spec = 0.06;
  } else if (uKind < 5.5) {                // desert: dune seas or layered mesas
    if (b < 0.5) {                         // dune sea: wind-aligned crests with fine ripple texture
      float base = fbm(q * 2.0); float warp = fbm(q * 3.4 + 1.0);
      float phase = q.x * 7.0 + q.z * 5.0 + warp * 5.0 + base * 2.0;
      float crest = pow(0.5 + 0.5 * sin(phase), 1.7);
      float ripple = sin(phase * 9.0 + warp * 14.0) * 0.5 + 0.5;
      albedo = mix(uC1, uC2, crest); albedo = mix(albedo, uC3, smoothstep(0.72, 0.95, crest) * 0.7);
      albedo *= 0.94 + 0.06 * ripple; h = crest * 0.75 + ripple * 0.05; spec = 0.03;
    } else {                               // mesa: horizontal strata exposed by elevation
      float elev = fbm(vec3(q.x * 2.0, q.y * 3.2, q.z * 2.0) + 2.0);
      float strata = sin(elev * 34.0 + fbm(q * 3.0) * 5.0) * 0.5 + 0.5;
      float plateau = smoothstep(0.35, 0.45, elev) - smoothstep(0.7, 0.8, elev) * 0.5;
      albedo = mix(uC2, uC1, strata); albedo = mix(albedo, uC3, smoothstep(0.62, 0.9, strata) * 0.55);
      albedo = mix(albedo, uC3 * 0.9, plateau * 0.25);
      h = elev * 0.85; spec = 0.03;
    }
  } else if (uKind < 6.5) {                // crystal: geode, glass or prism
    h = fbm(q * 1.9); float facet = abs(fbm(q * 4.2 + 1.3) * 2.0 - 1.0);
    if (b > 0.5 && b < 1.5) {              // glass: smooth dark mirror with conchoidal fractures
      float frac_ = pow(1.0 - smoothstep(0.0, 0.045, abs(fbm(q * 2.6 + 3.0) * 2.0 - 1.0)), 2.0);
      albedo = mix(uC1 * 0.7, uC2 * 0.85, smoothstep(0.3, 0.8, h));
      albedo = mix(albedo, uC3, frac_ * 0.55);
      h = h * 0.25 + frac_ * 0.15; spec = 1.0; shin = 200.0;
    } else if (b > 1.5) {                  // prism: iridescent crystal plains
      float vein = pow(1.0 - facet, 6.0);
      vec3 irid = 0.5 + 0.5 * cos(6.2831 * (h * 2.0 + vein * 0.6 + vec3(0.0, 0.33, 0.67) + uTime * 0.02));
      albedo = mix(uC1, uC2, smoothstep(0.2, 0.8, h)); albedo = mix(albedo, irid, vein * 0.45);
      emis += irid * vein * 0.16; h = h * 0.4 + vein * 0.45; spec = 0.95; shin = 170.0;
    } else {                               // geode: facets, luminous veins and glints
      float vein = pow(1.0 - facet, 7.0);
      float glint = pow(max(0.0, fbm(q * 18.0 + uSeed) - 0.58) * 4.5, 3.0);
      albedo = mix(uC1, uC2, smoothstep(0.2, 0.8, h)); albedo = mix(albedo, uC3, vein * 0.65 + glint * 0.3);
      emis += uC3 * glint * 0.3; h = h * 0.45 + vein * 0.55; spec = 0.9; shin = 160.0;
    }
  } else if (uKind < 7.5) {                // storm: cyclone, supercell or hurricane ocean
    float lat = vP.y; float tur = fbm(vec3(vP.x * 3.2, lat * 8.5, vP.z * 3.2) + uSeed + vec3(uTime * 0.025, 0.0, 0.0));
    float band = sin((lat + (tur - 0.5) * 0.22) * 17.0 + uSeed * 2.0) * 0.5 + 0.5;
    float fine = fbm(vec3(lat * 42.0, tur * 3.5, uSeed + uTime * 0.01));
    albedo = mix(uC1, uC2, band * 0.85 + fine * 0.15); albedo = mix(albedo, uC3, fine * 0.35 * smoothstep(0.25, 0.8, tur));
    float lon = atan(vP.z, vP.x); float eye = 0.0;
    if (b > 0.5 && b < 1.5) {              // supercell: several rotating cells with violent convection
      for (int k = 0; k < 3; k++) {
        float fk = float(k);
        vec2 d = vec2(sin(lon - fk * 2.1 - uTime * 0.03 * (1.0 + fk * 0.4)), lat - (0.34 - fk * 0.3)) * vec2(2.8, 7.0);
        eye += exp(-dot(d, d) * (1.7 + fk * 0.3)) * (0.9 - fk * 0.15);
      }
    } else if (b > 1.5) {                  // hurricane: clear eye, dense eyewall and spiral rainbands over dark sea
      float spiral = sin(lon * 2.0 + lat * 16.0 - uTime * 0.06 + fbm(q * 3.0) * 4.0) * 0.5 + 0.5;
      albedo = mix(albedo * 0.6, uC3, smoothstep(0.55, 0.95, spiral) * 0.55);
      vec2 d = vec2(sin(lon - uTime * 0.02), lat - 0.05) * vec2(3.0, 9.0);
      float r = length(d);
      float wall = exp(-pow((r - 0.42) / 0.2, 2.0)); float hole = exp(-pow(r / 0.22, 2.0));
      eye = wall * 1.1; albedo = mix(albedo, uC1 * 0.5, hole * 0.8); spec = hole * 0.6; shin = 60.0;
    } else {                               // cyclone: two large cyclones
      vec2 d1 = vec2(sin(lon - 0.7 - uTime * 0.03), lat - 0.24) * vec2(2.6, 6.5);
      vec2 d2 = vec2(sin(lon + 2.2 + uTime * 0.02), lat + 0.30) * vec2(3.2, 8.0);
      eye = exp(-dot(d1, d1) * 1.6) + 0.75 * exp(-dot(d2, d2) * 2.0);
    }
    albedo = mix(albedo, uC3 * 1.1, clamp(eye, 0.0, 0.85));
    float bolt = boltAt(lon, lat, uTime) * smoothstep(0.25, 0.8, tur) * (b > 0.5 && b < 2.5 ? 1.5 : 1.0);
    emis += vec3(0.55, 0.72, 1.0) * bolt * 1.5; spec += 0.12; shin = 50.0; h = tur * 0.35;
  } else if (uKind < 8.5) {                // aurora: magnetic rock, ice world or ocean world
    h = fbm(q * 2.1); float cr = pow(1.0 - abs(fbm(q * 3.6 + 2.0) * 2.0 - 1.0), 6.0);
    float lat = abs(vP.y); float lon = atan(vP.z, vP.x);
    if (b > 0.5 && b < 1.5) {              // aurora ice world: bright ice under polar curtains
      albedo = mix(uC1 * 1.2, vec3(0.82, 0.9, 0.97), smoothstep(0.25, 0.8, h));
      albedo = mix(albedo, uC3 * 0.9, cr * 0.3); spec = 0.55; shin = 110.0;
    } else if (b > 1.5) {                  // aurora ocean world: dark sea and island arcs
      float land = smoothstep(0.62, 0.64, h);
      albedo = mix(uC1 * 0.35, uC2, land); albedo = mix(albedo, uC3, land * cr * 0.2);
      spec = (1.0 - land) * 0.9; shin = 120.0;
    } else {                               // magnetic rocky world
      albedo = mix(uC1, uC2, smoothstep(0.25, 0.75, h)); albedo = mix(albedo, uC3, cr * 0.22); spec = 0.35; shin = 70.0;
    }
    float wave = sin(lon * 7.0 + fbm(q * 2.6) * 5.0 + uTime * 0.22) * 0.5 + 0.5;
    float belt = exp(-pow((abs(vP.y) - 0.64) / 0.075, 2.0)) + 0.5 * exp(-pow((abs(vP.y) - 0.82) / 0.055, 2.0));
    float curtain = smoothstep(0.52, 0.95, wave) * belt;
    vec3 ac = mix(vec3(0.14, 0.62, 0.52), vec3(0.40, 0.34, 0.78), smoothstep(0.58, 0.9, lat));
    float k = b > 1.5 ? 0.75 : (b > 0.5 ? 0.9 : 0.7);
    emis += ac * curtain * k * (0.8 + 0.25 * sin(uTime * 0.8 + lon * 2.0));
  } else if (uKind < 9.5) {                // forge: foundry, magma sea or slag field
    h = fbm(q * 2.0); float ridge = abs(fbm(q * 5.0 + 1.0) * 2.0 - 1.0);
    float cracks = pow(1.0 - smoothstep(0.0, 0.026, ridge), 1.5); float sear = 1.0 - smoothstep(0.0, 0.12, ridge);
    float ember = pow(max(0.0, fbm(q * 10.0 + vec3(0.0, uTime * 0.02, 0.0)) - 0.66) * 3.2, 3.0);
    albedo = mix(uC1, uC2, smoothstep(0.2, 0.8, h)) * (1.0 - 0.3 * sear);
    float glowK = b > 0.5 && b < 1.5 ? 1.9 : (b > 1.5 ? 0.65 : 1.0);
    emis = uC3 * (cracks * (1.0 + 0.25 * sin(uTime * 0.9 + h * 14.0)) + sear * 0.05 + ember * (b > 1.5 ? 0.8 : 0.45)) * glowK;
    if (b > 0.5 && b < 1.5) {              // magma sea: large molten lakes between cooled crust plates
      float lake = smoothstep(0.48, 0.56, fbm(q * 1.6 + 3.0));
      albedo = mix(albedo, uC2 * 0.6, lake * 0.7);
      emis += uC3 * lake * (0.9 + 0.35 * sin(uTime * 0.7 + h * 9.0));
    }
    h = h * 0.6 - cracks * 0.5; spec = 0.08;
  } else {                                 // data: circuit, server or optical-fibre world
    h = fbm(q * 2.2); float lon = atan(vP.z, vP.x); float lat = asin(clamp(vP.y, -1.0, 1.0));
    if (b > 0.5 && b < 1.5) {              // server: rectangular cells, some lit and blinking
      float warp = fbm(q * 1.6 + 5.0) - 0.5;
      vec2 g = vec2((lon + warp * 0.5) * 3.2, (lat + warp * 0.4) * 4.6) + uSeed;
      vec2 cell = floor(g); vec2 f = abs(fract(g) - 0.5);
      float border = smoothstep(0.42, 0.5, max(f.x, f.y));
      float rnd = vnoise(vec3(cell, uSeed));
      float blink = step(0.62, rnd) * (0.55 + 0.45 * sin(uTime * (0.6 + rnd * 1.8) + rnd * 40.0));
      albedo = mix(uC1, uC2, smoothstep(0.3, 0.8, h)) * (1.0 - 0.5 * border);
      albedo = mix(albedo, uC3, border * 0.25);
      emis = uC3 * blink * (1.0 - border) * 0.7; spec = 0.4; shin = 90.0;
    } else if (b > 1.5) {                  // fibre: longitudinal light filaments with travelling pulses
      float strand = pow(abs(sin(lat * 26.0 + fbm(q * 2.0 + 3.0) * 4.0)), 14.0);
      float gate = smoothstep(0.35, 0.6, fbm(vec3(lon * 1.6, lat * 2.0, uSeed)));
      float pulse = smoothstep(0.7, 0.98, sin(lon * 3.0 - uTime * 1.4 + lat * 6.0 + uSeed) * 0.5 + 0.5);
      albedo = mix(uC1, uC2, smoothstep(0.25, 0.8, h));
      emis = uC3 * strand * gate * (0.45 + 0.75 * pulse); spec = 0.5; shin = 120.0;
    } else {                               // circuit: broken luminous traces and pulses
      float warp = fbm(q * 2.4 + 5.0) - 0.5;
      float fx = abs(fract((lon + warp * 1.2) * 2.4 + uSeed * 0.7) - 0.5);
      float fy = abs(fract((lat + warp * 0.9) * 2.8 + uSeed * 0.3) - 0.5);
      float gx = 1.0 - smoothstep(0.0, 0.036, fx);
      float gy = 1.0 - smoothstep(0.0, 0.036, fy);
      float gate = smoothstep(0.4, 0.62, fbm(q * 1.8 + 2.0));
      float grid = max(gx, gy) * gate;
      float pulse = smoothstep(0.62, 0.98, sin(lon * 2.6 - uTime * 0.9 + lat * 3.5 + uSeed) * 0.5 + 0.5);
      albedo = mix(uC1, uC2, smoothstep(0.25, 0.8, h)); albedo = mix(albedo, uC2 * 1.25, grid * 0.22);
      emis = uC3 * (grid * (0.42 + 0.26 * pulse) + pulse * 0.02); spec = 0.55; shin = 110.0;
    }
  }

  // Weather layer: each planet's curriculum atmosphere also plays out on its 3D surface.
  if (uWeather > -0.5) {
    float w = uWeather; float lon = atan(vP.z, vP.x); float lat = vP.y;
    if (w < 0.5) {                          // snow / frost
      float frost = smoothstep(0.55, 0.9, abs(lat) + (fbm(q * 4.5) - 0.5) * 0.28);
      albedo = mix(albedo, vec3(0.80, 0.88, 0.96), frost * 0.5);
      float spark = step(0.985, vnoise(q * 26.0 + floor(uTime * 1.5)));
      emis += vec3(0.7, 0.85, 1.0) * spark * frost * 0.8;
    } else if (w < 1.5) {                   // rain / storm cells and lightning
      float cl = smoothstep(0.46, 0.76, fbm(vec3(q.x * 3.4, q.y * 6.0, q.z * 3.4) + uSeed + vec3(uTime * 0.025, 0.0, 0.0)));
      albedo = mix(albedo, vec3(0.20, 0.26, 0.34), cl * 0.38);
      float bolt = boltAt(lon, lat, uTime + 7.0) * smoothstep(0.3, 0.8, cl);
      emis += vec3(0.62, 0.78, 1.0) * bolt * 1.3;
    } else if (w < 2.5) {                   // aurora
      float wave = sin(lon * 7.0 + fbm(q * 2.6) * 5.0 + uTime * 0.22) * 0.5 + 0.5;
      float belt = exp(-pow((abs(lat) - 0.64) / 0.085, 2.0));
      emis += mix(vec3(0.14, 0.66, 0.54), vec3(0.42, 0.36, 0.8), smoothstep(0.5, 0.9, abs(lat))) * smoothstep(0.5, 0.95, wave) * belt * 0.5;
    } else if (w < 3.5) {                   // mist
      albedo = mix(albedo, vec3(0.55, 0.62, 0.70), 0.10 + 0.10 * fbm(q * 2.0 + uTime * 0.01));
    } else if (w < 4.5) {                   // dust bands
      float db = fbm(vec3(q.x * 1.6, q.y * 11.0, q.z * 1.6) + uSeed + vec3(0.0, 0.0, uTime * 0.02));
      albedo = mix(albedo, vec3(0.62, 0.46, 0.31), smoothstep(0.5, 0.82, db) * 0.32);
    } else if (w < 5.5) {                   // flora / bioluminescence
      float veg = smoothstep(0.56, 0.82, fbm(q * 3.8 + 7.0));
      albedo = mix(albedo, vec3(0.15, 0.38, 0.22), veg * 0.32);
      emis += vec3(0.10, 0.42, 0.24) * smoothstep(0.68, 0.9, veg) * 0.35;
    } else if (w < 6.5) {                   // ring-plane dust band
      emis += uC3 * exp(-pow(lat / 0.055, 2.0)) * 0.28;
    } else if (w < 7.5) {                   // winds / waves
      float wv = sin(lat * 38.0 + fbm(q * 3.0) * 8.0 + uTime * 0.55);
      albedo *= 0.9 + 0.1 * wv; spec += 0.14;
    } else if (w < 8.5) {                   // light sweep / scan
      float sweep = exp(-pow(sin(lon - uTime * 0.55 + uSeed) * 2.6, 2.0));
      emis += uC3 * sweep * 0.32;
    } else {                                // sparks / embers
      float sp = step(0.982, vnoise(q * 24.0 + vec3(0.0, uTime * 0.15, 0.0)));
      emis += uC3 * sp * 1.25;
    }
  }

  if (uBump > 0.0) N = bumpN(N, vWP, h, uBump * 0.1);
  float ndl = dot(N, L); float diff = max(0.0, (ndl + 0.08) / 1.08); diff = diff * diff * (3.0 - 2.0 * diff) * 0.5 + diff * 0.5;
  float sunPow = clamp(5.5 / (1.0 + length(vWP) * 0.42), 0.7, 1.2);
  vec3 H = normalize(L + V); float sp = pow(max(dot(N, H), 0.0), shin) * spec * step(0.0, ndl);
  vec3 col = albedo * uSun * diff * sunPow + uSun * sp * 0.55 + albedo * vec3(0.045, 0.055, 0.08) + emis;
  float fr = pow(1.0 - max(dot(N, V), 0.0), 3.0);
  float lit = smoothstep(-0.3, 0.5, ndl); float twi = smoothstep(0.5, 0.0, ndl) * smoothstep(-0.3, 0.05, ndl);
  col += mix(uAtmC, vec3(1.0, 0.48, 0.26), twi * 0.6) * fr * lit * uAtm * 1.15;
  // Hero weather light: lightning flashes and lava heat glow illuminate the surface from the camera side.
  col += uFlashColor * uFlash * (0.35 + 0.65 * max(dot(N, normalize(vec3(0.25, 0.35, 1.0))), 0.0));
  col = col / (1.0 + col * 0.42);
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}`

export function makePlanetMaterial(kind: PlanetKind, variant: number, galaxy: THREE.Color, seed: number, sun: THREE.Color, oct = 4, fx = true, lightPosition = new THREE.Vector3(0, 0, 0), weatherIndex = -1, biome: BiomeId | null = null) {
  // Galaxy colour nudges the hue only, keeping lightness fixed: a linear-space lerp would wash dark crusts out to grey.
  const s = styleFor(kind, variant, biome ?? undefined), accent = kind === 'lava' || kind === 'forge'
  const tint = (hex: string, k = 0.04) => {
    const c = new THREE.Color(hex)
    if (accent || k <= 0) return c
    const hsl = { h: 0, s: 0, l: 0 }, g = { h: 0, s: 0, l: 0 }
    c.getHSL(hsl); galaxy.getHSL(g)
    const dh = ((g.h - hsl.h + 1.5) % 1) - 0.5
    c.setHSL((hsl.h + dh * k * 2.5 + 1) % 1, Math.min(0.95, Math.max(0.05, hsl.s * (1 + (g.s - hsl.s) * k))), hsl.l)
    return c
  }
  return new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, defines: { OCT: oct }, uniforms: {
    uKind: { value: KIND_ID[kind] }, uBiome: { value: biome ? BIOMES[biome].index : 0 }, uSeed: { value: seed }, uTime: { value: 0 }, uBump: { value: fx ? s.bump : 0 }, uAtm: { value: s.atmK },
    uWeather: { value: fx ? weatherIndex : -1 }, uFlash: { value: 0 }, uFlashColor: { value: new THREE.Color('#ffffff') },
    uC1: { value: tint(s.c1) }, uC2: { value: tint(s.c2) }, uC3: { value: tint(s.c3, accent ? 0 : 0.02) }, uSun: { value: sun.clone() }, uAtmC: { value: new THREE.Color(s.atm) }, uLightPosition: { value: lightPosition.clone() },
  } })
}

/** Halo beyond the limb: day-side only, fading to nothing at the outer edge (back-faces of a larger sphere). */
export function makeHalo(kind: PlanetKind, variant: number, scale: number, lightPosition = new THREE.Vector3(0, 0, 0), biome?: BiomeId) {
  const s = styleFor(kind, variant, biome)
  return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.BackSide, blending: THREE.AdditiveBlending,
    uniforms: { uColor: { value: new THREE.Color(s.atm) }, uK: { value: s.atmK * 0.72 }, uInner: { value: Math.sqrt(1 - 1 / (scale * scale)) }, uLightPosition: { value: lightPosition.clone() }, uFlash: { value: 0 }, uFlashColor: { value: new THREE.Color('#ffffff') } },
    vertexShader: `varying vec3 vWN; varying vec3 vWP; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vWP = w.xyz; vWN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `varying vec3 vWN; varying vec3 vWP; uniform vec3 uColor, uFlashColor; uniform float uK, uInner, uFlash;
      void main(){ vec3 V = normalize(cameraPosition - vWP), L = normalize(-vWP); float q = clamp(-dot(vWN, V) / uInner, 0.0, 1.0);
        float lit = smoothstep(-0.4, 0.6, dot(vWN, L)); float i = pow(q, 2.6) * lit * uK; vec3 c = uColor * i + uFlashColor * uFlash * 0.45 * q * (0.3 + 0.7 * lit); float a = clamp(i + uFlash * 0.35 * q, 0.0, 1.0);
        gl_FragColor = vec4(c, a);
        #include <colorspace_fragment>
      }` })
}

/** Cloud deck (terran and storm worlds): lit, drifting, with storm swirls on storm worlds. */
export function makeCloudMaterial(seed: number, sun: THREE.Color, oct = 4, lightPosition = new THREE.Vector3(0, 0, 0), storm = 0) {
  return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, defines: { OCT: oct }, uniforms: { uSeed: { value: seed }, uTime: { value: 0 }, uSun: { value: sun.clone() }, uLightPosition: { value: lightPosition.clone() }, uStorm: { value: storm }, uFlash: { value: 0 }, uFlashColor: { value: new THREE.Color('#ffffff') } },
    vertexShader: VERT, fragmentShader: `precision highp float; varying vec3 vP; varying vec3 vWP; varying vec3 vWN; uniform float uSeed, uTime, uStorm, uFlash; uniform vec3 uSun, uLightPosition, uFlashColor;
      ${NOISE_GLSL}
      void main(){ vec3 N = normalize(vWN), L = normalize(uLightPosition - vWP); float lon = atan(vP.z, vP.x);
        float c = fbm(vP * 3.2 + uSeed * 1.3 + vec3(uTime * 0.005, 0.0, uTime * 0.003));
        float swirl = 0.5 + 0.5 * sin(lon * 3.0 + vP.y * 14.0 + uTime * 0.08);
        c = smoothstep(0.48, 0.72, c + uStorm * swirl * 0.12) * (0.68 + 0.32 * fbm(vP * 9.0));
        float diff = smoothstep(-0.12, 0.5, dot(N, L)); vec3 col = vec3(1.0) * uSun * (diff * 1.45 + 0.02);
        col = mix(col, vec3(0.62, 0.72, 0.84) * uSun, uStorm * 0.35 * (1.0 - diff));
        col += uFlashColor * uFlash * 0.9;
        gl_FragColor = vec4(col, c * (0.86 + 0.08 * uStorm) + uFlash * 0.12);
        #include <colorspace_fragment>
      }` })
}

/** Ring system: procedural bands and a Cassini-style gap; lit by the sun and darkened inside the planet's shadow. */
export const PLANET_RING_INNER = 1.52
export const PLANET_RING_OUTER = 2.58
export function ringBounds(planetRadius: number): [number, number] {
  return [planetRadius * PLANET_RING_INNER, planetRadius * PLANET_RING_OUTER]
}

/** Thin, translucent particulate ring: fine radial bands and gaps, never a solid rubber-like torus. */
export function makeRingMaterial(color: THREE.Color, seed: number, inner: number, outer: number, planetR: number, lightPosition = new THREE.Vector3(0, 0, 0)) {
  return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide,
    uniforms: { uColor: { value: color.clone() }, uSeed: { value: seed }, uIn: { value: inner }, uOut: { value: outer }, uR: { value: planetR }, uLightPosition: { value: lightPosition.clone() } },
    vertexShader: `varying vec2 vXY; varying vec3 vWP; varying vec3 vWN; varying vec3 vCen; void main(){ vXY = position.xy; vCen = modelMatrix[3].xyz; vec4 w = modelMatrix * vec4(position, 1.0); vWP = w.xyz; vWN = normalize(mat3(modelMatrix) * vec3(0.0, 0.0, 1.0)); gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `precision highp float; varying vec2 vXY; varying vec3 vWP; varying vec3 vWN; varying vec3 vCen; uniform vec3 uColor, uLightPosition; uniform float uSeed, uIn, uOut, uR;
      ${NOISE_GLSL}
      void main(){
        float t = clamp((length(vXY) - uIn) / (uOut - uIn), 0.0, 1.0);
        float edge = smoothstep(0.0, 0.03, t) * (1.0 - smoothstep(0.97, 1.0, t));
        float grain = fbm(vec3(t * 18.0, uSeed * 0.013, 0.7));
        float fine = fbm(vec3(t * 88.0, uSeed * 0.021, 3.1));
        // C ring (dusty, translucent) · B ring (bright, dense) · Cassini gap · A ring · thin F ring.
        float prof = 0.34 * smoothstep(0.03, 0.06, t) * (1.0 - smoothstep(0.28, 0.315, t))
          + 1.00 * smoothstep(0.325, 0.35, t) * (1.0 - smoothstep(0.64, 0.665, t))
          + 0.05 * smoothstep(0.655, 0.68, t) * (1.0 - smoothstep(0.70, 0.725, t))
          + 0.72 * smoothstep(0.715, 0.74, t) * (1.0 - smoothstep(0.91, 0.935, t))
          + 0.46 * smoothstep(0.948, 0.956, t) * (1.0 - smoothstep(0.97, 0.978, t));
        float striae = 0.60 + 0.22 * sin(t * 95.0 + grain * 9.0 + uSeed) + 0.14 * sin(t * 210.0 - grain * 12.0);
        float density = edge * prof * (0.52 + 0.48 * striae) * (0.70 + 0.30 * grain) * (0.68 + 0.32 * fine);
        vec3 C = vCen, L = normalize(uLightPosition - C); float tt = dot(C - vWP, L); float shadow = 1.0;
        if (tt > 0.0) { float d = length(vWP + L * tt - C); shadow = smoothstep(uR * 0.96, uR * 1.08, d); }
        float lit = 0.68 + 0.32 * abs(dot(normalize(vWP - C), L));
        vec3 icy = mix(uColor, vec3(0.86, 0.84, 0.80), 0.55);
        vec3 tint = icy * (0.80 + 0.34 * grain) * (0.72 + 0.28 * striae) * lit * (0.2 + 0.8 * shadow);
        float alpha = clamp(density * 0.5, 0.0, 0.5);
        gl_FragColor = vec4(tint, alpha);
        #include <colorspace_fragment>
      }` })
}

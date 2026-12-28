import * as THREE from 'three'
import { NOISE_GLSL } from './cosmos'
import { environmentFor, type PlanetKind } from './environments'

export type { PlanetKind } from './environments'

/** Physical identities. Each is a different surface model in the shader, not a recoloured sphere. */
const KIND_ID: Record<PlanetKind, number> = {
  rocky: 0, terran: 1, gas: 2, ice: 3, lava: 4, desert: 5,
  crystal: 6, storm: 7, aurora: 8, forge: 9, data: 10,
}
const SEQUENCE: PlanetKind[] = ['terran', 'gas', 'rocky', 'ice', 'desert', 'lava', 'crystal', 'storm', 'aurora', 'forge', 'data']
const hashId = (id: string) => { let h = 2166136261; for (let i = 0; i < id.length; i++) { h ^= id.charCodeAt(i); h = Math.imul(h, 16777619) } return h >>> 0 }
export interface PlanetVisual {
  kind: PlanetKind; variant: number; seed: number; shape: number; spin: number;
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
    kind: env.kind, variant: mix, seed: ((mix % 100000) / 100000) * 37,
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
export const styleFor = (kind: PlanetKind, variant: number): Style => {
  const base = kind === 'gas' ? GAS[variant % GAS.length] : STYLE[kind]
  // A restrained hue drift keeps every world distinct without turning the solar system into neon marbles.
  // Emissive accents (molten orange, data cyan, aurora teal) drift the least so each world stays legible.
  const hueShift = (((variant >>> 3) % 360) / 360 - 0.5) * 0.1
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

/** Per-planet organic silhouette. Built once per planet, never per frame. */
export function makePlanetGeometry(radius: number, segments: number, shape: number, seed: number) {
  const geometry = new THREE.SphereGeometry(radius, segments, Math.max(16, Math.round(segments * 0.75)))
  const position = geometry.getAttribute('position') as THREE.BufferAttribute
  const phase = (seed % 997) * 0.017
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), y = position.getY(i), z = position.getZ(i)
    const n = Math.sin(x * 13.1 + phase) * Math.sin(y * 9.7 - phase * 0.7) * Math.cos(z * 11.3 + phase * 0.4)
    const wave = Math.sin(y * 18 + phase) * Math.cos(Math.atan2(z, x) * 5 + phase)
    let sx = 1, sy = 1, sz = 1, ripple = 0.014 * n
    switch (shape) {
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
uniform float uKind, uSeed, uTime, uBump, uAtm, uWeather; uniform vec3 uC1, uC2, uC3, uSun, uAtmC, uLightPosition;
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
  if (uKind < 0.5) {                       // rocky: ridged, cratered highlands
    h = fbm(q * 2.2); float rg = 1.0 - abs(fbm(q * 4.5 + 3.0) * 2.0 - 1.0); float cr = smoothstep(0.58, 0.64, fbm(q * 6.5));
    h = h * 0.65 + rg * 0.3 - cr * 0.12; albedo = mix(uC1, uC2, smoothstep(0.3, 0.8, h)); albedo = mix(albedo, uC3, smoothstep(0.72, 0.95, rg) * 0.45); spec = 0.04;
  } else if (uKind < 1.5) {                // terran: oceans, continents, ice caps
    h = fbm(q * 2.3); float land = smoothstep(0.5, 0.515, h); float lat = abs(vP.y);
    vec3 ocean = mix(uC1 * 0.28, uC1, smoothstep(0.2, 0.5, h)); vec3 lc = mix(uC2, uC3, smoothstep(0.52, 0.78, h + (fbm(q * 5.5) - 0.5) * 0.3));
    float ice = smoothstep(0.8, 0.92, lat + (fbm(q * 6.0) - 0.5) * 0.18);
    albedo = mix(ocean, lc, land); albedo = mix(albedo, vec3(0.9, 0.93, 0.97), ice); spec = (1.0 - land) * (1.0 - ice) * 0.85; shin = 90.0; h = land * h;
  } else if (uKind < 2.5) {                // gas giant: zonal bands, shear turbulence, one great storm
    float lat = vP.y; float tur = fbm(vec3(vP.x * 4.0, lat * 11.0, vP.z * 4.0) + uSeed + uTime * 0.02);
    float band = sin((lat + (tur - 0.5) * 0.16) * 21.0 + uSeed * 3.0) * 0.5 + 0.5; float fine = fbm(vec3(lat * 55.0, tur * 3.0, uSeed));
    albedo = mix(uC1, uC2, band); albedo = mix(albedo, uC3, fine * 0.5 * smoothstep(0.3, 0.75, tur));
    float lon = atan(vP.z, vP.x) - (uSeed * 2.0); vec2 d = vec2(sin(lon), lat - 0.28 + sin(uSeed) * 0.1) * vec2(2.6, 7.0); albedo = mix(albedo, uC3 * 1.05, exp(-dot(d, d)) * 0.75);
    spec = 0.0;
  } else if (uKind < 3.5) {                // ice: bright crust, fractures, glossy
    h = fbm(q * 2.2); float cr = pow(1.0 - abs(fbm(q * 3.2 + 2.0) * 2.0 - 1.0), 8.0); albedo = mix(uC1, uC2, smoothstep(0.25, 0.75, h)); albedo = mix(albedo, uC3, cr * 0.55); spec = 0.55; shin = 120.0; h = h * 0.5 - cr * 0.4;
  } else if (uKind < 4.5) {                // lava: cold basalt crust with thin glowing fractures
    h = fbm(q * 2.4); float ridge = abs(fbm(q * 4.4 + 1.0) * 2.0 - 1.0);
    float cr = pow(1.0 - smoothstep(0.0, 0.032, ridge), 1.5); float glow = 1.0 - smoothstep(0.0, 0.15, ridge);
    albedo = mix(uC1, uC2, h); albedo *= 1.0 - 0.45 * glow;
    emis = uC3 * (cr * (1.15 + 0.3 * sin(uTime * 0.7 + h * 12.0)) + glow * 0.05); h = h - cr * 0.45; spec = 0.05;
  } else if (uKind < 5.5) {                // desert: wind-stretched dunes and mineral staining
    float d = fbm(vec3(q.x * 2.0, q.y * 10.0, q.z * 2.0)); albedo = mix(uC1, uC2, d); albedo = mix(albedo, uC3, smoothstep(0.5, 0.8, fbm(q * 3.0)) * 0.7); h = d * 0.6; spec = 0.03;
  } else if (uKind < 6.5) {                // crystal: faceted mineral crust with luminous veins and glints
    h = fbm(q * 1.9); float facet = abs(fbm(q * 4.2 + 1.3) * 2.0 - 1.0); float vein = pow(1.0 - facet, 7.0);
    float glint = pow(max(0.0, fbm(q * 18.0 + uSeed) - 0.58) * 4.5, 3.0);
    albedo = mix(uC1, uC2, smoothstep(0.2, 0.8, h)); albedo = mix(albedo, uC3, vein * 0.65 + glint * 0.3);
    h = h * 0.45 + vein * 0.55; spec = 0.9; shin = 160.0;
  } else if (uKind < 7.5) {                // storm: banded ocean of cloud, cyclones and lightning cells
    float lat = vP.y; float tur = fbm(vec3(vP.x * 3.2, lat * 8.5, vP.z * 3.2) + uSeed + uTime * 0.025);
    float band = sin((lat + (tur - 0.5) * 0.22) * 17.0 + uSeed * 2.0) * 0.5 + 0.5;
    float fine = fbm(vec3(lat * 42.0, tur * 3.5, uSeed + uTime * 0.01));
    albedo = mix(uC1, uC2, band * 0.85 + fine * 0.15); albedo = mix(albedo, uC3, fine * 0.35 * smoothstep(0.25, 0.8, tur));
    float lon = atan(vP.z, vP.x);
    vec2 d1 = vec2(sin(lon - 0.7 - uTime * 0.03), lat - 0.24) * vec2(2.6, 6.5);
    vec2 d2 = vec2(sin(lon + 2.2 + uTime * 0.02), lat + 0.30) * vec2(3.2, 8.0);
    float eye = exp(-dot(d1, d1) * 1.6) + 0.75 * exp(-dot(d2, d2) * 2.0);
    albedo = mix(albedo, uC3 * 1.1, clamp(eye, 0.0, 0.85));
    float bolt = boltAt(lon, lat, uTime) * smoothstep(0.25, 0.8, tur);
    emis += vec3(0.55, 0.72, 1.0) * bolt * 1.5; spec = 0.12; shin = 50.0; h = tur * 0.35;
  } else if (uKind < 8.5) {                // aurora: dark magnetic world with drifting polar curtains
    h = fbm(q * 2.1); float cr = pow(1.0 - abs(fbm(q * 3.6 + 2.0) * 2.0 - 1.0), 6.0);
    albedo = mix(uC1, uC2, smoothstep(0.25, 0.75, h)); albedo = mix(albedo, uC3, cr * 0.22);
    float lon = atan(vP.z, vP.x), lat = vP.y;
    float wave = sin(lon * 7.0 + fbm(q * 2.6) * 5.0 + uTime * 0.22) * 0.5 + 0.5;
    float belt = exp(-pow((abs(lat) - 0.64) / 0.075, 2.0)) + 0.5 * exp(-pow((abs(lat) - 0.82) / 0.055, 2.0));
    float curtain = smoothstep(0.52, 0.95, wave) * belt;
    vec3 ac = mix(vec3(0.14, 0.62, 0.52), vec3(0.40, 0.34, 0.78), smoothstep(0.58, 0.9, abs(lat)));
    emis += ac * curtain * (0.56 + 0.18 * sin(uTime * 0.8 + lon * 2.0)); spec = 0.35; shin = 70.0;
  } else if (uKind < 9.5) {                // forge: dark industrial crust split by thin molten veins and sparse embers
    h = fbm(q * 2.0); float ridge = abs(fbm(q * 5.0 + 1.0) * 2.0 - 1.0);
    float cracks = pow(1.0 - smoothstep(0.0, 0.026, ridge), 1.5); float sear = 1.0 - smoothstep(0.0, 0.12, ridge);
    float ember = pow(max(0.0, fbm(q * 10.0 + vec3(0.0, uTime * 0.02, 0.0)) - 0.66) * 3.2, 3.0);
    albedo = mix(uC1, uC2, smoothstep(0.2, 0.8, h)); albedo *= 1.0 - 0.3 * sear;
    emis = uC3 * (cracks * (1.0 + 0.25 * sin(uTime * 0.9 + h * 14.0)) + sear * 0.04 + ember * 0.45);
    h = h - cracks * 0.5; spec = 0.08;
  } else {                                 // data: deep silicon world traced with broken luminous circuit traces and pulses
    h = fbm(q * 2.2); float lon = atan(vP.z, vP.x); float lat = asin(clamp(vP.y, -1.0, 1.0));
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
    } else if (w < 6.5) {                   // orbital band
      emis += uC3 * exp(-pow(lat / 0.055, 2.0)) * 0.28;
    } else if (w < 7.5) {                   // waves
      float wv = sin(lat * 38.0 + fbm(q * 3.0) * 8.0 + uTime * 0.55);
      albedo *= 0.9 + 0.1 * wv; spec += 0.14;
    } else if (w < 8.5) {                   // scanning beam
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
  col = col / (1.0 + col * 0.42);
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}`

export function makePlanetMaterial(kind: PlanetKind, variant: number, galaxy: THREE.Color, seed: number, sun: THREE.Color, oct = 4, fx = true, lightPosition = new THREE.Vector3(0, 0, 0), weatherIndex = -1) {
  // Galaxy colour nudges the hue only, keeping lightness fixed: a linear-space lerp would wash dark crusts out to grey.
  const s = styleFor(kind, variant), accent = kind === 'lava' || kind === 'forge'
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
    uKind: { value: KIND_ID[kind] }, uSeed: { value: seed }, uTime: { value: 0 }, uBump: { value: fx ? s.bump : 0 }, uAtm: { value: s.atmK },
    uWeather: { value: fx ? weatherIndex : -1 },
    uC1: { value: tint(s.c1) }, uC2: { value: tint(s.c2) }, uC3: { value: tint(s.c3, accent ? 0 : 0.02) }, uSun: { value: sun.clone() }, uAtmC: { value: new THREE.Color(s.atm) }, uLightPosition: { value: lightPosition.clone() },
  } })
}

/** Halo beyond the limb: day-side only, fading to nothing at the outer edge (back-faces of a larger sphere). */
export function makeHalo(kind: PlanetKind, variant: number, scale: number, lightPosition = new THREE.Vector3(0, 0, 0)) {
  const s = styleFor(kind, variant)
  return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.BackSide, blending: THREE.AdditiveBlending,
    uniforms: { uColor: { value: new THREE.Color(s.atm) }, uK: { value: s.atmK * 0.72 }, uInner: { value: Math.sqrt(1 - 1 / (scale * scale)) }, uLightPosition: { value: lightPosition.clone() } },
    vertexShader: `varying vec3 vWN; varying vec3 vWP; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vWP = w.xyz; vWN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `varying vec3 vWN; varying vec3 vWP; uniform vec3 uColor; uniform float uK, uInner;
      void main(){ vec3 V = normalize(cameraPosition - vWP), L = normalize(-vWP); float q = clamp(-dot(vWN, V) / uInner, 0.0, 1.0);
        float lit = smoothstep(-0.4, 0.6, dot(vWN, L)); float i = pow(q, 2.6) * lit * uK; gl_FragColor = vec4(uColor * i, i);
        #include <colorspace_fragment>
      }` })
}

/** Cloud deck (terran and storm worlds): lit, drifting, with storm swirls on storm worlds. */
export function makeCloudMaterial(seed: number, sun: THREE.Color, oct = 4, lightPosition = new THREE.Vector3(0, 0, 0), storm = 0) {
  return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, defines: { OCT: oct }, uniforms: { uSeed: { value: seed }, uTime: { value: 0 }, uSun: { value: sun.clone() }, uLightPosition: { value: lightPosition.clone() }, uStorm: { value: storm } },
    vertexShader: VERT, fragmentShader: `precision highp float; varying vec3 vP; varying vec3 vWP; varying vec3 vWN; uniform float uSeed, uTime, uStorm; uniform vec3 uSun, uLightPosition;
      ${NOISE_GLSL}
      void main(){ vec3 N = normalize(vWN), L = normalize(uLightPosition - vWP); float lon = atan(vP.z, vP.x);
        float c = fbm(vP * 3.2 + uSeed * 1.3 + vec3(uTime * 0.005, 0.0, uTime * 0.003));
        float swirl = 0.5 + 0.5 * sin(lon * 3.0 + vP.y * 14.0 + uTime * 0.08);
        c = smoothstep(0.48, 0.72, c + uStorm * swirl * 0.12) * (0.68 + 0.32 * fbm(vP * 9.0));
        float diff = smoothstep(-0.12, 0.5, dot(N, L)); vec3 col = vec3(1.0) * uSun * (diff * 1.45 + 0.02);
        col = mix(col, vec3(0.62, 0.72, 0.84) * uSun, uStorm * 0.35 * (1.0 - diff));
        gl_FragColor = vec4(col, c * (0.86 + 0.08 * uStorm));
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

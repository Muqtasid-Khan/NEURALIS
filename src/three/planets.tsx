import * as THREE from 'three'
import { NOISE_GLSL } from './cosmos'

/** Physical identities. Each is a different surface model in the shader, not a recoloured sphere. */
export type PlanetKind = 'rocky' | 'terran' | 'gas' | 'ice' | 'lava' | 'desert'
const KIND_ID: Record<PlanetKind, number> = { rocky: 0, terran: 1, gas: 2, ice: 3, lava: 4, desert: 5 }
const SEQUENCE: PlanetKind[] = ['terran', 'gas', 'rocky', 'ice', 'desert', 'lava', 'gas', 'terran', 'rocky', 'ice', 'desert', 'gas']
const hashId = (id: string) => { let h = 2166136261; for (let i = 0; i < id.length; i++) { h ^= id.charCodeAt(i); h = Math.imul(h, 16777619) } return h >>> 0 }
export interface PlanetVisual {
  kind: PlanetKind; variant: number; seed: number; shape: number; spin: number;
  axis: 0 | 1 | 2; wobble: number; wobbleRate: number; phase: number;
  ringed: boolean; ringTilt: number; tilt: number;
}
/** Stable identity from the planet ID: no two course planets share the same seed or animation signature. */
export function visualFor(id: string, galaxyIndex: number, index: number): PlanetVisual {
  const h = hashId(id), mix = (h ^ Math.imul(galaxyIndex + 1, 0x9e3779b1) ^ Math.imul(index + 17, 0x85ebca6b)) >>> 0
  const unit = (n: number) => ((mix >>> (n % 24)) ^ Math.imul(mix, n + 31)) >>> 0
  const signed = (n: number) => (unit(n) / 0xffffffff) * 2 - 1
  return {
    kind: SEQUENCE[mix % SEQUENCE.length], variant: mix, seed: mix * 0.0001,
    shape: unit(3) % 8, spin: signed(5) * (0.09 + (unit(7) % 100) / 520),
    axis: (unit(11) % 3) as 0 | 1 | 2, wobble: 0.008 + (unit(13) % 30) / 1000,
    wobbleRate: 0.25 + (unit(17) % 100) / 45, phase: (unit(19) % 6283) / 1000,
    ringed: unit(23) % 5 < 2, ringTilt: signed(29) * 0.7,
    tilt: signed(31) * 0.75,
  }
}
export const kindFor = (galaxyIndex: number, i: number, id?: string): PlanetKind => id ? visualFor(id, galaxyIndex, i).kind : SEQUENCE[(i + galaxyIndex * 3) % SEQUENCE.length]
export const SIZE_FACTOR: Record<PlanetKind, number> = { gas: 1.35, terran: 1.0, rocky: 0.78, ice: 0.9, desert: 0.88, lava: 0.82 }

interface Style { c1: string; c2: string; c3: string; atm: string; atmK: number; bump: number; spin: number; clouds: number }
const GAS: Style[] = [
  { c1: '#c9a36b', c2: '#8f6a45', c3: '#ead7b4', atm: '#e8c58f', atmK: 0.45, bump: 0, spin: 0.35, clouds: 0 },
  { c1: '#7f9cc0', c2: '#46678f', c3: '#d6e4f0', atm: '#a9c8ec', atmK: 0.5, bump: 0, spin: 0.3, clouds: 0 },
  { c1: '#b9855f', c2: '#6f4a3a', c3: '#e6c9a8', atm: '#e0a77a', atmK: 0.4, bump: 0, spin: 0.4, clouds: 0 },
]
const STYLE: Record<Exclude<PlanetKind, 'gas'>, Style> = {
  rocky: { c1: '#4f4740', c2: '#8a7968', c3: '#c0ad94', atm: '#bba58a', atmK: 0.0, bump: 2.2, spin: 0.12, clouds: 0 },
  terran: { c1: '#0e3a70', c2: '#3b6a3a', c3: '#8b7b56', atm: '#6aaeff', atmK: 1.0, bump: 0.7, spin: 0.16, clouds: 1 },
  ice: { c1: '#9cc2db', c2: '#e2eff7', c3: '#6f9cc0', atm: '#bcd9ff', atmK: 0.5, bump: 0.8, spin: 0.14, clouds: 0 },
  lava: { c1: '#3a2018', c2: '#5c2d22', c3: '#ff6a2a', atm: '#ff7a40', atmK: 0.3, bump: 1.6, spin: 0.1, clouds: 0 },
  desert: { c1: '#b87a4b', c2: '#7c4a2c', c3: '#dcab78', atm: '#e8a070', atmK: 0.35, bump: 1.2, spin: 0.13, clouds: 0 },
}
export const styleFor = (kind: PlanetKind, variant: number): Style => {
  const base = kind === 'gas' ? GAS[variant % GAS.length] : STYLE[kind]
  const hueShift = ((variant >>> 3) % 360) / 360
  const rotate = (hex: string, offset = 0) => {
    const color = new THREE.Color(hex), hsl = { h: 0, s: 0, l: 0 }
    color.getHSL(hsl); color.setHSL((hsl.h + hueShift + offset + 1) % 1, hsl.s, hsl.l); return '#' + color.getHexString()
  }
  return { ...base, c1: rotate(base.c1), c2: rotate(base.c2, 0.035), c3: rotate(base.c3, 0.07), atm: rotate(base.atm, 0.12) }
}
/** Rings: gas giants usually, ice worlds sometimes, otherwise rare. */
export const hasRing = (kind: PlanetKind, i: number) => kind === 'gas' ? i % 3 !== 2 : kind === 'ice' ? i % 2 === 0 : i % 7 === 3

/** Per-planet low-poly/organic silhouette. Built once per planet, never per frame. */
export function makePlanetGeometry(radius: number, segments: number, shape: number, seed: number) {
  const geometry = new THREE.SphereGeometry(radius, segments, Math.max(16, Math.round(segments * 0.75)))
  const position = geometry.getAttribute('position') as THREE.BufferAttribute
  const phase = (seed % 997) * 0.017
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), y = position.getY(i), z = position.getZ(i)
    const n = Math.sin(x * 13.1 + phase) * Math.sin(y * 9.7 - phase * 0.7) * Math.cos(z * 11.3 + phase * 0.4)
    const wave = Math.sin(y * 18 + phase) * Math.cos(Math.atan2(z, x) * 5 + phase)
    let sx = 1, sy = 1, sz = 1, ripple = 0.018 * n
    switch (shape) {
      case 1: sy = 0.72; ripple += 0.012 * wave; break
      case 2: sy = 1.28; ripple += 0.01 * wave; break
      case 3: sx = 0.82; sz = 1.18; ripple += 0.014 * n; break
      case 4: ripple += 0.045 * Math.sin(x * 23 + y * 17 + z * 19 + phase); break
      case 5: ripple += 0.055 * Math.pow(Math.max(0, Math.sin(Math.atan2(z, x) * 6 + phase)), 2) * (0.4 + Math.abs(y)); break
      case 6: ripple += 0.04 * Math.sin(y * 28 + phase) * (0.4 + Math.abs(x * z)); break
      case 7: sx = 0.9 + 0.08 * Math.sin(phase); sz = 0.9 + 0.08 * Math.cos(phase); ripple += 0.065 * n + 0.025 * wave; break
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
uniform float uKind, uSeed, uTime, uBump, uAtm; uniform vec3 uC1, uC2, uC3, uSun, uAtmC, uLightPosition;
${NOISE_GLSL}
vec3 bumpN(vec3 N, vec3 P, float hh, float k){
  vec3 dpx = dFdx(P), dpy = dFdy(P); float dhx = dFdx(hh), dhy = dFdy(hh);
  vec3 r1 = cross(dpy, N), r2 = cross(N, dpx); float det = dot(dpx, r1);
  vec3 g = sign(det) * (dhx * r1 + dhy * r2); return normalize(abs(det) * N - k * g);
}
void main(){
  vec3 N = normalize(vWN), V = normalize(cameraPosition - vWP), L = normalize(uLightPosition - vWP);
  vec3 q = vP * 1.0 + uSeed; vec3 albedo; vec3 emis = vec3(0.0); float h = 0.0, spec = 0.0, shin = 40.0;
  if (uKind < 0.5) {                       // rocky: ridged, cratered highlands
    h = fbm(q * 2.2); float rg = 1.0 - abs(fbm(q * 4.5 + 3.0) * 2.0 - 1.0); float cr = smoothstep(0.58, 0.64, fbm(q * 6.5));
    h = h * 0.65 + rg * 0.3 - cr * 0.12; albedo = mix(uC1, uC2, smoothstep(0.3, 0.8, h)); albedo = mix(albedo, uC3, smoothstep(0.72, 0.95, rg) * 0.45); spec = 0.04;
  } else if (uKind < 1.5) {                // terran: oceans, continents, ice caps
    h = fbm(q * 2.3); float land = smoothstep(0.5, 0.515, h); float lat = abs(vP.y);
    vec3 ocean = mix(uC1 * 0.28, uC1, smoothstep(0.2, 0.5, h)); vec3 lc = mix(uC2, uC3, smoothstep(0.52, 0.78, h + (fbm(q * 5.5) - 0.5) * 0.3));
    lc = mix(lc, lc * 0.6, smoothstep(0.6, 0.0, lat) * 0.0 + 0.0);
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
  } else if (uKind < 4.5) {                // lava: cold basalt crust with glowing fractures (also visible on the night side)
    h = fbm(q * 2.4); float cr = smoothstep(0.7, 0.93, 1.0 - abs(fbm(q * 3.4 + 1.0) * 2.0 - 1.0)); albedo = mix(uC1, uC2, h);
    emis = uC3 * cr * (1.2 + 0.4 * sin(uTime * 0.7 + h * 12.0)); h = h - cr * 0.5; spec = 0.05;
  } else {                                 // desert: wind-stretched dunes and mineral staining
    float d = fbm(vec3(q.x * 2.0, q.y * 10.0, q.z * 2.0)); albedo = mix(uC1, uC2, d); albedo = mix(albedo, uC3, smoothstep(0.5, 0.8, fbm(q * 3.0)) * 0.7); h = d * 0.6; spec = 0.03;
  }
  if (uBump > 0.0) N = bumpN(N, vWP, h, uBump * 0.1);
  float ndl = dot(N, L); float diff = max(0.0, (ndl + 0.1) / 1.1); diff = diff * diff * (3.0 - 2.0 * diff) * 0.55 + diff * 0.45;
  float sunPow = clamp(5.0 / (1.0 + length(vWP) * 0.45), 0.65, 1.15);
  vec3 H = normalize(L + V); float sp = pow(max(dot(N, H), 0.0), shin) * spec * step(0.0, ndl);
  vec3 col = albedo * uSun * diff * sunPow * 1.0 + uSun * sp * 0.6 + albedo * vec3(0.05, 0.06, 0.085) + emis;      // faint cool ambient keeps the night side readable against space
  float fr = pow(1.0 - max(dot(normalize(vWN), V), 0.0), 3.0);                       // atmospheric scattering: blue day-side limb, warm near the terminator
  float lit = smoothstep(-0.25, 0.5, dot(normalize(vWN), L)); float twi = smoothstep(0.45, 0.0, dot(normalize(vWN), L)) * smoothstep(-0.3, 0.05, dot(normalize(vWN), L));
  col += mix(uAtmC, vec3(1.0, 0.5, 0.28), twi * 0.6) * fr * lit * uAtm * 1.25;
  col = col / (1.0 + col * 0.45);                                                   // soft shoulder: no clipped whites
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}`

export function makePlanetMaterial(kind: PlanetKind, variant: number, galaxy: THREE.Color, seed: number, sun: THREE.Color, oct = 4, fx = true, lightPosition = new THREE.Vector3(0, 0, 0)) {
  const s = styleFor(kind, variant), tint = (hex: string, k = 0.1) => new THREE.Color(hex).lerp(galaxy, kind === 'lava' ? 0 : k)
  return new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, defines: { OCT: oct }, uniforms: {
    uKind: { value: KIND_ID[kind] }, uSeed: { value: seed }, uTime: { value: 0 }, uBump: { value: fx ? s.bump : 0 }, uAtm: { value: s.atmK },
    uC1: { value: tint(s.c1) }, uC2: { value: tint(s.c2) }, uC3: { value: tint(s.c3, kind === 'lava' ? 0 : 0.05) }, uSun: { value: sun.clone() }, uAtmC: { value: new THREE.Color(s.atm) }, uLightPosition: { value: lightPosition.clone() },
  } })
}

/** Halo beyond the limb: day-side only, fading to nothing at the outer edge (back-faces of a larger sphere). */
export function makeHalo(kind: PlanetKind, variant: number, scale: number, lightPosition = new THREE.Vector3(0, 0, 0)) {
  const s = styleFor(kind, variant)
  return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.BackSide, blending: THREE.AdditiveBlending,
    uniforms: { uColor: { value: new THREE.Color(s.atm) }, uK: { value: s.atmK * 0.9 }, uInner: { value: Math.sqrt(1 - 1 / (scale * scale)) }, uLightPosition: { value: lightPosition.clone() } },
    vertexShader: `varying vec3 vWN; varying vec3 vWP; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vWP = w.xyz; vWN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `varying vec3 vWN; varying vec3 vWP; uniform vec3 uColor; uniform float uK, uInner;
      void main(){ vec3 V = normalize(cameraPosition - vWP), L = normalize(-vWP); float q = clamp(-dot(vWN, V) / uInner, 0.0, 1.0);
        float lit = smoothstep(-0.35, 0.55, dot(vWN, L)); float i = pow(q, 3.0) * lit * uK; gl_FragColor = vec4(uColor * i, i);
        #include <colorspace_fragment>
      }` })
}

/** Cloud deck (terran worlds): lit, drifting, casting a soft shadow tone. */
export function makeCloudMaterial(seed: number, sun: THREE.Color, oct = 4, lightPosition = new THREE.Vector3(0, 0, 0)) {
  return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, defines: { OCT: oct }, uniforms: { uSeed: { value: seed }, uTime: { value: 0 }, uSun: { value: sun.clone() }, uLightPosition: { value: lightPosition.clone() } },
    vertexShader: VERT, fragmentShader: `precision highp float; varying vec3 vP; varying vec3 vWP; varying vec3 vWN; uniform float uSeed, uTime; uniform vec3 uSun, uLightPosition;
      ${NOISE_GLSL}
      void main(){ vec3 N = normalize(vWN), L = normalize(uLightPosition - vWP); float c = fbm(vP * 3.3 + uSeed * 1.3 + vec3(uTime * 0.004)); c = smoothstep(0.5, 0.74, c) * (0.65 + 0.35 * fbm(vP * 9.0));
        float diff = smoothstep(-0.12, 0.5, dot(N, L)); vec3 col = vec3(1.0) * uSun * (diff * 1.45 + 0.02); gl_FragColor = vec4(col, c * 0.88);
        #include <colorspace_fragment>
      }` })
}

/** Ring system: procedural bands and a Cassini-style gap; lit by the sun and darkened inside the planet's shadow. */
export const PLANET_RING_INNER = 1.48
export const PLANET_RING_OUTER = 2.48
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
        float edge = smoothstep(0.0, 0.018, t) * (1.0 - smoothstep(0.975, 1.0, t));
        float grain = fbm(vec3(t * 28.0, uSeed * 0.013, 0.7));
        float fineBands = 0.58 + 0.18 * sin(t * 430.0 + grain * 5.0 + uSeed)
          + 0.11 * sin(t * 1180.0 - grain * 8.0);
        float gapA = 1.0 - 0.94 * (1.0 - smoothstep(0.002, 0.009, abs(t - 0.34)));
        float gapB = 1.0 - 0.88 * (1.0 - smoothstep(0.002, 0.007, abs(t - 0.68)));
        float gapC = 1.0 - 0.72 * (1.0 - smoothstep(0.001, 0.005, abs(t - 0.86)));
        float density = edge * fineBands * (0.78 + 0.22 * grain) * gapA * gapB * gapC;
        vec3 C = vCen, L = normalize(uLightPosition - C); float tt = dot(C - vWP, L); float shadow = 1.0;
        if (tt > 0.0) { float d = length(vWP + L * tt - C); shadow = smoothstep(uR * 0.96, uR * 1.08, d); }
        float lit = 0.28 + 0.72 * abs(dot(normalize(vWN), L));
        vec3 tint = uColor * (0.72 + 0.42 * grain) * lit * (0.18 + 0.82 * shadow);
        float alpha = density * 0.46;
        gl_FragColor = vec4(tint, alpha);
        #include <colorspace_fragment>
      }` })
}

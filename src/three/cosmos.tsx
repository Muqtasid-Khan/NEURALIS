import { useMemo, useRef } from 'react'
import { useDisposable } from './dispose'
import { useFrame, useThree } from '@react-three/fiber'
import { Billboard } from '@react-three/drei'
import * as THREE from 'three'
import { rng, gauss } from '../ml/core'
import { GALAXY_RADIUS as R, GalaxyKind, CORE_SIZE } from './layout'

const TAU = Math.PI * 2
/** Shared depth-of-field state: sprites far from `focus` bloom and soften by `amount` (0..1). Driven by CameraRig. */
export const dof = { focus: { value: 10 }, amount: { value: 0 }, max: { value: 1 } }
/** Largest on-screen sprite diameter in px; the main overdraw control (set per graphics tier). */
export const spriteCap = { value: 64 }
/** Sprites stop growing closer than this distance (stars are point sources). Without it a sprite's area grows as 1/distance², so flying toward a galaxy multiplied the fill cost by up to ~30x. */
export const spriteNear = { value: 10 }

/* ---------- Nebula backdrop: a procedural fbm-noise sky that follows the camera (infinitely distant) ---------- */
export const NOISE_GLSL = `
#ifndef OCT
#define OCT 5
#endif
float h31(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float vnoise(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h31(i), h31(i + vec3(1,0,0)), f.x), mix(h31(i + vec3(0,1,0)), h31(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(h31(i + vec3(0,0,1)), h31(i + vec3(1,0,1)), f.x), mix(h31(i + vec3(0,1,1)), h31(i + vec3(1,1,1)), f.x), f.y), f.z); }
float fbm(vec3 p){ float a = 0.5, s = 0.0; for (int i = 0; i < OCT; i++) { s += a * vnoise(p); p = p * 2.03 + vec3(1.7, 9.2, 3.1); a *= 0.5; } return s; }`
const NEB_V = `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`
const NEB_F = `varying vec3 vDir; uniform float uTime, uSeed, uAmt; uniform vec3 uA, uB;
${NOISE_GLSL}
void main(){
  vec3 p = vDir * 2.2 + vec3(uSeed, uSeed * 0.37, uSeed * 0.71) + vec3(uTime * 0.004);
  float d = fbm(p), d2 = fbm(p * 1.7 + 5.0);
  float cloud = smoothstep(0.42, 0.86, d) * smoothstep(0.30, 0.80, d2);
  float band = exp(-pow(vDir.y * 2.2 + 0.15 * sin(vDir.x * 3.0), 2.0));
  vec3 col = vec3(0.001, 0.003, 0.007) + uA * cloud * uAmt * (0.55 + 0.9 * band) + uB * pow(smoothstep(0.5, 0.9, d2), 2.0) * uAmt * 0.6;
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}`
/** Nebula sky, baked ONCE on the CPU into a small equirectangular texture (no per-frame noise on the GPU), then drifted by rotation. */
function bakeNebula(a: THREE.Color, b: THREE.Color, seed: number, amount: number, W = 384, H = 192) {
  const hash = (x: number, y: number, z: number) => { const v = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return v - Math.floor(v) }
  const vn = (x: number, y: number, z: number) => {
    const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z); let fx = x - ix, fy = y - iy, fz = z - iz
    fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); fz = fz * fz * (3 - 2 * fz)
    const l = (a0: number, b0: number, t: number) => a0 + (b0 - a0) * t
    return l(l(l(hash(ix, iy, iz), hash(ix + 1, iy, iz), fx), l(hash(ix, iy + 1, iz), hash(ix + 1, iy + 1, iz), fx), fy), l(l(hash(ix, iy, iz + 1), hash(ix + 1, iy, iz + 1), fx), l(hash(ix, iy + 1, iz + 1), hash(ix + 1, iy + 1, iz + 1), fx), fy), fz)
  }
  const fbm = (x: number, y: number, z: number) => { let amp = 0.5, sum = 0; for (let i = 0; i < 4; i++) { sum += amp * vn(x, y, z); x = x * 2.03 + 1.7; y = y * 2.03 + 9.2; z = z * 2.03 + 3.1; amp *= 0.5 } return sum }
  const ss = (e0: number, e1: number, x: number) => { const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t) }
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const ctx = cv.getContext('2d')!, img = ctx.createImageData(W, H)
  const enc = (v: number) => Math.round(255 * Math.min(1, Math.max(0, v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055)))
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const lon = (i / W) * Math.PI * 2, lat = (0.5 - j / H) * Math.PI, dx = Math.cos(lat) * Math.cos(lon), dy = Math.sin(lat), dz = Math.cos(lat) * Math.sin(lon)
    const px = dx * 2.2 + seed, py = dy * 2.2 + seed * 0.37, pz = dz * 2.2 + seed * 0.71
    const d = fbm(px, py, pz), d2 = fbm(px * 1.7 + 5, py * 1.7 + 5, pz * 1.7 + 5)
    const cloud = ss(0.42, 0.86, d) * ss(0.3, 0.8, d2), band = Math.exp(-Math.pow(dy * 2.2 + 0.15 * Math.sin(dx * 3), 2)), k2 = Math.pow(ss(0.5, 0.9, d2), 2) * amount * 0.6, k1 = cloud * amount * (0.55 + 0.9 * band)
    const o = (j * W + i) * 4
    img.data[o] = enc(0.001 + a.r * k1 + b.r * k2); img.data[o + 1] = enc(0.003 + a.g * k1 + b.g * k2); img.data[o + 2] = enc(0.007 + a.b * k1 + b.b * k2); img.data[o + 3] = 255
  }
  ctx.putImageData(img, 0, 0); const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.wrapS = THREE.RepeatWrapping; return tex
}
export function Nebula({ a, b, seed, amount = 0.2, reduced }: { a: string; b: string; seed: number; amount?: number; reduced: boolean }) {
  const mesh = useRef<THREE.Mesh>(null)
  const tex = useDisposable(() => bakeNebula(new THREE.Color(a), new THREE.Color(b), seed, amount), [a, b, seed, amount])
  useFrame(({ camera }, dt) => { const m = mesh.current; if (!m) return; m.position.copy(camera.position); if (!reduced) m.rotation.y += dt * 0.003 })
  return <mesh ref={mesh} renderOrder={-10} frustumCulled={false}><sphereGeometry args={[50, 48, 24]} /><meshBasicMaterial map={tex} side={THREE.BackSide} depthWrite={false} toneMapped={false} fog={false} /></mesh>
}

/* ---------- Soft round additive sprites with per-point differential rotation, twinkle and depth-of-field ---------- */
const PT_V = `attribute vec3 aColor; attribute float aSize; attribute float aOmega;
uniform float uPx, uTime, uFocus, uDof, uCap, uNear; varying vec3 vC; varying float vBlur;
void main(){
  float a = uTime * aOmega, c = cos(a), s = sin(a);
  vec3 p = vec3(position.x * c - position.z * s, position.y, position.x * s + position.z * c);
  vec4 mv = modelViewMatrix * vec4(p, 1.0); float dist = max(-mv.z, 0.1);
  float blur = uDof * clamp(abs(dist - uFocus) / max(uFocus, 0.5), 0.0, 2.5) * 0.5;
  float tw = 1.0 + 0.16 * sin(uTime * 2.3 + position.x * 91.7 + position.y * 57.3 + position.z * 33.1);
  gl_PointSize = clamp(aSize * tw * (1.0 + blur) * uPx / max(dist, uNear), 1.0, uCap);
  vBlur = blur; vC = aColor; gl_Position = projectionMatrix * mv;
}`
const PT_F = `varying vec3 vC; varying float vBlur; uniform float uOpacity;
void main(){ float d = length(gl_PointCoord - 0.5) * 2.0; if (d > 1.0) discard; float a = pow(1.0 - d, 2.2);
  gl_FragColor = vec4(vC * 1.7, a * uOpacity / (1.0 + vBlur * vBlur * 0.7));
  #include <colorspace_fragment>
}`
export function useSpriteMaterial(opacity = 0.9, reduced = false) {
  const mat = useDisposable(() => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: PT_V, fragmentShader: PT_F,
    uniforms: { uPx: { value: 60 }, uTime: { value: 0 }, uOpacity: { value: opacity }, uFocus: dof.focus, uDof: dof.amount, uCap: spriteCap, uNear: spriteNear } }), [opacity])
  const h = useThree(s => s.size.height), dpr = useThree(s => s.viewport.dpr)
  mat.uniforms.uPx.value = h * dpr * 0.058
  useFrame(({ clock }) => { mat.uniforms.uTime.value = reduced ? 0 : clock.elapsedTime })
  return mat
}

interface Buf { p: number[]; c: number[]; s: number[]; o: number[] }
const push = (b: Buf, x: number, y: number, z: number, col: THREE.Color, size: number, omega: number) => { b.p.push(x, y, z); b.c.push(col.r, col.g, col.b); b.s.push(size); b.o.push(omega) }
function toGeometry(b: Buf) {
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3)); g.setAttribute('aColor', new THREE.Float32BufferAttribute(b.c, 3))
  g.setAttribute('aSize', new THREE.Float32BufferAttribute(b.s, 1)); g.setAttribute('aOmega', new THREE.Float32BufferAttribute(b.o, 1))
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 400); return g
}
const newBuf = (): Buf => ({ p: [], c: [], s: [], o: [] })
const hsl = (c: THREE.Color) => { const o = { h: 0, s: 0, l: 0 }; c.getHSL(o); return o }
const shift = (c: THREE.Color, dh: number, s = 0.7, l = 0.68) => new THREE.Color().setHSL((hsl(c).h + dh + 1) % 1, s, l)
const unit = (r: () => number, out: THREE.Vector3) => out.set(gauss(r), gauss(r), gauss(r)).normalize()

interface SpiralOpts { count: number; radius: number; arms: number; twist: number; bulge: number; thick: number; center?: [number, number, number]; rx?: number; rz?: number; omega?: (rad: number) => number; base: THREE.Color; warm: THREE.Color; knot: THREE.Color; knots?: number }
/** Logarithmic spiral disc with bulge; reused (with different parameters and transforms) by several galaxy kinds. */
function spiral(b: Buf, r: () => number, o: SpiralOpts) {
  const c = new THREE.Color(), e = new THREE.Euler(o.rx ?? 0, 0, o.rz ?? 0), v = new THREE.Vector3(), [cx, cy, cz] = o.center ?? [0, 0, 0]
  for (let i = 0; i < o.count; i++) {
    const inBulge = r() < o.bulge; let rad: number, ang: number, y: number
    if (inBulge) { rad = Math.abs(gauss(r)) * 0.26 * o.radius; ang = r() * TAU; y = gauss(r) * 0.16 * o.radius * Math.max(0.2, 1 - rad / o.radius) }
    else { rad = (0.08 + Math.pow(r(), 0.65) * 0.92) * o.radius; const t = rad / o.radius; ang = (o.arms > 0 ? (i % o.arms) * (TAU / o.arms) + t * o.twist * Math.PI : r() * TAU) + gauss(r) * (0.26 - 0.16 * t); y = gauss(r) * o.thick * o.radius * (1 - 0.7 * t) }
    const t = Math.min(1, rad / o.radius); c.copy(o.warm).lerp(o.base, Math.min(1, t * 1.5)).multiplyScalar(0.55 + 0.45 * (1 - t * 0.6))
    const knot = !inBulge && r() < (o.knots ?? 0.05); if (knot) c.lerp(o.knot, 0.65)
    v.set(Math.cos(ang) * rad, y, Math.sin(ang) * rad).applyEuler(e)
    push(b, v.x + cx, v.y + cy, v.z + cz, c, inBulge ? 0.5 + r() * 0.7 : knot ? 1.6 + r() * 1.4 : 0.45 + r() * r() * 1.9, o.omega ? o.omega(rad) : 0)
  }
}

/** One generator per galaxy kind, each with its own silhouette, palette and motion. */
export function galaxyGeometry(kind: GalaxyKind, color: string, seed: number, count: number) {
  const r = rng(seed * 31 + 7), b = newBuf(), base = new THREE.Color(color), warm = new THREE.Color('#ffd9a8'), cool = shift(base, 0.08), alt = shift(base, 0.5, 0.5, 0.65), knot = new THREE.Color('#bfe0ff'), c = new THREE.Color(), v = new THREE.Vector3()
  const diff = (rad: number) => 0.16 / (0.2 + rad / R)                      // differential rotation: inner stars orbit faster
  switch (kind) {
    case 'grand-spiral': spiral(b, r, { count, radius: R, arms: 2, twist: 1.9, bulge: 0.2, thick: 0.06, base, warm, knot, omega: diff }); break
    case 'barred': {
      const ang0 = 0.35, ca = Math.cos(ang0), sa = Math.sin(ang0), pat = 0.09                              // bar + arms rotate as a rigid pattern
      for (let i = 0; i < count; i++) {
        const u = r()
        if (u < 0.18) { const rad = Math.abs(gauss(r)) * 0.24 * R, a = r() * TAU; c.copy(warm).lerp(base, 0.2); push(b, Math.cos(a) * rad, gauss(r) * 0.12 * R * (1 - rad / R), Math.sin(a) * rad, c, 0.5 + r() * 0.7, pat) }
        else if (u < 0.42) { const x = (r() * 2 - 1) * 0.6 * R, z = gauss(r) * 0.055 * R * (1 + Math.abs(x) / R); c.copy(warm).lerp(base, Math.abs(x) / R * 0.8); push(b, x * ca - z * sa, gauss(r) * 0.05 * R, x * sa + z * ca, c, 0.5 + r() * r() * 1.6, pat) }
        else { const t = 0.55 + r() * 0.45, rad = t * R, ang = ang0 + (i % 2) * Math.PI + (t - 0.55) * 2.5 * Math.PI * 0.9 + gauss(r) * 0.18, kn = r() < 0.06; c.copy(base).lerp(warm, 0.25 * (1 - t)); if (kn) c.lerp(knot, 0.6)
          push(b, Math.cos(ang) * rad, gauss(r) * 0.05 * R * (1 - 0.5 * t), Math.sin(ang) * rad, c, kn ? 1.6 + r() * 1.4 : 0.45 + r() * r() * 1.9, pat) }
      } break }
    case 'elliptical':
      for (let i = 0; i < count; i++) {                                                                    // smooth triaxial halo, very dense core, old (warm) population
        const rad = R * 0.95 * Math.pow(r(), 1.9); unit(r, v).multiply(new THREE.Vector3(1, 0.7, 0.85)).multiplyScalar(rad); const t = rad / R
        c.copy(warm).lerp(base, 0.2 + t * 0.5).multiplyScalar(0.5 + 0.5 * (1 - t * 0.5)); const blue = r() < 0.03; if (blue) c.lerp(knot, 0.6)
        push(b, v.x, v.y, v.z, c, blue ? 1.6 : 0.4 + r() * r() * 1.5, 0.05)
      } break
    case 'ring':
      for (let i = 0; i < count; i++) {                                                                    // collisional ring: bright blue ring around a small yellow nucleus
        const u = r()
        if (u < 0.15) { const rad = Math.abs(gauss(r)) * 0.2 * R, a = r() * TAU; c.copy(warm); push(b, Math.cos(a) * rad, gauss(r) * 0.08 * R, Math.sin(a) * rad, c, 0.5 + r() * 0.8, 0.1) }
        else if (u < 0.25) { const rad = (0.2 + r() * 0.45) * R, a = r() * TAU; c.copy(warm).multiplyScalar(0.35); push(b, Math.cos(a) * rad, gauss(r) * 0.03 * R, Math.sin(a) * rad, c, 0.5, 0.1) }
        else { const clump = r() < 0.4 ? Math.floor(r() * 7) * (TAU / 7) + gauss(r) * 0.14 : r() * TAU, rad = R * (0.8 + gauss(r) * 0.055); const kn = r() < 0.07
          c.copy(cool).lerp(base, 0.4); if (kn) c.lerp(knot, 0.7); push(b, Math.cos(clump) * rad, gauss(r) * 0.03 * R, Math.sin(clump) * rad, c, kn ? 1.8 + r() * 1.6 : 0.5 + r() * r() * 2, 0.12) }
      } break
    case 'nebula': {                                                                                       // volumetric emission nebula: random-walk filaments of soft clouds with embedded young stars
      const steps = Math.round(40 * count / 7000)
      for (let f = 0; f < 10; f++) {
        const p = unit(r, new THREE.Vector3()).multiplyScalar(R * 0.9 * Math.cbrt(r())), d = unit(r, new THREE.Vector3()), tint = f % 3 === 0 ? alt : f % 3 === 1 ? cool : base
        for (let k = 0; k < steps; k++) {
          p.addScaledVector(d, 0.1 * R); d.add(new THREE.Vector3(gauss(r), gauss(r), gauss(r)).multiplyScalar(0.3)).normalize(); p.multiplyScalar(p.length() > R * 1.2 ? 0.95 : 1)
          const w = Math.sin((k / steps) * Math.PI)
          c.copy(tint).multiplyScalar(0.016 + 0.02 * w); push(b, p.x + gauss(r) * 0.09 * R, p.y + gauss(r) * 0.08 * R * 0.6, p.z + gauss(r) * 0.09 * R, c, 9 + r() * 12, (f % 2 ? 1 : -1) * 0.02)
          for (let q = 0; q < 6; q++) { c.copy(r() < 0.2 ? knot : tint).lerp(new THREE.Color('#ffffff'), 0.4).multiplyScalar(0.7); push(b, p.x + gauss(r) * 0.18 * R, p.y + gauss(r) * 0.14 * R, p.z + gauss(r) * 0.18 * R, c, 0.4 + r() * r() * 1.6, 0.02) }
        }
      } break }
    case 'lorenz': {                                                                                       // the Lorenz attractor as a luminous strange-attractor "galaxy"
      const per = Math.floor(count / 3), dt = 0.006
      for (let k = 0; k < 3; k++) {
        let x = 1 + k * 3 + r(), y = 1 - k * 2 + r(), z = 20 + k * 5; for (let i = 0; i < 300; i++) { const dx = 10 * (y - x), dy = x * (28 - z) - y, dz = x * y - 8 / 3 * z; x += dx * dt; y += dy * dt; z += dz * dt }
        for (let i = 0; i < per; i++) {
          const dx = 10 * (y - x), dy = x * (28 - z) - y, dz = x * y - 8 / 3 * z; x += dx * dt; y += dy * dt; z += dz * dt
          const sp = Math.min(1, Math.hypot(dx, dy, dz) / 280); c.copy(base).lerp(cool, sp).lerp(new THREE.Color('#ffffff'), sp * sp * 0.6)
          push(b, x / 22 * R * 0.95 + gauss(r) * 0.01, (z - 25) / 22 * R * 0.8, y / 27 * R * 0.6 + gauss(r) * 0.01, c, 0.5 + sp * 1.3, 0.07)
        }
      } break }
    case 'collision': {                                                                                    // two interacting spirals joined by a tidal bridge, with a long tail
      const a = new THREE.Vector3(-0.62 * R, 0, 0), d = new THREE.Vector3(0.62 * R, 0.12 * R, 0.1 * R), n = Math.floor(count * 0.4)
      spiral(b, r, { count: n, radius: 0.62 * R, arms: 2, twist: 1.7, bulge: 0.2, thick: 0.05, center: [a.x, a.y, a.z], rx: 0.25, base, warm, knot, omega: rad => 0.9 * diff(rad) })
      spiral(b, r, { count: n, radius: 0.5 * R, arms: 2, twist: 1.5, bulge: 0.22, thick: 0.05, center: [d.x, d.y, d.z], rx: 1.05, rz: 0.4, omega: () => 0.05, base: cool, warm, knot })
      for (let i = 0; i < Math.floor(count * 0.12); i++) { const t = r(), ax = THREE.MathUtils.lerp(a.x + 0.4 * R, d.x - 0.35 * R, t), sag = Math.sin(t * Math.PI)
        c.copy(base).lerp(cool, t).multiplyScalar(0.6); push(b, ax, sag * 0.2 * R + gauss(r) * 0.06 * R, gauss(r) * 0.07 * R * (0.4 + sag), c, 0.4 + r() * r() * 1.5, 0.03) }
      for (let i = 0; i < Math.floor(count * 0.08); i++) { const t = r(), ang = 0.6 + t * 1.4, rad = (0.5 + t * 0.7) * R; c.copy(cool).multiplyScalar(0.7 - t * 0.3)
        push(b, d.x + Math.cos(ang) * rad * 0.9 + gauss(r) * 0.05 * R, d.y + t * 0.5 * R + gauss(r) * 0.05 * R, d.z + Math.sin(ang) * rad * 0.7, c, 0.4 + r() * 1.2, 0.02) }
      break }
    case 'globular':
      for (let i = 0; i < count; i++) {                                                                    // dense, nearly spherical swarm of old stars with red giants and blue stragglers
        const halo = r() < 0.07, rad = halo ? R * (0.9 + r() * 0.25) : 0.85 * R * Math.pow(r(), 2.1); unit(r, v).multiplyScalar(rad); const t = rad / R
        c.copy(warm).lerp(new THREE.Color('#fff4e0'), 0.4 * (1 - t)).multiplyScalar(0.55 + 0.4 * (1 - t)); const u = r()
        if (u < 0.03) c.set('#ff9a5a'); else if (u < 0.05) c.lerp(knot, 0.8)
        push(b, v.x, v.y, v.z, c, u < 0.03 ? 2.2 : halo ? 0.5 : 0.4 + r() * r() * 1.2, 0.06)
      } break
    case 'lattice': {                                                                                      // a computational lattice: a sheet of stars bent by a potential well and interference ripples
      const n = Math.floor(Math.sqrt(count * 0.95)), half = 1.15 * R
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
        const x = (i / (n - 1) * 2 - 1) * half, z = (j / (n - 1) * 2 - 1) * half, rad = Math.hypot(x, z); if (rad > half) continue
        const y = -0.55 * R * Math.exp(-Math.pow(rad / (0.42 * R), 2)) + 0.09 * R * Math.sin(8 * rad / R) * Math.exp(-rad / R) + 0.06 * R * Math.sin(5 * x / R) * Math.cos(5 * z / R)
        const k = THREE.MathUtils.clamp((y / R + 0.55) / 0.7, 0, 1); c.copy(warm).lerp(base, k).multiplyScalar(0.7 + 0.5 * k + 0.7 * Math.exp(-rad * rad * 2)); const node = (i % 6 === 0 && j % 6 === 0)
        push(b, x + gauss(r) * 0.01, y, z + gauss(r) * 0.01, node ? c.clone().lerp(knot, 0.5) : c, node ? 3.2 : 1.1 + r() * 0.5, 0.07)
      } break }
    case 'polar-ring': {                                                                                   // an S0 disc wrapped by a polar ring orbiting over its poles
      spiral(b, r, { count: Math.floor(count * 0.62), radius: 0.7 * R, arms: 0, twist: 0, bulge: 0.3, thick: 0.05, base: warm.clone().lerp(base, 0.25), warm, knot, omega: diff })
      for (let i = 0; i < Math.floor(count * 0.38); i++) {
        const clump = r() < 0.35 ? Math.floor(r() * 5) * (TAU / 5) + gauss(r) * 0.15 : r() * TAU, rad = R * (0.98 + gauss(r) * 0.045), kn = r() < 0.06
        c.copy(cool).lerp(base, 0.5); if (kn) c.lerp(knot, 0.7); push(b, Math.cos(clump) * rad, Math.sin(clump) * rad, gauss(r) * 0.05 * R, c, kn ? 1.7 + r() : 0.5 + r() * r() * 1.8, 0.09)
      } break }
  }
  return toGeometry(b)
}
/** One big soft sprite at the origin: the luminous core of a galaxy or star. */
export function glowGeometry(color: string, size: number) {
  const b = newBuf(), c = new THREE.Color(color).lerp(new THREE.Color('#fff2d8'), 0.55); push(b, 0, 0, 0, c, size, 0); return toGeometry(b)
}
export const coreFor = (kind: GalaxyKind, color: string) => glowGeometry(color, CORE_SIZE[kind] || 0.01)
/** Faint far-away smudges: depth beyond the ten explorable galaxies. */
export function DeepField({ colors, reduced }: { colors: string[]; reduced: boolean }) {
  const geo = useDisposable(() => {
    const r = rng(4242), b = newBuf(), c = new THREE.Color()
    for (let i = 0; i < 90; i++) { const u = r() * 2 - 1, a = r() * TAU, rho = Math.sqrt(1 - u * u), dist = 70 + r() * 70
      c.set(colors[i % colors.length]).lerp(new THREE.Color('#ffffff'), 0.35).multiplyScalar(0.28 + r() * 0.3); push(b, Math.cos(a) * rho * dist, u * dist * 0.6, Math.sin(a) * rho * dist, c, 4 + r() * r() * 26, 0) }
    return toGeometry(b)
  }, [colors]), mat = useSpriteMaterial(0.55, reduced)
  return <points geometry={geo} material={mat} frustumCulled={false} />
}

/* ---------- Selection reticle: a refined segmented ring that always faces the camera ---------- */
export function Reticle({ radius, color = '#e9f1ff', opacity, spin = true }: { radius: number; color?: string; opacity: number; spin?: boolean }) {
  const mesh = useRef<THREE.Mesh>(null)
  const mat = useDisposable(() => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    uniforms: { uO: { value: 0 }, uColor: { value: new THREE.Color(color) } },
    vertexShader: `varying vec2 vXY; void main(){ vXY = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `varying vec2 vXY; uniform float uO; uniform vec3 uColor;
      void main(){ float a = atan(vXY.y, vXY.x) / 6.2831853 + 0.5; float seg = step(0.45, fract(a * 72.0)); float tick = step(0.985, fract(a * 4.0)) + step(fract(a * 4.0), 0.015);
        float al = (0.5 * seg + tick) * uO; gl_FragColor = vec4(uColor * al, al);
        #include <colorspace_fragment>
      }` }), [color])
  useFrame((_, dt) => { mat.uniforms.uO.value += (opacity - mat.uniforms.uO.value) * (1 - Math.exp(-dt * 8)); if (mesh.current) { mesh.current.visible = mat.uniforms.uO.value > 0.01; if (spin) mesh.current.rotation.z += dt * 0.12 } })
  return <Billboard><mesh ref={mesh}><ringGeometry args={[radius * 0.994, radius, 160]} /><primitive object={mat} attach="material" /></mesh></Billboard>
}

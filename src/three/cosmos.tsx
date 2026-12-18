import { useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { rng, gauss } from '../ml/core'
import { GALAXY_RADIUS, Shape } from './layout'

const TAU = Math.PI * 2

/* ---------- Nebula backdrop: a procedural fbm-noise sky that follows the camera (infinitely distant) ---------- */
const NEB_V = `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`
const NEB_F = `
varying vec3 vDir; uniform float uTime, uSeed, uAmt; uniform vec3 uA, uB;
float h(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float n(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h(i), h(i + vec3(1,0,0)), f.x), mix(h(i + vec3(0,1,0)), h(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(h(i + vec3(0,0,1)), h(i + vec3(1,0,1)), f.x), mix(h(i + vec3(0,1,1)), h(i + vec3(1,1,1)), f.x), f.y), f.z); }
float fbm(vec3 p){ float a = 0.5, s = 0.0; for (int i = 0; i < 4; i++) { s += a * n(p); p = p * 2.03 + vec3(1.7, 9.2, 3.1); a *= 0.5; } return s; }
void main(){
  vec3 p = vDir * 2.2 + vec3(uSeed, uSeed * 0.37, uSeed * 0.71) + vec3(uTime * 0.004);
  float d = fbm(p), d2 = fbm(p * 1.7 + 5.0);
  float cloud = smoothstep(0.42, 0.86, d) * smoothstep(0.30, 0.80, d2);
  float band = exp(-pow(vDir.y * 2.2 + 0.15 * sin(vDir.x * 3.0), 2.0));        // faint galactic-plane haze
  vec3 col = vec3(0.001, 0.003, 0.007) + uA * cloud * uAmt * (0.55 + 0.9 * band) + uB * pow(smoothstep(0.5, 0.9, d2), 2.0) * uAmt * 0.6;
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}`
export function Nebula({ a, b, seed, amount = 0.2, reduced }: { a: string; b: string; seed: number; amount?: number; reduced: boolean }) {
  const mesh = useRef<THREE.Mesh>(null)
  const mat = useMemo(() => new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, toneMapped: false, vertexShader: NEB_V, fragmentShader: NEB_F,
    uniforms: { uTime: { value: 0 }, uSeed: { value: seed }, uAmt: { value: amount }, uA: { value: new THREE.Color(a) }, uB: { value: new THREE.Color(b) } },
  }), [a, b, seed, amount])
  useFrame(({ camera, clock }) => { mesh.current?.position.copy(camera.position); if (!reduced) mat.uniforms.uTime.value = clock.elapsedTime })
  return <mesh ref={mesh} renderOrder={-10} frustumCulled={false}><sphereGeometry args={[50, 40, 20]} /><primitive object={mat} attach="material" /></mesh>
}

/* ---------- Soft round additive point sprites (stars, galaxies, glows) ---------- */
const PT_V = `attribute vec3 aColor; attribute float aSize; uniform float uPx; varying vec3 vC;
void main(){ vC = aColor; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = clamp(aSize * uPx / max(-mv.z, 0.1), 1.0, 160.0); gl_Position = projectionMatrix * mv; }`
const PT_F = `varying vec3 vC; uniform float uOpacity;
void main(){ float d = length(gl_PointCoord - 0.5) * 2.0; if (d > 1.0) discard; float a = pow(1.0 - d, 2.2);
  gl_FragColor = vec4(vC * 1.25, a * uOpacity);
  #include <colorspace_fragment>
}`
export function useSpriteMaterial(opacity = 0.9) {
  const mat = useMemo(() => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: PT_V, fragmentShader: PT_F, uniforms: { uPx: { value: 60 }, uOpacity: { value: opacity } } }), [opacity])
  const h = useThree(s => s.size.height), dpr = useThree(s => s.viewport.dpr)
  mat.uniforms.uPx.value = h * dpr * 0.045
  return mat
}
function sprites(pos: Float32Array, col: Float32Array, size: Float32Array) {
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aColor', new THREE.BufferAttribute(col, 3)); g.setAttribute('aSize', new THREE.BufferAttribute(size, 1))
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 400); return g
}

/** A spiral galaxy: bulge, logarithmic arms with scatter, dust-warm core fading to the galaxy's hue, bright HII knots. */
export function galaxyGeometry(color: string, seed: number, s: Shape, count = s.count) {
  const r = rng(seed * 31 + 7), pos = new Float32Array(count * 3), col = new Float32Array(count * 3), size = new Float32Array(count)
  const base = new THREE.Color(color), warm = new THREE.Color('#ffe2b8'), knot = new THREE.Color('#bfe0ff'), c = new THREE.Color(), R = GALAXY_RADIUS
  for (let i = 0; i < count; i++) {
    const inBulge = r() < s.bulge
    let rad: number, ang: number, y: number
    if (inBulge) { rad = Math.abs(gauss(r)) * 0.26 * R; ang = r() * TAU; y = gauss(r) * 0.16 * R * Math.max(0.2, 1 - rad / R) }
    else {
      rad = (0.08 + Math.pow(r(), 0.65) * 0.92) * R; const t = rad / R
      ang = (i % s.arms) * (TAU / s.arms) + t * s.twist * Math.PI + gauss(r) * (0.26 - 0.16 * t); y = gauss(r) * s.thickness * R * (1 - 0.7 * t)
    }
    pos.set([Math.cos(ang) * rad, y, Math.sin(ang) * rad], i * 3)
    const t = Math.min(1, rad / R); c.copy(warm).lerp(base, Math.min(1, t * 1.5)); c.multiplyScalar(0.55 + 0.45 * (1 - t * 0.6))
    const isKnot = !inBulge && r() < 0.05; if (isKnot) c.lerp(knot, 0.65)
    col.set([c.r, c.g, c.b], i * 3); size[i] = inBulge ? 0.5 + r() * 0.7 : isKnot ? 1.6 + r() * 1.4 : 0.45 + r() * r() * 1.9
  }
  return sprites(pos, col, size)
}
/** One big soft sprite at the origin: the luminous core of a galaxy or star. */
export function glowGeometry(color: string, size: number) {
  const c = new THREE.Color(color).lerp(new THREE.Color('#fff2d8'), 0.55)
  return sprites(new Float32Array([0, 0, 0]), new Float32Array([c.r, c.g, c.b]), new Float32Array([size]))
}
/** Faint, far-away smudges that give the universe depth beyond the ten explorable galaxies. */
export function deepFieldGeometry(colors: string[], count = 90) {
  const r = rng(4242), pos = new Float32Array(count * 3), col = new Float32Array(count * 3), size = new Float32Array(count), c = new THREE.Color()
  for (let i = 0; i < count; i++) {
    const u = r() * 2 - 1, a = r() * TAU, rho = Math.sqrt(1 - u * u), dist = 70 + r() * 70
    pos.set([Math.cos(a) * rho * dist, u * dist * 0.6, Math.sin(a) * rho * dist], i * 3)
    c.set(colors[i % colors.length]).lerp(new THREE.Color('#ffffff'), 0.35).multiplyScalar(0.28 + r() * 0.3)
    col.set([c.r, c.g, c.b], i * 3); size[i] = 4 + r() * r() * 26
  }
  return sprites(pos, col, size)
}
export function DeepField({ colors }: { colors: string[] }) {
  const geo = useMemo(() => deepFieldGeometry(colors), [colors]), mat = useSpriteMaterial(0.55)
  return <points geometry={geo} material={mat} frustumCulled={false} />
}

/* ---------- Planet atmosphere: soft limb glow, strongest at the planet's edge ---------- */
export function makeAtmosphere(color: THREE.Color) {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.BackSide, blending: THREE.AdditiveBlending,
    uniforms: { uColor: { value: color.clone().lerp(new THREE.Color('#9fd8ff'), 0.45) }, uStrength: { value: 0.6 } },
    vertexShader: `varying vec3 vN; void main(){ vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `varying vec3 vN; uniform vec3 uColor; uniform float uStrength;
      void main(){ float q = clamp(-vN.z / 0.64, 0.0, 1.0); float i = pow(q, 2.4) * uStrength; gl_FragColor = vec4(uColor * i, i);
      #include <colorspace_fragment>
      }`,
  })
}

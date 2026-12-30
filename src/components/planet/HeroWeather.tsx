import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { BURST_MAX, createSim, heroWeatherPlan, stepSim, type HeroWeatherPlan } from './weather3d'
import { useQuality } from '../../state/quality'

/**
 * 3D weather inside the planet hero canvas.
 *
 * Particles live in the same 3D space as the planet (real depth, perspective size, occlusion by
 * the sphere) and feed the `uFlash` / `uFlashColor` uniforms added to the planet, cloud and halo
 * materials so lightning and lava heat actually light the surface instead of tinting a 2D overlay.
 * The 2D overlay stays responsible for the remaining atmosphere families (aurora, pollen, jet
 * streams, prism light, data pulses, ring dust).
 */
interface HeroWeatherProps {
  planetId: string
  material: THREE.ShaderMaterial
  cloud: THREE.ShaderMaterial | null
  halo: THREE.ShaderMaterial
  reduced: boolean
  coarse: boolean
}

const POINT_VERT = `attribute float aSize; attribute float aSeed; attribute float aKind; attribute float aLife;
uniform float uScale; varying float vSeed; varying float vKind; varying float vLife;
void main(){ vSeed = aSeed; vKind = aKind; vLife = aLife; vec4 mv = modelViewMatrix * vec4(position, 1.0);
  float s = aSize * uScale * smoothstep(0.0, 0.25, clamp(aLife, 0.0, 1.0)) / max(0.8, -mv.z);
  gl_PointSize = clamp(s, 0.0, 28.0); gl_Position = projectionMatrix * mv; }`

const POINT_FRAG = `precision highp float; varying float vSeed; varying float vKind; varying float vLife;
uniform vec3 uColor, uAsh; uniform float uOpacity, uTwinkle, uTime, uEmber;
void main(){ vec2 d = gl_PointCoord - 0.5; float r = length(d); if (r > 0.5) discard;
  float soft = smoothstep(0.5, 0.04, r);
  float tw = mix(1.0, 0.35 + 0.65 * pow(abs(sin(uTime * (1.3 + vSeed) + vSeed * 21.0)), 3.0), uTwinkle);
  vec3 col = mix(uColor, uAsh, uEmber > 0.5 ? step(0.5, vKind) : 0.0);
  float fade = smoothstep(0.0, 0.22, vLife);
  gl_FragColor = vec4(col, soft * uOpacity * tw * fade);
  #include <colorspace_fragment>
}`

const HAZE_VERT = `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`

const HAZE_FRAG = `precision highp float; varying vec3 vP; uniform vec3 uColor; uniform float uOpacity, uTime, uSeed;
void main(){ float n = 0.5 + 0.5 * sin(vP.x * 3.1 + uTime * 0.12 + sin(vP.y * 4.3 + vP.z * 2.7 + uSeed) * 1.3);
  float band = 0.5 + 0.5 * sin(vP.y * 5.0 + n * 2.0 + uTime * 0.08);
  float a = uOpacity * (0.16 + 0.3 * n * band);
  gl_FragColor = vec4(uColor * (0.78 + 0.22 * n), a);
  #include <colorspace_fragment>
}`

const srgb = (rgb: [number, number, number]) => new THREE.Color().setRGB(rgb[0] / 255, rgb[1] / 255, rgb[2] / 255, THREE.SRGBColorSpace)

export default function HeroWeather({ planetId, material, cloud, halo, reduced, coarse }: HeroWeatherProps) {
  const tier = useQuality().tier
  const plan = useMemo(() => heroWeatherPlan(planetId, tier, coarse, reduced), [planetId, tier, coarse, reduced])
  if (!plan) return null
  return <WeatherRig key={plan.planetId + ':' + plan.mode + ':' + plan.count} plan={plan} material={material} cloud={cloud} halo={halo} />
}

function WeatherRig({ plan, material, cloud, halo }: { plan: HeroWeatherPlan; material: THREE.ShaderMaterial; cloud: THREE.ShaderMaterial | null; halo: THREE.ShaderMaterial }) {
  const dpr = useThree(s => s.viewport.dpr) || 1
  const sim = useMemo(() => createSim(plan), [plan])
  const streak = sim.streak, embers = plan.mode === 'embers'
  const lightRef = useRef<THREE.PointLight>(null)

  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(sim.pos, 3))
    if (!streak) {
      g.setAttribute('aSize', new THREE.BufferAttribute(sim.size, 1))
      g.setAttribute('aSeed', new THREE.BufferAttribute(sim.phase, 1))
      g.setAttribute('aKind', new THREE.BufferAttribute(sim.kind, 1))
      g.setAttribute('aLife', new THREE.BufferAttribute(new Float32Array(sim.count).fill(1), 1))
    }
    return g
  }, [sim, streak])

  const burstGeo = useMemo(() => {
    if (!embers) return null
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(sim.burstPos, 3))
    g.setAttribute('aSize', new THREE.BufferAttribute(sim.burstSize, 1))
    g.setAttribute('aSeed', new THREE.BufferAttribute(sim.burstSeed, 1))
    g.setAttribute('aKind', new THREE.BufferAttribute(new Float32Array(BURST_MAX), 1))
    g.setAttribute('aLife', new THREE.BufferAttribute(sim.burstLife, 1))
    return g
  }, [embers, sim])

  const pointMat = useMemo(() => {
    if (streak) return null
    return new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: plan.mode === 'diamond' ? THREE.AdditiveBlending : THREE.NormalBlending,
      uniforms: {
        uColor: { value: srgb(plan.tint) }, uAsh: { value: srgb([150, 144, 138]) },
        uOpacity: { value: plan.mode === 'snow' ? 0.85 : plan.mode === 'diamond' ? 0.95 : plan.mode === 'embers' ? 0.95 : 0.5 },
        uTwinkle: { value: plan.mode === 'diamond' ? 1 : plan.mode === 'snow' ? 0.4 : 0.25 },
        uTime: { value: 0 }, uScale: { value: 170 * dpr }, uEmber: { value: embers ? 1 : 0 },
      },
      vertexShader: POINT_VERT, fragmentShader: POINT_FRAG,
    })
  }, [plan, streak, dpr, embers])

  const burstMat = useMemo(() => {
    if (!embers) return null
    const c = new THREE.Color('#ffc36b')
    return new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { uColor: { value: c }, uAsh: { value: c.clone() }, uOpacity: { value: 1 }, uTwinkle: { value: 0.15 }, uTime: { value: 0 }, uScale: { value: 190 * dpr }, uEmber: { value: 0 } },
      vertexShader: POINT_VERT, fragmentShader: POINT_FRAG,
    })
  }, [embers, dpr])

  const lineMat = useMemo(() => {
    if (!streak) return null
    const color = plan.mode === 'dust' ? srgb(plan.tint) : new THREE.Color(plan.mode === 'storm' ? '#a9c7ee' : '#9cc4ea')
    return new THREE.LineBasicMaterial({ color, transparent: true, opacity: plan.mode === 'storm' ? 0.42 : plan.mode === 'dust' ? 0.34 : 0.32, depthWrite: false })
  }, [plan, streak])

  const hazeMat = useMemo(() => {
    if (plan.haze <= 0.02) return null
    return new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.FrontSide,
      uniforms: { uColor: { value: srgb(plan.tint) }, uOpacity: { value: plan.haze }, uTime: { value: 0 }, uSeed: { value: (plan.seed % 100) / 10 } },
      vertexShader: HAZE_VERT, fragmentShader: HAZE_FRAG,
    })
  }, [plan])

  // Flash colour is constant for a planet; the intensity is animated in useFrame.
  useEffect(() => {
    const c = new THREE.Color(plan.flash)
    for (const m of [material, cloud, halo]) {
      const u = m?.uniforms
      if (u?.uFlashColor) (u.uFlashColor.value as THREE.Color).copy(c)
      if (u?.uFlash) u.uFlash.value = 0
    }
    return () => { for (const m of [material, cloud, halo]) { const u = m?.uniforms; if (u?.uFlash) u.uFlash.value = 0 } }
  }, [material, cloud, halo, plan.flash])

  useEffect(() => () => {
    geo.dispose(); burstGeo?.dispose(); pointMat?.dispose(); burstMat?.dispose(); lineMat?.dispose(); hazeMat?.dispose()
  }, [geo, burstGeo, pointMat, burstMat, lineMat, hazeMat])

  useFrame(({ clock }, delta) => {
    stepSim(sim, delta)
    const t = clock.elapsedTime
    ;(geo.getAttribute('position') as THREE.BufferAttribute).needsUpdate = true
    if (burstGeo) {
      ;(burstGeo.getAttribute('position') as THREE.BufferAttribute).needsUpdate = true
      ;(burstGeo.getAttribute('aLife') as THREE.BufferAttribute).needsUpdate = true
    }
    if (pointMat) pointMat.uniforms.uTime.value = t
    if (burstMat) burstMat.uniforms.uTime.value = t
    if (hazeMat) hazeMat.uniforms.uTime.value = t
    const glow = sim.glow
    if (material.uniforms.uFlash) material.uniforms.uFlash.value = glow
    if (cloud?.uniforms.uFlash) cloud.uniforms.uFlash.value = glow
    if (halo.uniforms.uFlash) halo.uniforms.uFlash.value = glow
    const l = lightRef.current
    if (l) {
      l.intensity = glow * (plan.mode === 'storm' ? 12 : 5)
      if (plan.mode === 'storm') l.position.set(sim.flashPos[0], sim.flashPos[1], sim.flashPos[2])
    }
  })

  return <>
    {streak && lineMat && <lineSegments geometry={geo} material={lineMat} frustumCulled={false} renderOrder={1} />}
    {!streak && pointMat && <points geometry={geo} material={pointMat} frustumCulled={false} renderOrder={1} />}
    {burstGeo && burstMat && <points geometry={burstGeo} material={burstMat} frustumCulled={false} renderOrder={2} />}
    {hazeMat && <mesh scale={1.86} renderOrder={0}><sphereGeometry args={[1, 40, 28]} /><primitive object={hazeMat} attach="material" /></mesh>}
    {(plan.mode === 'storm' || embers) && <pointLight ref={lightRef} position={[0, -1.2, 1.8]} color={plan.flash} intensity={0} distance={8} decay={2} />}
  </>
}

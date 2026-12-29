import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, MutableRefObject } from 'react'
import { useDisposable } from './dispose'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { OrbitControls, Html, useCursor } from '@react-three/drei'
import * as THREE from 'three'
import { Galaxy, Orbit, Planet, orbitFor } from '../data/universe'
import { ATMOSPHERES } from '../data/planetAtmospheres'
import { audio } from '../audio'
import { CameraRig, DebugProbe, KeyboardFlight, announce, usePulse } from './shared'
import { Stability } from './stability'
import { FrameMonitor } from './FrameMonitor'
import { Prewarm } from './Prewarm'
import { useGovernedDpr } from '../state/governor'
import { dprRange, readDisplay } from '../state/resolution'
import { diagEnabled } from '../state/diagnostics'
import { TIERS, Tier } from '../state/quality'
import { CosmicDust, DeepField, GalaxyHalo, NOISE_GLSL, Nebula, Reticle, StarCorona, Starfield, coreFor, dof, galaxyGeometry, spriteCap, spriteNear, useSpriteMaterial } from './cosmos'
import { GALAXY_POINTS, galaxyKind } from './layout'
import { galaxySky } from './sky'
import DactyloVoxOrbit from './DactyloVoxOrbit'
import FmcgDemandField from './FmcgDemandField'
import PredictiveMaintenanceField from './PredictiveMaintenanceField'
import { SIZE_FACTOR, makeCloudMaterial, makeHalo, makePlanetGeometry, makePlanetMaterial, makeRingMaterial, ringBounds, styleFor, visualFor } from './planets'

interface PlanetProps { planet: Planet; index: number; gIndex: number; orbit: Orbit; galaxyColor: THREE.Color; sun: THREE.Color; selected: boolean; reduced: boolean; lowPower: boolean; fx: boolean; oct: number; onSelect: (id: string) => void; onEnter: (id: string) => void; onHover: (id: string | null) => void; targets: MutableRefObject<Map<string, THREE.Object3D>> }
const PlanetBody = memo(function PlanetBody({ planet, index, gIndex, orbit, galaxyColor, sun, selected, reduced, lowPower, fx, oct, onSelect, onEnter, onHover, targets }: PlanetProps) {
  const [hovered, setHovered] = useState(false)
  const mover = useRef<THREE.Group | null>(null), body = useRef<THREE.Group>(null), spinner = useRef<THREE.Mesh>(null), cloudMesh = useRef<THREE.Mesh>(null)
  const pulse = usePulse(hovered, reduced), ang = useRef(orbit.phase), rate = useRef(1)
  const visual = visualFor(planet.id, gIndex, index)
  const kind = visual.kind, variant = visual.variant, st = styleFor(kind, variant)
  const size = Math.min(0.82, orbit.size * SIZE_FACTOR[kind] * 1.22), seed = visual.seed
  const seg = lowPower ? 32 : 64
  const geometry = useDisposable(() => makePlanetGeometry(size, seg, visual.shape, seed), [size, seg, visual.shape, seed])
  const mat = useDisposable(() => makePlanetMaterial(kind, variant, galaxyColor, seed, sun, oct, fx, undefined, visual.weatherIndex), [kind, variant, galaxyColor, seed, sun, oct, fx, visual.weatherIndex])
  const halo = useDisposable(() => makeHalo(kind, variant, 1.27), [kind, variant])
  const hasClouds = kind === 'terran' || kind === 'storm'
  const cloud = useDisposable(() => hasClouds && fx ? makeCloudMaterial(seed, sun, oct, undefined, kind === 'storm' ? 1 : 0) : null, [hasClouds, kind, seed, sun, oct, fx])
  const ringed = !['fmcg-demand', 'predictive-maintenance'].includes(planet.id) && visual.ringed, [ringInner, ringOuter] = ringBounds(size)
  const ring = useDisposable(() => ringed ? makeRingMaterial(new THREE.Color(st.c3).lerp(new THREE.Color('#e8e2d6'), 0.25).lerp(galaxyColor, 0.08), seed, ringInner, ringOuter, size) : null, [ringed, st.c3, galaxyColor, seed, size, ringInner, ringOuter])
  const register = useCallback((g: THREE.Group | null) => { mover.current = g; if (g) targets.current.set(planet.id, g); else targets.current.delete(planet.id) }, [planet.id, targets])   // stable identity: an inline ref would unregister and re-register the target on every render
  useFrame(({ clock }, dt) => {
    rate.current += ((hovered || selected ? 0.04 : 1) - rate.current) * (1 - Math.exp(-dt * 6))          // orbits ease to a near stop under the cursor
    if (!reduced) ang.current += orbit.speed * Math.min(dt, 0.05) * rate.current
    const a = ang.current; mover.current?.position.set(Math.cos(a) * orbit.radius, 0, Math.sin(a) * orbit.radius)
    const o = pulse(Math.min(dt, 0.05), selected ? 1.08 : 1)
    const t = reduced ? 0 : clock.elapsedTime
    body.current?.scale.setScalar(o.s)
    body.current?.position.set(0, reduced ? 0 : Math.sin(t * visual.wobbleRate + visual.phase) * visual.wobble, 0)
    mat.uniforms.uTime.value = t; if (cloud) cloud.uniforms.uTime.value = t
    if (!reduced) {
      if (spinner.current) spinner.current.rotation.set(
        spinner.current.rotation.x + (visual.axis === 0 ? dt * visual.spin : 0),
        spinner.current.rotation.y + (visual.axis === 1 ? dt * visual.spin : 0),
        spinner.current.rotation.z + (visual.axis === 2 ? dt * visual.spin : 0),
      )
      if (cloudMesh.current) cloudMesh.current.rotation.y += dt * visual.spin * 1.35
    }
  })
  const active = hovered || selected
  return (
    <group rotation={[orbit.incl, orbit.node, 0]}>
      <mesh rotation-x={Math.PI / 2}>
        <ringGeometry args={[orbit.radius - (selected ? 0.012 : 0.004), orbit.radius + (selected ? 0.012 : 0.004), 192]} />
        <meshBasicMaterial color={galaxyColor} transparent opacity={selected ? 0.4 : hovered ? 0.2 : 0.055} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      <group ref={register}>
        <group ref={body}
          onPointerOver={e => { e.stopPropagation(); setHovered(true); onHover(planet.id); announce('planet') }}
          onPointerOut={() => { setHovered(false); onHover(null); announce('none') }}
          onClick={e => { e.stopPropagation(); onSelect(planet.id) }} onDoubleClick={e => { e.stopPropagation(); onEnter(planet.id) }}>
          <group rotation={[visual.tilt, orbit.hue * 0.55, visual.tilt * 0.4]}>
            <mesh ref={spinner}><primitive object={geometry} attach="geometry" /><primitive object={mat} attach="material" /></mesh>
            {cloud && <mesh ref={cloudMesh} scale={1.014}><primitive object={geometry} attach="geometry" /><primitive object={cloud} attach="material" /></mesh>}
            {ring && <mesh rotation={[Math.PI / 2 + visual.ringTilt, visual.phase, visual.ringTilt * 0.35]}><ringGeometry args={[ringInner, ringOuter, 160, 1]} /><primitive object={ring} attach="material" /></mesh>}
          </group>
          {fx && st.atmK > 0 && <mesh scale={1.27}><sphereGeometry args={[size, 40, 28]} /><primitive object={halo} attach="material" /></mesh>}
          <mesh><sphereGeometry args={[lowPower ? Math.max(size * 1.6, 0.42) : Math.max(size * 1.2, 0.27), 12, 8]} /><meshBasicMaterial transparent opacity={0} depthWrite={false} /></mesh>
          <Reticle radius={ring ? ringOuter * 1.08 : size * 2.1} opacity={selected ? 0.9 : hovered ? 0.55 : 0} />
          {planet.id === 'dactylovox' && <DactyloVoxOrbit radius={size} reduced={reduced} />}
          {planet.id === 'fmcg-demand' && <FmcgDemandField radius={size} reduced={reduced} />}
          {planet.id === 'predictive-maintenance' && <PredictiveMaintenanceField radius={size} reduced={reduced} />}
          {active && <Html center position={[0, ring ? ringOuter * 1.16 : size * 2.2, 0]} zIndexRange={[20, 0]} style={{ pointerEvents: 'none' }}>
            <span className="scene-label" data-active>{planet.title}</span>
          </Html>}
        </group>
      </group>
    </group>
  )
}, (p, n) => p.planet.id === n.planet.id && p.planet.title === n.planet.title && p.index === n.index && p.gIndex === n.gIndex && p.orbit.radius === n.orbit.radius
  && p.selected === n.selected && p.reduced === n.reduced && p.lowPower === n.lowPower && p.fx === n.fx && p.oct === n.oct && p.galaxyColor === n.galaxyColor && p.sun === n.sun
  && p.onSelect === n.onSelect && p.onEnter === n.onEnter && p.onHover === n.onHover)

/** The galaxy's own sun: a granulated photosphere with limb darkening and a wide cinematic corona. */
function Star({ color, reduced, onOpenAdmin }: {
  color: THREE.Color;
  reduced: boolean;
  onOpenAdmin: () => void
}) {
  const [hovered, setHovered] = useState(false), [approaching, setApproaching] = useState(false)
  const camera = useThree(s => s.camera) as THREE.PerspectiveCamera
  const controls = useThree(s => s.controls) as unknown as { target: THREE.Vector3; update: () => void } | null
  const elapsed = useRef(0), opened = useRef(false), starGroup = useRef<THREE.Group>(null)
  const approachPosition = useMemo(() => new THREE.Vector3(0, 0, 3.2), [])
  const approachTarget = useMemo(() => new THREE.Vector3(0, 0, 0), [])
  useCursor(hovered)
  const mat = useDisposable(() => new THREE.ShaderMaterial({ uniforms: { uTime: { value: 0 }, uC: { value: color.clone().lerp(new THREE.Color('#ffffff'), 0.82) }, uD: { value: color.clone().lerp(new THREE.Color('#ffd7a0'), 0.55) } },
    vertexShader: `varying vec3 vP; varying vec3 vWN; varying vec3 vWP; void main(){ vP = normalize(position); vec4 w = modelMatrix * vec4(position, 1.0); vWP = w.xyz; vWN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `varying vec3 vP; varying vec3 vWN; varying vec3 vWP; uniform float uTime; uniform vec3 uC, uD; ${NOISE_GLSL}
      void main(){ float g = fbm(vP * 4.5 + uTime * 0.04); float fine = fbm(vP * 11.0 - uTime * 0.06);
        float mu = max(dot(normalize(vWN), normalize(cameraPosition - vWP)), 0.0); float limb = 0.5 + 0.5 * pow(mu, 0.5);
        // Photosphere: nearly white-hot centre, warm granulation and a soft limb, so it reads as a star rather than a rocky globe.
        vec3 col = mix(uD, uC, smoothstep(0.25, 0.8, g * 0.75 + fine * 0.25)) * limb * 1.55;
        col = mix(col, vec3(1.0, 0.97, 0.92), 0.35 * smoothstep(0.55, 0.95, mu));
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }` }), [color])
  const hex = '#' + color.getHexString()
  useFrame(({ clock }, dt) => {
    mat.uniforms.uTime.value = reduced ? 0 : clock.elapsedTime
    const lift = hovered ? 1.06 : 1, hoverEase = 1 - Math.exp(-dt * 9)
    if (starGroup.current) starGroup.current.scale.setScalar(starGroup.current.scale.x + (lift - starGroup.current.scale.x) * hoverEase)
    if (approaching) {
      elapsed.current += Math.min(dt, 0.05)
      const k = 1 - Math.exp(-dt * 2.6)
      camera.position.lerp(approachPosition, k)
      if (controls) { controls.target.lerp(approachTarget, k); controls.update() }
      camera.fov += (66 - camera.fov) * k; camera.updateProjectionMatrix()
      if (elapsed.current >= 1.35 && !opened.current) { opened.current = true; onOpenAdmin() }
    }
  })
  return (
    <group ref={starGroup}>
      <StarCorona color={hex} size={10.5} opacity={0.78} reduced={reduced} />
      <StarCorona color={hex} size={26} opacity={0.34} reduced={reduced} />
      <mesh
        onPointerOver={e => {
          e.stopPropagation()
          setHovered(true)
        }}
        onPointerOut={() => setHovered(false)}
        onClick={e => { e.stopPropagation(); setHovered(true) }}
        onDoubleClick={e => { e.stopPropagation(); if (reduced) { onOpenAdmin(); return } if (!approaching) { elapsed.current = 0; opened.current = false; setApproaching(true) } }}
      >
        <sphereGeometry args={[0.72, 64, 48]} />
        <primitive object={mat} attach="material" />
      </mesh>
      {hovered && (
        <Html
          center
          position={[0, 1.9, 0]}
          zIndexRange={[25, 0]}
          style={{ pointerEvents: 'none' }}
        >
          <div style={{
            color: hex,
            background: 'rgba(8, 10, 25, 0.9)',
            border: '1px solid currentColor',
            borderRadius: '20px',
            padding: '6px 12px',
            fontSize: '12px',
            fontWeight: 600,
            whiteSpace: 'nowrap',
            boxShadow: '0 0 18px currentColor'
          }}>
            {approaching ? 'Approaching observatory…' : 'Double-click to open Admin'}
          </div>
        </Html>
      )}
    </group>
  )
}
function HostGalaxy({ galaxy, index, pts, reduced }: { galaxy: Galaxy; index: number; pts: number; reduced: boolean }) {
  const kind = galaxyKind(index), geo = useDisposable(() => galaxyGeometry(kind, galaxy.color, index, Math.round(3800 * pts)), [kind, galaxy.color, index, pts])
  const core = useDisposable(() => coreFor(kind, galaxy.color), [kind, galaxy.color]), mat = useSpriteMaterial(0.5, reduced), coreMat = useSpriteMaterial(0.35, reduced)
  return <group position={[-7, -27, -32]} rotation={[0.5, 0, 0.2]} scale={9}>
    <GalaxyHalo color={galaxy.color} size={4.4} opacity={0.24} />
    <points geometry={geo} material={mat} frustumCulled={false} /><points geometry={core} material={coreMat} frustumCulled={false} />
  </group>
}

/** Canvas props are module constants: R3F re-configures the renderer on every re-render, so anything that changes identity (or value) per render is applied again. */
const CANVAS = { camera: { position: [0, 4.5, 28] as [number, number, number], fov: 50, near: 0.05, far: 900 }, gl: { antialias: false, alpha: false, powerPreference: 'high-performance' as const }, style: { background: '#02060d' }, onCreated: ({ gl }: { gl: THREE.WebGLRenderer }) => { gl.debug.checkShaderErrors = diagEnabled(); gl.setClearColor('#02060d', 1) } }

export interface GalaxySceneProps { onOpenAdmin: () => void; galaxy: Galaxy; index: number; selected: string | null; onSelect: (id: string | null) => void; onHover: (id: string | null) => void; onEnter: (id: string) => void; reduced: boolean; entering: boolean; tier: Tier }
export default function GalaxyScene({ onOpenAdmin, galaxy, index, selected, onSelect, onHover, onEnter, reduced, entering, tier }: GalaxySceneProps) {
  const T = TIERS[tier], lowPower = tier !== 'high', dpr = useGovernedDpr(dprRange(tier, T.dpr, readDisplay()))
  useLayoutEffect(() => { spriteCap.value = T.sprite * Math.max(1, dpr / T.dpr); spriteNear.value = T.near; dof.max.value = T.dof }, [T, dpr])      // tier-wide render budget (shared uniforms)
  // Hovering / selecting a world previews its weather layer in the adaptive soundtrack.
  useEffect(() => { audio.setEnvironment(selected ? (ATMOSPHERES[selected]?.family ?? null) : null) }, [selected])
  useEffect(() => { if (entering && !reduced) audio.startTransition('planet'); else audio.stopTransition(); return () => audio.stopTransition() }, [entering, reduced])
  const targets = useRef(new Map<string, THREE.Object3D>())
  const color = useMemo(() => new THREE.Color(galaxy.color), [galaxy.color]), sun = useMemo(() => color.clone().lerp(new THREE.Color('#fff4e4'), 0.7), [color]), n = galaxy.planets.length
  const sky = useMemo(() => galaxySky(galaxy.color, index), [galaxy.color, index]), second = sky.second
  const deep = useMemo(() => [galaxy.color, second, '#8fb4ff'], [galaxy.color, second])
  const density = tier === 'high' ? 1 : tier === 'balanced' ? 0.62 : 0.34
  // The mobile profile keeps the galaxy silhouette while reducing animated background stars.
  const starCount = tier === 'light' ? 3200 : 6400
  return (
    <Canvas dpr={dpr} onCreated={CANVAS.onCreated} style={CANVAS.style} camera={CANVAS.camera} onPointerMissed={() => onSelect(null)}
      gl={CANVAS.gl} aria-label={`3D orbital view of ${galaxy.title}. The planet index lists every planet.`}>
      <Nebula a={sky.a} b={sky.b} seed={sky.seed} amount={sky.amount} reduced={reduced} tier={tier} />
      <Starfield count={starCount} density={density} reduced={reduced} seed={index * 7 + 3} />
      <DeepField colors={deep} density={density} reduced={reduced} />
      <CosmicDust count={Math.round(140 * density)} color="#b8d0ff" reduced={reduced} spread={15} seed={index * 3 + 5} />
      <HostGalaxy galaxy={galaxy} index={index} pts={T.points} reduced={reduced} />
      <Star color={color} reduced={reduced} onOpenAdmin={onOpenAdmin} />
      {galaxy.planets.map((p, i) => <PlanetBody key={p.id} planet={p} index={i} gIndex={index} orbit={orbitFor(i, n)} galaxyColor={color} sun={sun} selected={selected === p.id} reduced={reduced} lowPower={lowPower} fx={T.planetFx} oct={T.oct} onSelect={onSelect} onEnter={onEnter} onHover={onHover} targets={targets} />)}
      <OrbitControls makeDefault enablePan={false} minDistance={entering ? 0.15 : 2.4} maxDistance={46} enableDamping dampingFactor={0.055} rotateSpeed={0.55} zoomSpeed={0.68} autoRotate={!reduced && !selected && !entering} autoRotateSpeed={0.11} />
      <CameraRig targets={targets} selected={selected} focus={entering ? 1.0 : 3.2} home={14.2} intro={!reduced} speed={entering ? 4.2 : 3} warp={entering} fitMax={2.7} onTransitionComplete={() => audio.stopTransition()} />
      <KeyboardFlight minDistance={2.4} maxDistance={46} />
      <Stability /><FrameMonitor scene="galaxy" /><DebugProbe targets={targets} />
      <Prewarm tier={tier} />
    </Canvas>
  )
}

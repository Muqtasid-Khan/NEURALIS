import { useMemo, useRef, useState, MutableRefObject } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { OrbitControls, Stars, Html } from '@react-three/drei'
import * as THREE from 'three'
import { Galaxy, Orbit, Planet, orbitFor } from '../data/universe'
import { CameraRig, announce, planetTexture, usePulse } from './shared'
import { DeepField, Nebula, galaxyGeometry, glowGeometry, makeAtmosphere, useSpriteMaterial } from './cosmos'
import { galaxyShape } from './layout'

interface PlanetProps { planet: Planet; index: number; orbit: Orbit; color: THREE.Color; selected: boolean; reduced: boolean; onSelect: (id: string) => void; onHover: (id: string | null) => void; targets: MutableRefObject<Map<string, THREE.Object3D>> }
function PlanetBody({ planet, index, orbit, color, selected, reduced, onSelect, onHover, targets }: PlanetProps) {
  const [hovered, setHovered] = useState(false)
  const mover = useRef<THREE.Group | null>(null), body = useRef<THREE.Group>(null), ring = useRef<THREE.MeshBasicMaterial>(null)
  const pulse = usePulse(hovered, reduced), ang = useRef(orbit.phase), rate = useRef(1)
  const tex = useMemo(() => planetTexture(color, orbit.phase * 100), [color, orbit.phase]), atm = useMemo(() => makeAtmosphere(color), [color])
  const ringed = index % 4 === 1 // a quarter of the planets carry a ring system
  useFrame((_, dt) => {
    // the orbit eases almost to a stop under the cursor / when selected, so planets are easy to click
    rate.current += ((hovered || selected ? 0.04 : 1) - rate.current) * (1 - Math.exp(-dt * 6))
    if (!reduced) ang.current += orbit.speed * Math.min(dt, 0.05) * rate.current
    const a = ang.current
    mover.current?.position.set(Math.cos(a) * orbit.radius, 0, Math.sin(a) * orbit.radius)
    const o = pulse(Math.min(dt, 0.05), selected ? 1.1 : 1)
    body.current?.scale.setScalar(o.s)
    if (body.current && !reduced) body.current.rotation.y += dt * 0.3
    atm.uniforms.uStrength.value = 0.45 + (o.glow - 0.16) * 1.6
    if (ring.current) ring.current.opacity = o.ring
  })
  return (
    <group rotation={[orbit.incl, orbit.node, 0]}>
      <mesh rotation-x={Math.PI / 2}><ringGeometry args={[orbit.radius - 0.01, orbit.radius + 0.01, 192]} /><meshBasicMaterial color={color} transparent opacity={selected ? 0.45 : 0.13} side={THREE.DoubleSide} depthWrite={false} /></mesh>
      <group ref={g => { mover.current = g; if (g) targets.current.set(planet.id, g); else targets.current.delete(planet.id) }}>
        <group ref={body}
          onPointerOver={e => { e.stopPropagation(); setHovered(true); onHover(planet.id); announce('planet') }}
          onPointerOut={() => { setHovered(false); onHover(null); announce('none') }}
          onClick={e => { e.stopPropagation(); onSelect(planet.id) }}>
          <mesh><sphereGeometry args={[orbit.size, 64, 48]} /><meshStandardMaterial map={tex} roughness={0.85} metalness={0.05} emissive={color} emissiveIntensity={hovered ? 0.3 : 0.06} /></mesh>
          <mesh scale={1.32}><sphereGeometry args={[orbit.size, 48, 32]} /><primitive object={atm} attach="material" /></mesh>
          {ringed && <mesh rotation={[Math.PI / 2 - 0.45, 0, 0.2]}><ringGeometry args={[orbit.size * 1.55, orbit.size * 2.5, 128]} /><meshBasicMaterial color={color.clone().lerp(new THREE.Color('#e9dcc2'), 0.5)} transparent opacity={0.42} side={THREE.DoubleSide} depthWrite={false} /></mesh>}
          <mesh rotation-x={Math.PI / 2}><ringGeometry args={[orbit.size * 1.5, orbit.size * 1.56, 96]} /><meshBasicMaterial ref={ring} color="#ffffff" transparent opacity={0} side={THREE.DoubleSide} depthWrite={false} blending={THREE.AdditiveBlending} /></mesh>
          <Html center position={[0, orbit.size * 2.1, 0]} distanceFactor={12} zIndexRange={[20, 0]} style={{ pointerEvents: 'none' }}>
            <span style={{ whiteSpace: 'nowrap', fontSize: hovered || selected ? 14 : 10.5, opacity: hovered || selected ? 1 : 0.5, transition: 'all .3s', color: '#E9EEF5', textShadow: '0 0 8px #000, 0 0 2px #000', fontWeight: hovered || selected ? 600 : 400 }}>{planet.title}</span>
          </Html>
        </group>
      </group>
    </group>
  )
}

/** The galaxy's own sun with a bright sprite core, plus the host galaxy's spiral rendered faintly far below the plane. */
function Star({ color, reduced }: { color: THREE.Color; reduced: boolean }) {
  const core = useRef<THREE.Mesh>(null), glow = useMemo(() => glowGeometry('#' + color.getHexString(), 22), [color]), mat = useSpriteMaterial(0.8)
  useFrame(({ clock }) => { core.current?.scale.setScalar(1 + (reduced ? 0 : Math.sin(clock.elapsedTime * 1.4) * 0.03)) })
  return (<group>
    <mesh ref={core}><sphereGeometry args={[0.6, 48, 32]} /><meshBasicMaterial color={color.clone().lerp(new THREE.Color('#ffffff'), 0.55)} /></mesh>
    <points geometry={glow} material={mat} frustumCulled={false} />
    <pointLight color={color.clone().lerp(new THREE.Color('#ffffff'), 0.4)} intensity={260} decay={1.6} />
  </group>)
}
function HostGalaxy({ galaxy, index, lowPower }: { galaxy: Galaxy; index: number; lowPower: boolean }) {
  const geo = useMemo(() => galaxyGeometry(galaxy.color, index, galaxyShape(index), lowPower ? 3500 : 9000), [galaxy.color, index, lowPower]), mat = useSpriteMaterial(0.5)
  return <points geometry={geo} material={mat} position={[-6, -26, -30]} rotation={[0.5, 0, 0.2]} scale={9} frustumCulled={false} />
}

export interface GalaxySceneProps { galaxy: Galaxy; index: number; selected: string | null; onSelect: (id: string | null) => void; onHover: (id: string | null) => void; reduced: boolean; entering: boolean; lowPower: boolean }
export default function GalaxyScene({ galaxy, index, selected, onSelect, onHover, reduced, entering, lowPower }: GalaxySceneProps) {
  const targets = useRef(new Map<string, THREE.Object3D>())
  const color = useMemo(() => new THREE.Color(galaxy.color), [galaxy.color]), n = galaxy.planets.length
  const second = useMemo(() => '#' + color.clone().offsetHSL(0.22, -0.1, -0.05).getHexString(), [color])
  const deep = useMemo(() => [galaxy.color, second, '#8fb4ff'], [galaxy.color, second])
  return (
    <Canvas dpr={[1, lowPower ? 1 : 1.5]} camera={{ position: [0, 4, 27], fov: 50, near: 0.05, far: 600 }} onPointerMissed={() => onSelect(null)}
      gl={{ antialias: !lowPower, powerPreference: 'high-performance' }} aria-label={`3D orbital view of ${galaxy.title}. The planet index lists every planet.`}>
      <Nebula a={galaxy.color} b={second} seed={index * 5.3 + 1.1} amount={0.2} reduced={reduced} />
      <ambientLight intensity={0.4} />
      <Stars radius={90} depth={50} count={reduced || lowPower ? 1500 : 3500} factor={3} saturation={0.2} fade speed={reduced ? 0 : 0.35} />
      <DeepField colors={deep} /><HostGalaxy galaxy={galaxy} index={index} lowPower={lowPower} />
      <Star color={color} reduced={reduced} />
      {galaxy.planets.map((p, i) => {
        const orbit = orbitFor(i, n), c = color.clone().offsetHSL((orbit.hue - 0.5) * 0.3, -0.05, 0.02)
        return <PlanetBody key={p.id} planet={p} index={i} orbit={orbit} color={c} selected={selected === p.id} reduced={reduced} onSelect={onSelect} onHover={onHover} targets={targets} />
      })}
      <OrbitControls makeDefault enablePan={false} minDistance={entering ? 0.15 : 2.5} maxDistance={30} enableDamping dampingFactor={0.06} rotateSpeed={0.55} zoomSpeed={0.6} />
      <CameraRig targets={targets} selected={selected} focus={entering ? 0.7 : 3.6} home={14} intro={!reduced} speed={entering ? 4.2 : 3} />
    </Canvas>
  )
}

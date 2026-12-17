import { useMemo, useRef, useState, MutableRefObject } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { OrbitControls, Stars, Html } from '@react-three/drei'
import * as THREE from 'three'
import { Galaxy, Orbit, Planet, orbitFor } from '../data/universe'
import { CameraRig, announce, planetTexture, usePulse } from './shared'

interface PlanetProps { planet: Planet; orbit: Orbit; color: THREE.Color; selected: boolean; reduced: boolean; onSelect: (id: string) => void; targets: MutableRefObject<Map<string, THREE.Object3D>> }

function PlanetBody({ planet, orbit, color, selected, reduced, onSelect, targets }: PlanetProps) {
  const [hovered, setHovered] = useState(false)
  const mover = useRef<THREE.Group | null>(null), body = useRef<THREE.Group>(null), glow = useRef<THREE.MeshBasicMaterial>(null), ring = useRef<THREE.MeshBasicMaterial>(null)
  const pulse = usePulse(hovered, reduced), ang = useRef(orbit.phase), rate = useRef(1)
  const tex = useMemo(() => planetTexture(color, orbit.phase * 100), [color, orbit.phase])
  useFrame((_, dt) => {
    // the orbit eases almost to a stop under the cursor / when selected, so planets are easy to click
    rate.current += ((hovered || selected ? 0.04 : 1) - rate.current) * (1 - Math.exp(-dt * 6))
    if (!reduced) ang.current += orbit.speed * Math.min(dt, 0.05) * rate.current
    const a = ang.current
    mover.current?.position.set(Math.cos(a) * orbit.radius, 0, Math.sin(a) * orbit.radius)
    const o = pulse(Math.min(dt, 0.05), selected ? 1.1 : 1)
    body.current?.scale.setScalar(o.s)
    if (body.current && !reduced) body.current.rotation.y += dt * 0.3
    if (glow.current) glow.current.opacity = o.glow
    if (ring.current) ring.current.opacity = o.ring
  })
  return (
    <group rotation={[orbit.incl, orbit.node, 0]}>
      <mesh rotation-x={Math.PI / 2}><ringGeometry args={[orbit.radius - 0.012, orbit.radius + 0.012, 160]} /><meshBasicMaterial color={color} transparent opacity={selected ? 0.5 : 0.2} side={THREE.DoubleSide} depthWrite={false} /></mesh>
      <group ref={g => { mover.current = g; if (g) targets.current.set(planet.id, g); else targets.current.delete(planet.id) }}>
        <group ref={body}
          onPointerOver={e => { e.stopPropagation(); setHovered(true); announce('planet') }}
          onPointerOut={() => { setHovered(false); announce('none') }}
          onClick={e => { e.stopPropagation(); onSelect(planet.id) }}>
          <mesh><sphereGeometry args={[orbit.size, 48, 32]} /><meshStandardMaterial map={tex} roughness={0.85} metalness={0.05} emissive={color} emissiveIntensity={hovered ? 0.35 : 0.08} /></mesh>
          <mesh scale={1.35}><sphereGeometry args={[orbit.size, 32, 24]} /><meshBasicMaterial ref={glow} color={color} transparent opacity={0.16} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.BackSide} /></mesh>
          <mesh rotation-x={Math.PI / 2}><ringGeometry args={[orbit.size * 1.5, orbit.size * 1.58, 64]} /><meshBasicMaterial ref={ring} color="#ffffff" transparent opacity={0} side={THREE.DoubleSide} depthWrite={false} blending={THREE.AdditiveBlending} /></mesh>
          <Html center position={[0, orbit.size * 1.9, 0]} distanceFactor={12} zIndexRange={[20, 0]} style={{ pointerEvents: 'none' }}>
            <span style={{ whiteSpace: 'nowrap', fontSize: hovered || selected ? 15 : 11, opacity: hovered || selected ? 1 : 0.55, transition: 'all .25s', color: '#F5F3EC', textShadow: '0 0 6px #000', fontWeight: hovered || selected ? 600 : 400 }}>{planet.title}</span>
          </Html>
        </group>
      </group>
    </group>
  )
}

function Star({ color, reduced }: { color: THREE.Color; reduced: boolean }) {
  const core = useRef<THREE.Mesh>(null), halo = useRef<THREE.Mesh>(null)
  useFrame(({ clock }) => { const s = 1 + (reduced ? 0 : Math.sin(clock.elapsedTime * 1.4) * 0.03); core.current?.scale.setScalar(s); halo.current?.scale.setScalar(2.1 * s) })
  return (<group>
    <mesh ref={core}><sphereGeometry args={[0.6, 48, 32]} /><meshBasicMaterial color={color.clone().lerp(new THREE.Color('#ffffff'), 0.4)} /></mesh>
    <mesh ref={halo}><sphereGeometry args={[0.6, 32, 24]} /><meshBasicMaterial color={color} transparent opacity={0.14} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.BackSide} /></mesh>
    <pointLight color={color.clone().lerp(new THREE.Color('#ffffff'), 0.4)} intensity={260} decay={1.6} />
  </group>)
}

export default function GalaxyScene({ galaxy, selected, onSelect, reduced }: { galaxy: Galaxy; selected: string | null; onSelect: (id: string | null) => void; reduced: boolean }) {
  const targets = useRef(new Map<string, THREE.Object3D>())
  const color = useMemo(() => new THREE.Color(galaxy.color), [galaxy.color])
  const n = galaxy.planets.length
  return (
    <Canvas dpr={[1, 1.5]} camera={{ position: [0, 7, 13], fov: 50 }} onPointerMissed={() => onSelect(null)} aria-label={`3D orbital view of ${galaxy.title}. A list of planets follows the scene.`}>
      <color attach="background" args={['#04101c']} />
      <ambientLight intensity={0.45} />
      <Stars radius={90} depth={50} count={reduced ? 1500 : 3500} factor={3} fade speed={reduced ? 0 : 0.4} />
      <Star color={color} reduced={reduced} />
      {galaxy.planets.map((p, i) => {
        const orbit = orbitFor(i, n)
        const c = color.clone().offsetHSL((orbit.hue - 0.5) * 0.3, -0.05, 0.02)
        return <PlanetBody key={p.id} planet={p} orbit={orbit} color={c} selected={selected === p.id} reduced={reduced} onSelect={onSelect} targets={targets} />
      })}
      <OrbitControls makeDefault enablePan={false} minDistance={2.5} maxDistance={20} enableDamping />
      <CameraRig targets={targets} selected={selected} focus={3.6} home={14} />
    </Canvas>
  )
}

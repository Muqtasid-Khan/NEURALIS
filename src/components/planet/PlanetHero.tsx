import { useMemo } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import type { Galaxy, Planet } from '../../data/universe'
import { GALAXIES } from '../../data/universe'
import { hasWebGL } from '../../state/prefs'
import { makeHalo, makePlanetGeometry, makePlanetMaterial, styleFor, visualFor } from '../../three/planets'

function PlanetModel({ galaxy, planet }: { galaxy: Galaxy; planet: Planet }) {
  const galaxyIndex = Math.max(0, GALAXIES.findIndex(item => item.id === galaxy.id))
  const planetIndex = Math.max(0, galaxy.planets.findIndex(item => item.id === planet.id))
  const profile = useMemo(() => visualFor(planet.id, galaxyIndex, planetIndex), [planet.id, galaxyIndex, planetIndex])
  const surface = useMemo(() => makePlanetGeometry(1, 96, profile.shape, profile.seed), [profile])
  const material = useMemo(() => makePlanetMaterial(profile.kind, profile.variant, new THREE.Color(galaxy.color), profile.seed, new THREE.Color('#fff2df'), 4, true), [profile, galaxy.color])
  const halo = useMemo(() => makeHalo(profile.kind, profile.variant, 1.13), [profile])
  const ring = useMemo(() => new THREE.MeshStandardMaterial({ color: styleFor(profile.kind, profile.variant).c3, metalness: 0.55, roughness: 0.38, transparent: true, opacity: 0.72, side: THREE.DoubleSide }), [profile])
  const group = useMemo(() => new THREE.Group(), [])
  useFrame(({ clock }) => {
    group.rotation.y = clock.elapsedTime * profile.spin
    group.rotation.z = Math.sin(clock.elapsedTime * 0.22 + profile.phase) * profile.wobble
    material.uniforms.uTime.value = clock.elapsedTime
  })
  return <group ref={node => { if (node && node !== group) node.add(group) }}>
    <group>
      <mesh geometry={surface} material={material} />
      <mesh scale={1.13}><sphereGeometry args={[1, 48, 32]} /><primitive object={halo} attach="material" /></mesh>
      {profile.ringed && <mesh rotation={[Math.PI / 2 + profile.ringTilt, 0, profile.tilt]} material={ring}><torusGeometry args={[1.43, 0.025, 8, 144]} /></mesh>}
    </group>
  </group>
}

export default function PlanetHero({ galaxy, planet }: { galaxy: Galaxy; planet: Planet }) {
  if (!hasWebGL()) return <div className="pw-hero-fallback" aria-label={planet.title + ' planet'}><div className="pw-fallback-orb" /></div>
  return <div className="pw-planet-canvas" role="img" aria-label={'Animated 3D ' + planet.title + ' planet'}>
    <Canvas camera={{ position: [0, 0, 4.25], fov: 38 }} dpr={[1, 1.35]} gl={{ alpha: true, antialias: false, powerPreference: 'low-power' }}>
      <ambientLight intensity={0.2} />
      <pointLight position={[3, 2, 4]} intensity={1.5} color="#fff1d8" />
      <PlanetModel galaxy={galaxy} planet={planet} />
    </Canvas>
    <span className="pw-planet-caption">LIVE 3D PLANET MODEL · {planet.id.toUpperCase()}</span>
  </div>
}

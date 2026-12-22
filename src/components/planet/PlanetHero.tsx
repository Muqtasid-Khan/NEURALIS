import { useMemo, useRef } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import type { Galaxy, Planet } from '../../data/universe'
import { GALAXIES } from '../../data/universe'
import { hasWebGL } from '../../state/prefs'
import { makeHalo, makePlanetGeometry, makePlanetMaterial, styleFor, visualFor } from '../../three/planets'

type PlanetInteraction = {
  rotation: React.MutableRefObject<{ x: number; y: number }>
  dragging: React.MutableRefObject<boolean>
}

function PlanetModel({ galaxy, planet, interaction }: { galaxy: Galaxy; planet: Planet; interaction: PlanetInteraction }) {
  const galaxyIndex = Math.max(0, GALAXIES.findIndex(item => item.id === galaxy.id))
  const planetIndex = Math.max(0, galaxy.planets.findIndex(item => item.id === planet.id))
  const profile = useMemo(() => visualFor(planet.id, galaxyIndex, planetIndex), [planet.id, galaxyIndex, planetIndex])
  const surface = useMemo(() => makePlanetGeometry(1, 96, profile.shape, profile.seed), [profile])
  const material = useMemo(() => makePlanetMaterial(profile.kind, profile.variant, new THREE.Color(galaxy.color), profile.seed, new THREE.Color('#fff2df'), 4, true, new THREE.Vector3(3.2, 2.4, 4.5)), [profile, galaxy.color])
  const halo = useMemo(() => makeHalo(profile.kind, profile.variant, 1.13, new THREE.Vector3(3.2, 2.4, 4.5)), [profile])
  const ring = useMemo(() => new THREE.MeshStandardMaterial({ color: styleFor(profile.kind, profile.variant).c3, metalness: 0.55, roughness: 0.38, transparent: true, opacity: 0.72, side: THREE.DoubleSide }), [profile])
  const group = useRef<THREE.Group>(null)

  useFrame(({ clock }, delta) => {
    if (group.current) {
      const target = interaction.rotation.current
      if (!interaction.dragging.current) target.y += delta * profile.spin * 0.32
      group.current.rotation.x += (target.x - group.current.rotation.x) * Math.min(1, delta * 7)
      group.current.rotation.y += (target.y - group.current.rotation.y) * Math.min(1, delta * 7)
      group.current.rotation.z = Math.sin(clock.elapsedTime * 0.22 + profile.phase) * profile.wobble
      group.current.position.y = Math.sin(clock.elapsedTime * 0.62 + profile.phase) * 0.055
      group.current.position.x = Math.sin(clock.elapsedTime * 0.31 + profile.phase) * 0.018
    }
    material.uniforms.uTime.value = clock.elapsedTime
  })

  return <group>
    <group ref={group}>
      <mesh geometry={surface} material={material} />
      <mesh scale={1.13}><sphereGeometry args={[1, 48, 32]} /><primitive object={halo} attach="material" /></mesh>
      {profile.ringed && <mesh rotation={[Math.PI / 2 + profile.ringTilt, 0, profile.tilt]} material={ring}><torusGeometry args={[1.43, 0.025, 8, 144]} /></mesh>}
    </group>
  </group>
}

export default function PlanetHero({ galaxy, planet }: { galaxy: Galaxy; planet: Planet }) {
  const rotation = useRef({ x: -0.08, y: 0 })
  const dragging = useRef(false)
  const lastPointer = useRef({ x: 0, y: 0 })
  const moved = useRef(false)

  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return
    dragging.current = true
    moved.current = false
    lastPointer.current = { x: event.clientX, y: event.clientY }
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging.current) return
    const dx = event.clientX - lastPointer.current.x
    const dy = event.clientY - lastPointer.current.y
    if (Math.abs(dx) + Math.abs(dy) > 1) moved.current = true
    rotation.current.y += dx * 0.009
    rotation.current.x = THREE.MathUtils.clamp(rotation.current.x + dy * 0.009, -0.85, 0.85)
    lastPointer.current = { x: event.clientX, y: event.clientY }
  }

  const stopDragging = (event: React.PointerEvent<HTMLDivElement>) => {
    dragging.current = false
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId)
  }

  if (!hasWebGL()) return <div className="pw-hero-fallback" aria-label={planet.title + ' planet'}><div className="pw-fallback-orb" /></div>

  return <div
    className="pw-planet-canvas pw-planet-interactive"
    role="application"
    aria-label={'Interactive 3D ' + planet.title + ' planet. Drag with a mouse or touch to rotate.'}
    tabIndex={0}
    onPointerDown={onPointerDown}
    onPointerMove={onPointerMove}
    onPointerUp={stopDragging}
    onPointerCancel={stopDragging}
    onLostPointerCapture={() => { dragging.current = false }}
    onKeyDown={event => {
      const step = 0.12
      if (event.key === 'ArrowLeft') rotation.current.y -= step
      else if (event.key === 'ArrowRight') rotation.current.y += step
      else if (event.key === 'ArrowUp') rotation.current.x = THREE.MathUtils.clamp(rotation.current.x - step, -0.85, 0.85)
      else if (event.key === 'ArrowDown') rotation.current.x = THREE.MathUtils.clamp(rotation.current.x + step, -0.85, 0.85)
      else return
      event.preventDefault()
    }}
  >
    <Canvas camera={{ position: [0, 0, 4.25], fov: 38 }} dpr={[1, 1.35]} gl={{ alpha: true, antialias: false, powerPreference: 'low-power' }}>
      <ambientLight intensity={0.2} />
      <pointLight position={[3.2, 2.4, 4.5]} intensity={2.2} color="#fff1d8" />
      <PlanetModel galaxy={galaxy} planet={planet} interaction={{ rotation, dragging }} />
    </Canvas>
    <span className="pw-planet-caption">DRAG / TOUCH TO ROTATE · {planet.id.toUpperCase()}</span>
    <span className="pw-planet-hint" aria-hidden="true">↔ DRAG TO EXPLORE</span>
  </div>
}

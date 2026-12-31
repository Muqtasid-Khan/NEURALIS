import { useEffect, useMemo, useRef, useCallback, useState } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import type { Galaxy, Planet } from '../../data/universe'
import { GALAXIES, orbitFor } from '../../data/universe'
import { hasWebGL, useReducedMotion } from '../../state/prefs'
import { readDisplay } from '../../state/resolution'
import { getQuality } from '../../state/quality'
import { makeCloudMaterial, makeHalo, makePlanetGeometry, makePlanetMaterial, makeRingMaterial, ringBounds, styleFor, visualFor } from '../../three/planets'
import PlanetSignature from '../../three/signatures'
import HeroWeather from './HeroWeather'

type PlanetInteraction = {
  rotation: React.MutableRefObject<{ x: number; y: number }>
  dragging: React.MutableRefObject<boolean>
}

function PlanetModel({ galaxy, planet, interaction, reduced, coarse }: { galaxy: Galaxy; planet: Planet; interaction: PlanetInteraction; reduced: boolean; coarse: boolean }) {
  const galaxyIndex = Math.max(0, GALAXIES.findIndex(item => item.id === galaxy.id))
  const planetIndex = Math.max(0, galaxy.planets.findIndex(item => item.id === planet.id))
  const profile = useMemo(() => visualFor(planet.id, galaxyIndex, planetIndex), [planet.id, galaxyIndex, planetIndex])
  const surface = useMemo(() => makePlanetGeometry(1, getQuality().tier === 'light' ? 64 : 96, profile.shape, profile.seed, profile.kind), [profile])
  // Match the GalaxyScene shader palette and lighting while keeping the hero self-contained.
  const color = useMemo(() => new THREE.Color(galaxy.color), [galaxy.color])
  const sun = useMemo(() => color.clone().lerp(new THREE.Color('#fff4e4'), 0.7), [color])
  const light = useMemo(() => new THREE.Vector3(3.2, 2.4, 4.5), [])
  const material = useMemo(() => makePlanetMaterial(profile.kind, profile.variant, color, profile.seed, sun, 4, true, light, profile.weatherIndex, profile.biomeId), [profile, color, sun, light])
  const halo = useMemo(() => makeHalo(profile.kind, profile.variant, 1.28, light, profile.biomeId), [profile, light])
  const cloud = useMemo(() => (profile.kind === 'terran' || profile.kind === 'storm') ? makeCloudMaterial(profile.seed, sun, 4, light, profile.kind === 'storm' ? 1 : 0) : null, [profile, sun, light])
  const ring = useMemo(() => {
    if (!profile.ringed) return null
    const [inner, outer] = ringBounds(1)
    return makeRingMaterial(new THREE.Color(styleFor(profile.kind, profile.variant, profile.biomeId).c3).lerp(color, 0.15), profile.seed, inner, outer, 1, light)
  }, [profile, color, light])
  const [ringInner, ringOuter] = ringBounds(1)
  const hue = orbitFor(planetIndex, galaxy.planets.length).hue
  const spinner = useRef<THREE.Mesh>(null)
  const clouds = useRef<THREE.Mesh>(null)
  const group = useRef<THREE.Group>(null)
  useEffect(() => () => { [surface, material, halo, cloud, ring].forEach(item => item?.dispose()) }, [surface, material, halo, cloud, ring])

  useFrame(({ clock }, delta) => {
    if (group.current) {
      const target = interaction.rotation.current
      if (!interaction.dragging.current) {
        const axis = (['x', 'y', 'z'] as const)[profile.axis]
        if (spinner.current) spinner.current.rotation[axis] += delta * profile.spin
        if (clouds.current) clouds.current.rotation.y += delta * profile.spin * 1.35
      }
      group.current.rotation.x += (target.x - group.current.rotation.x) * Math.min(1, delta * 7)
      group.current.rotation.y += (target.y - group.current.rotation.y) * Math.min(1, delta * 7)
      group.current.rotation.z = Math.sin(clock.elapsedTime * 0.22 + profile.phase) * profile.wobble
      group.current.position.y = Math.sin(clock.elapsedTime * 0.62 + profile.phase) * 0.055
      group.current.position.x = Math.sin(clock.elapsedTime * 0.31 + profile.phase) * 0.018
    }
    material.uniforms.uTime.value = clock.elapsedTime
    if (cloud) cloud.uniforms.uTime.value = clock.elapsedTime
  })

  return <group>
    <group ref={group}>
      <group rotation={[profile.tilt, hue * 0.55, profile.tilt * 0.4]}>
        <mesh ref={spinner} geometry={surface} material={material} />
        {cloud && <mesh ref={clouds} scale={1.014} geometry={surface} material={cloud} />}
        {ring && <mesh rotation={[Math.PI / 2 + profile.ringTilt, profile.phase, profile.ringTilt * 0.35]} material={ring}><ringGeometry args={[ringInner, ringOuter, 128]} /></mesh>}
      </group>
      <mesh scale={1.28}><sphereGeometry args={[1, 48, 32]} /><primitive object={halo} attach="material" /></mesh>
      <HeroWeather planetId={planet.id} material={material} cloud={cloud} halo={halo} reduced={reduced} coarse={coarse} />
      <PlanetSignature id={planet.id} radius={0.92} reduced={reduced} />
    </group>
  </group>
}

export default function PlanetHero({ galaxy, planet }: { galaxy: Galaxy; planet: Planet }) {
  const rotation = useRef({ x: -0.08, y: 0 })
  const dragging = useRef(false)
  const lastPointer = useRef({ x: 0, y: 0 })
  const moved = useRef(false)
  const reduced = useReducedMotion()
  const coarse = useMemo(() => typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches, [])
  const [visible, setVisible] = useState(true), io = useRef<IntersectionObserver | null>(null)
  // Stop drawing the hero once it is scrolled away, so reading the guide is not competing with a 3D loop.
  const watch = useCallback((el: HTMLDivElement | null) => {
    io.current?.disconnect()
    if (!el || typeof IntersectionObserver === 'undefined') return
    io.current = new IntersectionObserver(([e]) => setVisible(e.isIntersecting)); io.current.observe(el)
  }, [])
  const display = readDisplay()
  // The hero is one small canvas, so it renders at the device's pixel ratio up to 2x.
  // Devices on the Light tier stop at 1.5x (about 44% fewer pixels than 2x) without antialiasing.
  const light = getQuality().tier === 'light'
  const heroDpr: number | [number, number] = [1, Math.min(display.deviceDpr, light ? 1.5 : 2)]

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
    ref={watch}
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
    <Canvas key={planet.id} camera={{ position: [0, 0, visualFor(planet.id, Math.max(0, GALAXIES.findIndex(g => g.id === galaxy.id)), Math.max(0, galaxy.planets.findIndex(p => p.id === planet.id))).ringed ? 8 : 5.0], fov: 38 }} frameloop={visible ? 'always' : 'never'} dpr={heroDpr} gl={{ alpha: true, antialias: !light, powerPreference: 'low-power' }}>
      <ambientLight intensity={0.2} />
      <pointLight position={[3.2, 2.4, 4.5]} intensity={2.2} color="#fff1d8" />
      <PlanetModel galaxy={galaxy} planet={planet} interaction={{ rotation, dragging }} reduced={reduced} coarse={coarse} />
    </Canvas>
    <span className="pw-planet-caption">DRAG / TOUCH TO ROTATE · {planet.id.toUpperCase()}</span>
    <span className="pw-planet-hint" aria-hidden="true">↔ DRAG TO EXPLORE</span>
  </div>
}

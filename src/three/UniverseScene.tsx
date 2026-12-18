import { useMemo, useRef, useState, MutableRefObject } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { OrbitControls, Stars, Html } from '@react-three/drei'
import * as THREE from 'three'
import { GALAXIES, Galaxy } from '../data/universe'
import { CameraRig, announce, usePulse } from './shared'
import { DeepField, Nebula, galaxyGeometry, glowGeometry, useSpriteMaterial } from './cosmos'
import { galaxyPlacement, galaxyShape } from './layout'

interface PortalProps { galaxy: Galaxy; index: number; selected: boolean; reduced: boolean; reduceCount: boolean; onSelect: (id: string) => void; onHover: (id: string | null) => void; targets: MutableRefObject<Map<string, THREE.Object3D>> }
function Portal({ galaxy, index, selected, reduced, reduceCount, onSelect, onHover, targets }: PortalProps) {
  const [hovered, setHovered] = useState(false)
  const spin = useRef<THREE.Group>(null), body = useRef<THREE.Group>(null), ring = useRef<THREE.MeshBasicMaterial>(null)
  const pulse = usePulse(hovered, reduced), pl = galaxyPlacement(index), shape = galaxyShape(index)
  const geo = useMemo(() => galaxyGeometry(galaxy.color, index, shape, reduceCount ? 3200 : shape.count), [galaxy.color, index, reduceCount]) // eslint-disable-line react-hooks/exhaustive-deps
  const core = useMemo(() => glowGeometry(galaxy.color, 9), [galaxy.color]), mat = useSpriteMaterial(0.85), coreMat = useSpriteMaterial(0.7)
  useFrame((_, dt) => {
    if (spin.current && !reduced) spin.current.rotation.y += dt * pl.spin
    const o = pulse(Math.min(dt, 0.05), selected ? 1.1 : 1); body.current?.scale.setScalar(o.s)
    mat.uniforms.uOpacity.value = Math.min(1, 0.78 + (o.glow - 0.16) * 0.55); coreMat.uniforms.uOpacity.value = 0.55 + (o.glow - 0.16) * 0.9
    if (ring.current) ring.current.opacity = o.ring * 0.7
  })
  const over = (e: { stopPropagation: () => void }) => { e.stopPropagation(); setHovered(true); onHover(galaxy.id); announce('planet') }
  const out = () => { setHovered(false); onHover(null); announce('none') }
  return (
    <group position={pl.pos} scale={pl.scale} ref={g => { if (g) targets.current.set(galaxy.id, g); else targets.current.delete(galaxy.id) }}>
      <group ref={body} onPointerOver={over} onPointerOut={out} onClick={e => { e.stopPropagation(); onSelect(galaxy.id) }}>
        <group rotation={[pl.tilt, 0, pl.roll]}>
          <group ref={spin}><points geometry={geo} material={mat} frustumCulled={false} /></group>
          <points geometry={core} material={coreMat} frustumCulled={false} />
          <mesh rotation-x={Math.PI / 2}><ringGeometry args={[2.45, 2.5, 128]} /><meshBasicMaterial ref={ring} color="#cfe6ff" transparent opacity={0} side={THREE.DoubleSide} depthWrite={false} blending={THREE.AdditiveBlending} /></mesh>
        </group>
        <mesh><sphereGeometry args={[2.3, 12, 8]} /><meshBasicMaterial transparent opacity={0} depthWrite={false} /></mesh>
        <Html center position={[0, 2.9, 0]} distanceFactor={14} style={{ pointerEvents: 'none' }}>
          <span style={{ whiteSpace: 'nowrap', fontSize: hovered || selected ? 14 : 10.5, letterSpacing: '.14em', textTransform: 'uppercase', opacity: hovered || selected ? 1 : 0.5, transition: 'all .3s', color: '#E9EEF5', textShadow: '0 0 8px #000, 0 0 2px #000', fontWeight: hovered || selected ? 600 : 400 }}>{galaxy.short}</span>
        </Html>
      </group>
    </group>
  )
}

export interface UniverseSceneProps { selected: string | null; onSelect: (id: string | null) => void; onHover: (id: string | null) => void; reduced: boolean; entering: boolean; lowPower: boolean }
export default function UniverseScene({ selected, onSelect, onHover, reduced, entering, lowPower }: UniverseSceneProps) {
  const targets = useRef(new Map<string, THREE.Object3D>()), colors = useMemo(() => GALAXIES.map(g => g.color), [])
  return (
    <Canvas dpr={[1, lowPower ? 1 : 1.5]} camera={{ position: [0, 11, 40], fov: 50, near: 0.05, far: 600 }} onPointerMissed={() => onSelect(null)}
      gl={{ antialias: !lowPower, powerPreference: 'high-performance' }} aria-label="Interactive 3D universe of ten galaxies. A list of galaxies is available in the index.">
      <Nebula a="#1b3d7a" b="#5a2a6e" seed={3.7} amount={0.22} reduced={reduced} />
      <Stars radius={110} depth={60} count={reduced || lowPower ? 1800 : 5000} factor={3.2} saturation={0.2} fade speed={reduced ? 0 : 0.25} />
      <DeepField colors={colors} />
      {GALAXIES.map((g, i) => <Portal key={g.id} galaxy={g} index={i} selected={selected === g.id} reduced={reduced} reduceCount={lowPower} onSelect={onSelect} onHover={onHover} targets={targets} />)}
      <OrbitControls makeDefault enablePan={false} minDistance={entering ? 0.4 : 5} maxDistance={42} enableDamping dampingFactor={0.06} rotateSpeed={0.5} zoomSpeed={0.6} autoRotate={!reduced && !selected && !entering} autoRotateSpeed={0.25} />
      <CameraRig targets={targets} selected={selected} focus={entering ? 1.1 : 6} home={26} intro={!reduced} speed={entering ? 4.2 : 3} />
    </Canvas>
  )
}

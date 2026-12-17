import { useMemo, useRef, useState, MutableRefObject } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { OrbitControls, Stars, Html } from '@react-three/drei'
import * as THREE from 'three'
import { GALAXIES, Galaxy } from '../data/universe'
import { rng, gauss } from '../ml/core'
import { CameraRig, announce, usePulse } from './shared'

function spiral(color: string, seed: number) {
  const r = rng(seed * 31 + 7), n = 1400, pos = new Float32Array(n * 3), col = new Float32Array(n * 3), base = new THREE.Color(color), c = new THREE.Color()
  for (let i = 0; i < n; i++) {
    const rad = 0.15 + Math.pow(r(), 0.7) * 1.9, ang = (i % 3) * 2.094 + rad * 1.9 + gauss(r) * 0.16
    pos.set([Math.cos(ang) * rad, gauss(r) * 0.07 * (1 - rad / 2.4), Math.sin(ang) * rad], i * 3)
    c.copy(base).lerp(new THREE.Color('#ffffff'), Math.max(0, 0.8 - rad * 0.6)); col.set([c.r, c.g, c.b], i * 3)
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); return g
}

function Portal({ galaxy, index, selected, reduced, onSelect, targets }: { galaxy: Galaxy; index: number; selected: boolean; reduced: boolean; onSelect: (id: string) => void; targets: MutableRefObject<Map<string, THREE.Object3D>> }) {
  const [hovered, setHovered] = useState(false)
  const spin = useRef<THREE.Group>(null), body = useRef<THREE.Group>(null), glow = useRef<THREE.MeshBasicMaterial>(null), ring = useRef<THREE.MeshBasicMaterial>(null)
  const pulse = usePulse(hovered, reduced), geo = useMemo(() => spiral(galaxy.color, index), [galaxy.color, index])
  const a = (index / GALAXIES.length) * Math.PI * 2, pos: [number, number, number] = [Math.cos(a) * (7 + (index % 2) * 2), Math.sin(index * 1.7) * 2.2, Math.sin(a) * (7 + (index % 2) * 2)]
  const tilt = 0.4 + (index % 4) * 0.35, spd = (index % 2 ? -1 : 1) * (0.08 + (index % 5) * 0.035)
  useFrame((_, dt) => {
    if (spin.current && !reduced) spin.current.rotation.y += dt * spd
    const o = pulse(Math.min(dt, 0.05), selected ? 1.1 : 1); body.current?.scale.setScalar(o.s)
    if (glow.current) glow.current.opacity = o.glow; if (ring.current) ring.current.opacity = o.ring
  })
  return (
    <group position={pos} ref={g => { if (g) targets.current.set(galaxy.id, g); else targets.current.delete(galaxy.id) }}>
      <group ref={body} onPointerOver={e => { e.stopPropagation(); setHovered(true); announce('planet') }} onPointerOut={() => { setHovered(false); announce('none') }} onClick={e => { e.stopPropagation(); onSelect(galaxy.id) }}>
        <group rotation={[tilt, 0, 0.2 * index]}>
          <group ref={spin}><points geometry={geo}><pointsMaterial size={0.045} vertexColors transparent opacity={0.9} sizeAttenuation depthWrite={false} blending={THREE.AdditiveBlending} /></points></group>
          <mesh rotation-x={Math.PI / 2}><ringGeometry args={[2.35, 2.4, 96]} /><meshBasicMaterial ref={ring} color="#ffffff" transparent opacity={0} side={THREE.DoubleSide} depthWrite={false} blending={THREE.AdditiveBlending} /></mesh>
        </group>
        <mesh><sphereGeometry args={[0.18, 32, 24]} /><meshBasicMaterial color={new THREE.Color(galaxy.color).lerp(new THREE.Color('#fff'), 0.5)} /></mesh>
        <mesh scale={5.5}><sphereGeometry args={[0.18, 24, 16]} /><meshBasicMaterial ref={glow} color={galaxy.color} transparent opacity={0.1} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.BackSide} /></mesh>
        <mesh><sphereGeometry args={[2.2, 12, 8]} /><meshBasicMaterial transparent opacity={0} depthWrite={false} /></mesh>
        <Html center position={[0, 2.5, 0]} distanceFactor={14} style={{ pointerEvents: 'none' }}>
          <span style={{ whiteSpace: 'nowrap', fontSize: hovered || selected ? 15 : 11, opacity: hovered || selected ? 1 : 0.6, transition: 'all .25s', color: '#F5F3EC', textShadow: '0 0 6px #000', fontWeight: hovered || selected ? 600 : 400 }}>{galaxy.n}. {galaxy.short}</span>
        </Html>
      </group>
    </group>
  )
}

export default function UniverseScene({ selected, onSelect, reduced }: { selected: string | null; onSelect: (id: string | null) => void; reduced: boolean }) {
  const targets = useRef(new Map<string, THREE.Object3D>())
  return (
    <Canvas dpr={[1, 1.5]} camera={{ position: [0, 6, 19], fov: 50 }} onPointerMissed={() => onSelect(null)} aria-label="3D map of the ten NEURALIS galaxies. A list of galaxies follows the scene.">
      <color attach="background" args={['#03101b']} />
      <ambientLight intensity={0.6} />
      <Stars radius={120} depth={60} count={reduced ? 1800 : 4500} factor={3.5} fade speed={reduced ? 0 : 0.3} />
      {GALAXIES.map((g, i) => <Portal key={g.id} galaxy={g} index={i} selected={selected === g.id} reduced={reduced} onSelect={onSelect} targets={targets} />)}
      <OrbitControls makeDefault enablePan={false} minDistance={5} maxDistance={32} enableDamping autoRotate={!reduced} autoRotateSpeed={0.35} />
      <CameraRig targets={targets} selected={selected} focus={6} home={21} />
    </Canvas>
  )
}

import { useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'

function seeded(seed: number) {
  let s = seed >>> 0
  return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296 }
}

function KnowledgeCore() {
  const root = useRef<THREE.Group>(null)
  const core = useRef<THREE.Group>(null)
  const ringA = useRef<THREE.Group>(null)
  const ringB = useRef<THREE.Group>(null)
  const ringC = useRef<THREE.Group>(null)
  const orbit = useRef<THREE.Group>(null)

  const { viewport } = useThree()
  const fit = Math.min(1, viewport.width / 5.4, viewport.height / 4.6)
  const stars = useMemo(() => {
    const rnd = seeded(46197), n = 420, pos = new Float32Array(n * 3)
    for (let i = 0; i < n; i++) {
      const r = 5 + rnd() * 11, t = rnd() * Math.PI * 2, p = Math.acos(2 * rnd() - 1)
      pos[i * 3] = r * Math.sin(p) * Math.cos(t)
      pos[i * 3 + 1] = r * Math.cos(p) * 0.7
      pos[i * 3 + 2] = r * Math.sin(p) * Math.sin(t)
    }
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    return geo
  }, [])

  useFrame(({ clock, pointer }, delta) => {
    const t = clock.elapsedTime, d = Math.min(delta, .05)
    if (root.current) {
      root.current.rotation.y = Math.sin(t * .3) * .25
      root.current.rotation.x = THREE.MathUtils.lerp(root.current.rotation.x, pointer.y * .14 - .08, .035)
      root.current.rotation.z = THREE.MathUtils.lerp(root.current.rotation.z, -pointer.x * .1, .035)
      root.current.position.y = Math.sin(t * .55) * .06
    }
    if (core.current) core.current.rotation.y -= d * .12
    if (ringA.current) ringA.current.rotation.y += d * .55
    if (ringB.current) ringB.current.rotation.y += d * -.4
    if (ringC.current) ringC.current.rotation.y += d * .28
    if (orbit.current) orbit.current.rotation.y += d * .24
  })

  return <>
    <ambientLight intensity={.38} />
    <pointLight position={[4.5, 3.2, 5.5]} intensity={46} color="#f2dfbe" distance={26} decay={2} />
    <pointLight position={[-6, -2.5, -3.5]} intensity={22} color="#6fb7ad" distance={24} decay={2} />
    <pointLight position={[0, 0, -6]} intensity={12} color="#b97855" distance={18} decay={2} />
    <group ref={root} scale={fit}>
      <group ref={core}>
        <mesh>
          <sphereGeometry args={[1.12, 64, 64]} />
          <meshStandardMaterial color="#10222f" metalness={.88} roughness={.26} emissive="#28545d" emissiveIntensity={.34} />
        </mesh>
        <mesh scale={1.018}>
          <icosahedronGeometry args={[1.12, 2]} />
          <meshBasicMaterial color="#d9b77c" wireframe transparent opacity={.24} />
        </mesh>
        <mesh>
          <sphereGeometry args={[1.2, 48, 48]} />
          <meshBasicMaterial color="#70b8ad" side={THREE.BackSide} transparent opacity={.2} depthWrite={false} />
        </mesh>
      </group>

      <group ref={ringA}><mesh rotation={[Math.PI / 2.25, .24, .32]}>
        <torusGeometry args={[1.78, .008, 8, 160]} />
        <meshBasicMaterial color="#e3c48e" transparent opacity={.78} />
      </mesh></group>
      <group ref={ringB}><mesh rotation={[Math.PI / 1.72, -.42, 1.08]}>
        <torusGeometry args={[2.14, .006, 8, 160]} />
        <meshBasicMaterial color="#8fc9bf" transparent opacity={.48} />
      </mesh></group>
      <group ref={ringC}><mesh rotation={[Math.PI / 2.9, .9, -.55]}>
        <torusGeometry args={[2.48, .004, 8, 160]} />
        <meshBasicMaterial color="#e3c48e" transparent opacity={.26} />
      </mesh></group>

      <group ref={orbit} rotation={[.32, 0, .2]}>
        <mesh position={[1.78, 0, 0]}><sphereGeometry args={[.065, 16, 16]} /><meshStandardMaterial color="#e8c995" emissive="#b98f4f" emissiveIntensity={.7} metalness={.7} roughness={.3} /></mesh>
        <mesh position={[-2.14, 0, 0]}><sphereGeometry args={[.042, 14, 14]} /><meshStandardMaterial color="#8fc9bf" emissive="#3c8a82" emissiveIntensity={.6} metalness={.6} roughness={.35} /></mesh>
      </group>
      <mesh position={[-3.4, 1.7, -2.2]}><sphereGeometry args={[.2, 24, 24]} /><meshStandardMaterial color="#7b6a55" roughness={.8} metalness={.1} /></mesh>
      <mesh position={[3.8, -1.5, -3.4]}><sphereGeometry args={[.14, 20, 20]} /><meshStandardMaterial color="#46615f" roughness={.75} metalness={.15} /></mesh>
    </group>
    <points geometry={stars}><pointsMaterial size={.035} color="#eadcc4" transparent opacity={.66} sizeAttenuation depthWrite={false} /></points>
  </>
}

export default function SplashScene() {
  return <Canvas
    camera={{ position: [0, .25, 5.9], fov: 36, near: .1, far: 60 }}
    dpr={[1, 1.5]}
    gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
    style={{ position: 'absolute', inset: 0, background: 'transparent' }}
    aria-hidden="true"
  >
    <KnowledgeCore />
  </Canvas>
}

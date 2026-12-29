import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

/**
 * DactyloVox's signature visual: a calm signal-translation network around an
 * Earth-like world. All geometry is created once; frame work only updates transforms.
 */
export default function DactyloVoxOrbit({ radius, reduced }: { radius: number; reduced: boolean }) {
  const root = useRef<THREE.Group>(null)
  const waveBars = useRef<(THREE.Mesh | null)[]>([])
  const signalNodes = useRef<(THREE.Mesh | null)[]>([])
  const handGroups = useRef<(THREE.Group | null)[]>([])

  const arcs = useMemo(() => {
    const pairs = [
      [[-0.48, 0.34, 0.82], [0.18, 0.72, 0.58], [0.76, 0.22, 0.48]],
      [[0.76, 0.22, 0.48], [0.44, -0.38, 0.82], [-0.35, -0.54, 0.72]],
      [[-0.35, -0.54, 0.72], [-0.78, -0.12, 0.48], [-0.48, 0.34, 0.82]],
    ]
    return pairs.map(points => {
      const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p).normalize().multiplyScalar(radius * 1.035)))
      return new THREE.TubeGeometry(curve, 48, radius * 0.0045, 5, false)
    })
  }, [radius])

  const handGeometry = useMemo(() => {
    const s = new THREE.Shape()
    // Minimal open-palm pictogram silhouette, deliberately abstract rather than a realistic hand.
    s.moveTo(-0.16, -0.22); s.lineTo(-0.18, 0.10); s.quadraticCurveTo(-0.18, 0.18, -0.12, 0.18)
    s.quadraticCurveTo(-0.06, 0.18, -0.06, 0.10); s.lineTo(-0.055, 0.31)
    s.quadraticCurveTo(-0.05, 0.39, 0.015, 0.39); s.quadraticCurveTo(0.075, 0.39, 0.075, 0.31)
    s.lineTo(0.08, 0.13); s.lineTo(0.105, 0.27); s.quadraticCurveTo(0.12, 0.34, 0.18, 0.32)
    s.quadraticCurveTo(0.23, 0.30, 0.21, 0.23); s.lineTo(0.18, 0.02)
    s.quadraticCurveTo(0.30, 0.17, 0.34, 0.09); s.quadraticCurveTo(0.37, 0.04, 0.32, -0.02)
    s.lineTo(0.16, -0.25); s.quadraticCurveTo(0.02, -0.37, -0.13, -0.29); s.closePath()
    return new THREE.ShapeGeometry(s, 12)
  }, [])

  useFrame(({ clock }, dt) => {
    const t = reduced ? 0 : clock.elapsedTime
    if (root.current && !reduced) root.current.rotation.y += dt * 0.035
    waveBars.current.forEach((bar, i) => {
      if (!bar) return
      const pulse = reduced ? 0.5 : 0.5 + 0.5 * Math.sin(t * 1.55 - i * 0.58)
      bar.scale.y = 0.45 + pulse * 1.2
    })
    signalNodes.current.forEach((node, i) => {
      if (!node) return
      const pulse = reduced ? 0.75 : 0.62 + 0.38 * Math.sin(t * 1.3 + i * 1.7)
      node.scale.setScalar(pulse)
    })
    handGroups.current.forEach((hand, i) => {
      if (!hand) return
      hand.position.y = Math.sin(t * 0.55 + i * 2.1) * radius * 0.035
      hand.rotation.z = Math.sin(t * 0.35 + i) * 0.045
    })
  })

  const nodePositions = [[-0.48, 0.34, 0.82], [0.76, 0.22, 0.48], [-0.35, -0.54, 0.72], [0.12, 0.78, -0.58]]
  const handPositions = [[-1.12, 0.68, 0.25], [1.06, -0.48, 0.22], [0.05, 1.12, -0.35]]
  return (
    <group ref={root}>
      <mesh rotation={[Math.PI / 2.35, 0.18, 0.12]} scale={[radius * 1.42, radius * 1.42, 1]}>
        <torusGeometry args={[1, radius * 0.006, 6, 160]} />
        <meshBasicMaterial color="#48c9ed" transparent opacity={0.38} />
      </mesh>
      <mesh rotation={[Math.PI / 2.8, -0.35, 0.4]} scale={[radius * 1.58, radius * 1.58, 1]}>
        <torusGeometry args={[1, radius * 0.0035, 5, 160]} />
        <meshBasicMaterial color="#9a8cff" transparent opacity={0.24} />
      </mesh>
      {arcs.map((geometry, i) => <mesh key={i} geometry={geometry}>
        <meshBasicMaterial color={i === 1 ? '#9c8cff' : '#55d9ef'} transparent opacity={0.56} />
      </mesh>)}
      {nodePositions.map((p, i) => <mesh key={i} ref={el => { signalNodes.current[i] = el }} position={new THREE.Vector3(...p).normalize().multiplyScalar(radius * 1.045)}>
        <sphereGeometry args={[radius * 0.027, 12, 10]} />
        <meshBasicMaterial color="#72e5f5" />
      </mesh>)}
      {handPositions.map((p, i) => <group key={i} ref={el => { handGroups.current[i] = el }} position={new THREE.Vector3(...p).normalize().multiplyScalar(radius * 1.72)} lookAt={new THREE.Vector3(0, 0, 0)}>
        <mesh geometry={handGeometry} scale={radius * 0.55}>
          <meshBasicMaterial color={i === 1 ? '#ffb49c' : '#7bdcf2'} transparent opacity={0.72} side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[radius * 0.18, -radius * 0.29, -radius * 0.008]}>
          <circleGeometry args={[radius * 0.035, 20]} />
          <meshBasicMaterial color="#d8a8ff" transparent opacity={0.8} />
        </mesh>
      </group>)}
      {Array.from({ length: 18 }, (_, i) => {
        const a = (i / 18) * Math.PI * 2
        return <mesh key={i} ref={el => { waveBars.current[i] = el }} position={[Math.cos(a) * radius * 1.38, Math.sin(a) * radius * 0.66, radius * 0.12]} rotation={[0, 0, a]}>
          <boxGeometry args={[radius * 0.026, radius * 0.15, radius * 0.018]} />
          <meshBasicMaterial color={i % 5 === 0 ? '#ffad9b' : i % 3 === 0 ? '#b69bff' : '#55d9ef'} transparent opacity={0.78} />
        </mesh>
      })}
    </group>
  )
}

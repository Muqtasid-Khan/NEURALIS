import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

/**
 * DactyloVox identity: a scientific hand-landmark rig and communication traces.
 * No pictogram hands or decorative orbital rings; the geometry represents tracked joints.
 */
export default function DactyloVoxOrbit({ radius, reduced }: { radius: number; reduced: boolean }) {
  const root = useRef<THREE.Group>(null)
  const joints = useRef<(THREE.Mesh | null)[]>([])
  const tips = useRef<(THREE.Mesh | null)[]>([])
  const bars = useRef<(THREE.Mesh | null)[]>([])
  const points = useMemo(() => {
    const raw: [number, number, number][] = [
      [0, -0.28, 0], [-0.12, -0.16, 0.02], [-0.22, -0.04, 0.04], [-0.29, 0.07, 0.06], [-0.35, 0.17, 0.08],
      [-0.12, 0.02, 0.02], [-0.13, 0.18, 0.05], [-0.14, 0.32, 0.08], [-0.15, 0.44, 0.1],
      [-0.02, 0.03, 0.03], [-0.01, 0.22, 0.06], [0, 0.39, 0.09], [0.01, 0.52, 0.11],
      [0.08, 0.01, 0.02], [0.10, 0.18, 0.05], [0.12, 0.33, 0.08], [0.14, 0.44, 0.1],
      [0.17, -0.04, 0.01], [0.22, 0.09, 0.04], [0.26, 0.20, 0.07], [0.29, 0.29, 0.09],
    ]
    return raw.map(([x, y, z]) => new THREE.Vector3(x * radius * 1.55, y * radius * 1.55, z * radius * 1.55 + radius * 1.035))
  }, [radius])
  const bones = useMemo(() => {
    const links: [number, number][] = [[0,1],[1,2],[2,3],[3,4],[0,5],[5,6],[6,7],[7,8],[0,9],[9,10],[10,11],[11,12],[0,13],[13,14],[14,15],[15,16],[0,17],[17,18],[18,19],[19,20],[5,9],[9,13],[13,17]]
    return links.map(([a,b]) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([points[a], points[b]]), 8, radius * 0.007, 5, false))
  }, [points, radius])
  useFrame(({ clock }, dt) => {
    const t = reduced ? 0 : clock.elapsedTime
    if (root.current && !reduced) root.current.rotation.y += dt * 0.025
    joints.current.forEach((joint, i) => {
      if (!joint) return
      const pulse = reduced ? 0.8 : 0.72 + 0.28 * Math.sin(t * 1.6 + i * 0.41)
      joint.scale.setScalar(pulse)
    })
    tips.current.forEach((tip, i) => {
      if (!tip) return
      tip.scale.setScalar(reduced ? 1 : 0.75 + 0.25 * Math.sin(t * 2 + i))
    })
    bars.current.forEach((bar, i) => {
      if (bar) bar.scale.y = reduced ? 0.7 : 0.45 + 0.65 * (0.5 + 0.5 * Math.sin(t * 2.1 - i * 0.55))
    })
  })
  return <group ref={root}>
    <group position={[-radius * 0.16, 0, 0]}>
      {bones.map((geometry, i) => <mesh key={'bone'+i} geometry={geometry}><meshStandardMaterial color="#75cbd5" emissive="#1b5664" emissiveIntensity={0.45} roughness={0.48} metalness={0.32} transparent opacity={0.76} /></mesh>)}
      {points.map((p, i) => <mesh key={'joint'+i} ref={el => { joints.current[i] = el }} position={p}>
        <sphereGeometry args={[radius * (i === 0 ? 0.025 : 0.018), 14, 10]} />
        <meshStandardMaterial color={i === 0 ? '#e5c28e' : '#a8e5e7'} emissive="#287f8a" emissiveIntensity={0.45} roughness={0.3} metalness={0.28} />
      </mesh>)}
      {[4,8,12,16,20].map((i,k) => <mesh key={'tip'+i} ref={el => { tips.current[k] = el }} position={points[i]}>
        <sphereGeometry args={[radius * 0.032, 16, 12]} />
        <meshBasicMaterial color={k % 2 ? '#e7c18c' : '#9de6e8'} transparent opacity={0.88} />
      </mesh>)}
    </group>
    <group position={[0, -radius * 0.64, radius * 1.14]}>
      {Array.from({length:17},(_,i)=><mesh key={i} ref={el=>{bars.current[i]=el}} position={[(i-8)*radius*0.075,0,0]}>
        <boxGeometry args={[radius*0.022,radius*0.15,radius*0.018]}/>
        <meshBasicMaterial color={i%4===0?'#d7b17a':'#69c7d2'} transparent opacity={0.72}/>
      </mesh>)}
    </group>
  </group>
}

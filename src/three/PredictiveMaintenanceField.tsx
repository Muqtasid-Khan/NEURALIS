import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

/** Predictive-maintenance identity: a compact industrial rotor and condition sensors. */
export default function PredictiveMaintenanceField({ radius, reduced }: { radius: number; reduced: boolean }) {
  const rotor=useRef<THREE.Group>(null), pulse=useRef<THREE.Mesh>(null)
  const spokes=useMemo(()=>Array.from({length:8},(_,i)=>i*Math.PI/4),[])
  useFrame(({clock},dt)=>{
    if(rotor.current&&!reduced)rotor.current.rotation.z+=dt*0.24
    if(pulse.current)pulse.current.scale.setScalar(reduced?0.8:0.65+0.35*(0.5+0.5*Math.sin(clock.elapsedTime*3.1)))
  })
  return <group position={[radius*1.32,0,radius*0.28]} scale={radius*0.72}>
    <group ref={rotor}>
      <mesh rotation={[Math.PI/2,0,0]}><cylinderGeometry args={[0.24,0.24,0.12,48]}/><meshStandardMaterial color="#7b8992" metalness={0.88} roughness={0.28}/></mesh>
      <mesh rotation={[Math.PI/2,0,0]}><cylinderGeometry args={[0.11,0.11,0.18,32]}/><meshStandardMaterial color="#c6a16d" metalness={0.9} roughness={0.22}/></mesh>
      {spokes.map((a,i)=><mesh key={i} position={[Math.cos(a)*0.18,Math.sin(a)*0.18,0]} rotation={[0,0,a]}><boxGeometry args={[0.24,0.055,0.065]}/><meshStandardMaterial color="#9eabb1" metalness={0.84} roughness={0.3}/></mesh>)}
    </group>
    <mesh position={[0,0,0.18]}><cylinderGeometry args={[0.31,0.31,0.035,48]}/><meshStandardMaterial color="#52636d" metalness={0.82} roughness={0.35}/></mesh>
    <mesh ref={pulse} position={[0.36,0.29,0.2]}><sphereGeometry args={[0.055,18,14]}/><meshStandardMaterial color="#e5b875" emissive="#c17839" emissiveIntensity={0.85} metalness={0.5} roughness={0.25}/></mesh>
    {[-1,1].map((side,i)=><mesh key={i} position={[side*0.44,0.02,0.16]} rotation={[0,0,side*0.2]}><boxGeometry args={[0.18,0.035,0.035]}/><meshBasicMaterial color="#74b9c1" transparent opacity={0.72}/></mesh>)}
  </group>
}

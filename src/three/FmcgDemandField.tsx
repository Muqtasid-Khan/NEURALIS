import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

/** FMCG identity: warehouse-to-store distribution paths with moving demand signals. */
export default function FmcgDemandField({ radius, reduced }: { radius: number; reduced: boolean }) {
  const pulses = useRef<(THREE.Mesh | null)[]>([])
  const routes = useMemo(() => {
    const scale = radius * 1.55
    const paths = [
      [[-0.82,0.28,0.42],[-0.36,0.58,0.72],[0.16,0.44,0.9],[0.72,0.18,0.58]],
      [[-0.72,-0.18,0.62],[-0.26,-0.42,0.9],[0.26,-0.3,0.94],[0.76,-0.08,0.58]],
      [[-0.1,0.78,0.5],[0.22,0.56,0.78],[0.54,0.42,0.72],[0.78,0.12,0.56]],
    ]
    return paths.map(points => {
      const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(p[0]*scale,p[1]*scale,p[2]*scale)))
      return { curve, tube: new THREE.TubeGeometry(curve, 64, radius*0.008, 5, false) }
    })
  }, [radius])
  useFrame(({clock})=>{
    const t=clock.elapsedTime
    pulses.current.forEach((mesh,i)=>{
      if(!mesh)return
      const route=routes[i%routes.length].curve
      const u=reduced?0.5:(t*0.075+i*0.29)%1
      mesh.position.copy(route.getPointAt(u))
      mesh.scale.setScalar(reduced?0.8:0.7+0.3*Math.sin(t*2+i))
    })
  })
  return <group>
    {routes.map((r,i)=><mesh key={i} geometry={r.tube}><meshStandardMaterial color={i===1?'#c9a56d':'#6bb9b0'} emissive={i===1?'#72502b':'#1b5e58'} emissiveIntensity={0.55} roughness={0.48} metalness={0.36} transparent opacity={0.7}/></mesh>)}
    {routes.map((r,i)=><mesh key={'pulse'+i} ref={el=>{pulses.current[i]=el}} position={r.curve.getPointAt(0)}>
      <sphereGeometry args={[radius*0.035,16,12]}/>
      <meshStandardMaterial color="#f0d4a0" emissive="#c58a48" emissiveIntensity={0.8} metalness={0.45} roughness={0.25}/>
    </mesh>)}
    {[[-0.82,0.28,0.42],[0.72,0.18,0.58],[-0.72,-0.18,0.62],[0.76,-0.08,0.58],[0.78,0.12,0.56]].map((p,i)=><mesh key={'node'+i} position={new THREE.Vector3(p[0]*radius*1.55,p[1]*radius*1.55,p[2]*radius*1.55)}>
      <sphereGeometry args={[radius*0.045,18,14]}/>
      <meshStandardMaterial color={i===0?'#d7b17a':'#7dc8bd'} emissive="#2a766b" emissiveIntensity={0.45} roughness={0.3} metalness={0.5}/>
    </mesh>)}
  </group>
}

/// <reference types="vite/client" />
import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'

// Optional, isolated visual experiment. Missing or invalid assets never block the universe.
export default function SpaceMan({ reduced }: { reduced: boolean }) {
  const [model, setModel] = useState<THREE.Object3D | null>(null)
  const anchor = useRef<THREE.Group>(null)
  useEffect(() => {
    let cancelled = false
    const controller = new AbortController()
    fetch(`${import.meta.env.BASE_URL}space_man.glb`, { signal: controller.signal })
      .then(r => { if (!r.ok) throw new Error('Model unavailable'); return r.arrayBuffer() })
      .then(buf => {
        if (cancelled || buf.byteLength < 12 || new DataView(buf).getUint32(0, true) !== 0x46546c67) return
        return new GLTFLoader().parseAsync(buf, `${import.meta.env.BASE_URL}`).then(gltf => {
          if (!cancelled) setModel(gltf.scene)
        })
      }).catch(() => { /* optional model; leave the universe usable */ })
    return () => { cancelled = true; controller.abort() }
  }, [])
  const normalized = useMemo(() => {
    if (!model) return null
    const bounds = new THREE.Box3().setFromObject(model)
    const size = bounds.getSize(new THREE.Vector3())
    const center = bounds.getCenter(new THREE.Vector3())
    const scale = 1 / Math.max(size.x, size.y, size.z, 0.001)
    return { scale, offset: center.multiplyScalar(-scale) }
  }, [model])
  useFrame(({ camera, clock, size }) => {
    if (!anchor.current || !(camera instanceof THREE.PerspectiveCamera)) return
    const t = reduced ? 0 : clock.elapsedTime
    const distance = 2
    const halfH = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * distance
    const halfW = halfH * camera.aspect
    const height = Math.min(halfH * 0.46, halfW * 0.42)
    const p = new THREE.Vector3(halfW * 0.72, -halfH * 0.52 + Math.sin(t * 1.3) * halfH * 0.025, -distance)
    anchor.current.position.copy(p.applyQuaternion(camera.quaternion).add(camera.position))
    anchor.current.quaternion.copy(camera.quaternion)
    anchor.current.scale.setScalar(height)
    anchor.current.visible = size.width >= 320
  })
  if (!model || !normalized) return null
  return <group ref={anchor}>
    <group rotation={[0, -0.18, reduced ? 0 : -0.04]}>
      <group position={normalized.offset} scale={normalized.scale}><primitive object={model} /></group>
    </group>
  </group>
}

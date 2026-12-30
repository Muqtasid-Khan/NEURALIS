import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

/**
 * DactyloVox — gesture-to-speech signal field.
 *
 * Three floating hands are drawn the way a real hand-tracking model sees them: 21 MediaPipe
 * landmarks joined by bones (a luminous skeleton, not a cartoon silhouette). A speech waveform
 * circles the world, acoustic wavefronts leave a voice emitter, signal arcs with travelling
 * pulses connect recognition nodes, and a dotted telemetry track replaces any solid orbit ring.
 * All geometry is created once; frames only update transforms and instance matrices.
 */

const CYAN = '#55d9ef'
const INDIGO = '#9c8cff'
const CORAL = '#ffb49c'
const ICE = '#e8fbff'

/** MediaPipe-style 21 hand landmarks in hand space (x right, y up; wrist at the origin). */
const LANDMARKS: [number, number][] = [
  [0, 0],                                                      // 0 wrist
  [-0.26, 0.1], [-0.46, 0.3], [-0.56, 0.48], [-0.62, 0.66],   // 1–4 thumb: CMC, MCP, IP, TIP
  [-0.16, 0.52], [-0.2, 0.82], [-0.22, 1.0], [-0.23, 1.15],   // 5–8 index
  [0.0, 0.56], [0.0, 0.9], [0.0, 1.1], [0.0, 1.27],           // 9–12 middle
  [0.15, 0.52], [0.19, 0.84], [0.21, 1.02], [0.22, 1.17],     // 13–16 ring
  [0.28, 0.44], [0.35, 0.68], [0.4, 0.84], [0.42, 0.97],      // 17–20 pinky
]
// Palm arch plus finger chains: the wrist connects only to the index and pinky knuckles, the
// thumb base closes the palm, and the four fingers hang from their own knuckles (a hand, not a fan).
const BONES: [number, number][] = [
  [0, 1], [1, 2], [2, 3], [3, 4], [1, 5],
  [0, 5], [5, 6], [6, 7], [7, 8],
  [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16],
  [13, 17], [17, 18], [18, 19], [19, 20],
  [0, 17],
]
const TIPS = [4, 8, 12, 16, 20]

let sprite: THREE.Texture | null = null
function dotSprite(): THREE.Texture {
  if (sprite) return sprite
  const c = document.createElement('canvas')
  c.width = c.height = 64
  const g = c.getContext('2d')
  if (g) {
    const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32)
    grad.addColorStop(0, 'rgba(255,255,255,1)')
    grad.addColorStop(0.35, 'rgba(255,255,255,0.95)')
    grad.addColorStop(0.75, 'rgba(255,255,255,0.35)')
    grad.addColorStop(1, 'rgba(255,255,255,0)')
    g.fillStyle = grad
    g.fillRect(0, 0, 64, 64)
  }
  sprite = new THREE.CanvasTexture(c)
  return sprite
}

const handBones = () => {
  const pos = new Float32Array(BONES.length * 6)
  BONES.forEach(([a, b], i) => {
    const A = LANDMARKS[a], B = LANDMARKS[b]
    pos.set([A[0], A[1], 0, B[0], B[1], 0], i * 6)
  })
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  return g
}
const handPoints = (indices: number[]) => {
  const pos = new Float32Array(indices.length * 3)
  indices.forEach((idx, i) => { const p = LANDMARKS[idx]; pos.set([p[0], p[1], 0], i * 3) })
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  return g
}

// Wrist positions in unit space (fingers extend upward ~0.9 units), chosen so every hand stays
// inside the hero frame: one at upper left, one lower right, one behind the upper limb.
const HAND_POS: [number, number, number][] = [[-1.48, 0.3, 0.55], [1.3, -0.98, 0.6], [-0.5, 0.52, -0.95]]
const NODE_POS: [number, number, number][] = [[-0.48, 0.34, 0.82], [0.76, 0.22, 0.48], [-0.35, -0.54, 0.72], [0.12, 0.78, -0.58]]
const BARS = 40
const WAVE_COLORS = [CYAN, CYAN, INDIGO, CYAN, CORAL, CYAN, INDIGO, CYAN]

export default function DactyloVoxOrbit({ radius, reduced }: { radius: number; reduced: boolean }) {
  const root = useRef<THREE.Group>(null)
  const waveRef = useRef<THREE.InstancedMesh>(null)
  const nodeRefs = useRef<(THREE.Mesh | null)[]>([])
  const handRefs = useRef<(THREE.Group | null)[]>([])
  const pulseRefs = useRef<(THREE.Mesh | null)[]>([])
  const voiceRefs = useRef<(THREE.Mesh | null)[]>([])

  const geo = useMemo(() => {
    const bones = handBones()
    const joints = handPoints(Array.from({ length: 21 }, (_, i) => i))
    const tips = handPoints(TIPS)
    return { bones, joints, tips }
  }, [])

  const arcs = useMemo(() => {
    const pairs = [
      [[-0.48, 0.34, 0.82], [0.18, 0.72, 0.58], [0.76, 0.22, 0.48]],
      [[0.76, 0.22, 0.48], [0.44, -0.38, 0.82], [-0.35, -0.54, 0.72]],
      [[-0.35, -0.54, 0.72], [-0.78, -0.12, 0.48], [-0.48, 0.34, 0.82]],
    ]
    return pairs.map(points => {
      const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p).normalize().multiplyScalar(radius * 1.035)))
      return { geometry: new THREE.TubeGeometry(curve, 48, radius * 0.0046, 5, false), curve }
    })
  }, [radius])

  // Dotted telemetry track: small points along an inclined ellipse, deliberately not a solid ring.
  const ticks = useMemo(() => {
    const pos = new Float32Array(44 * 3)
    for (let i = 0; i < 44; i++) {
      const a = (i / 44) * Math.PI * 2
      const x = Math.cos(a) * radius * 1.5, y = Math.sin(a) * radius * 0.34, z = Math.sin(a) * radius * 1.08
      const c = Math.cos(0.42), s = Math.sin(0.42)
      pos.set([x, y * c - z * s, y * s + z * c], i * 3)
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    return g
  }, [radius])

  useEffect(() => {
    const mesh = waveRef.current
    if (!mesh) return
    const col = new THREE.Color()
    for (let i = 0; i < BARS; i++) {
      col.set(WAVE_COLORS[i % WAVE_COLORS.length])
      mesh.setColorAt(i, col)
    }
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
  }, [])

  useEffect(() => () => { geo.bones.dispose(); geo.joints.dispose(); geo.tips.dispose(); ticks.dispose(); arcs.forEach(a => a.geometry.dispose()) }, [geo, ticks, arcs])

  const dummy = useMemo(() => new THREE.Object3D(), [])

  useFrame(({ clock }, dt) => {
    const t = reduced ? 0 : clock.elapsedTime
    if (root.current && !reduced) root.current.rotation.y += dt * 0.035

    // Speech waveform: each bar breathes with a multi-frequency envelope like an audio signal.
    const mesh = waveRef.current
    if (mesh) {
      for (let i = 0; i < BARS; i++) {
        const a = -0.95 + (1.9 * i) / (BARS - 1)
        const pulse = reduced ? 0.45 : 0.5 + 0.5 * Math.sin(t * 2.4 - i * 0.58)
        const env = 0.35 + 0.65 * Math.abs(Math.sin(i * 0.37 + 0.4))
        dummy.position.set(Math.sin(a) * radius * 1.42, -radius * 0.74 + radius * 0.05 * Math.cos(a * 2), Math.cos(a) * radius * 1.42)
        dummy.rotation.set(0, a, 0)
        dummy.scale.set(1, 0.3 + pulse * env * 1.9, 1)
        dummy.updateMatrix()
        mesh.setMatrixAt(i, dummy.matrix)
      }
      mesh.instanceMatrix.needsUpdate = true
    }

    nodeRefs.current.forEach((node, i) => {
      if (!node) return
      node.scale.setScalar(reduced ? 0.8 : 0.62 + 0.38 * Math.sin(t * 1.3 + i * 1.7))
    })

    // Hand skeletons drift weightlessly and turn slowly as if tracked in space.
    handRefs.current.forEach((hand, i) => {
      if (!hand) return
      const base = hand.userData.baseY as number
      hand.position.y = base + Math.sin(t * 0.55 + i * 2.1) * radius * 0.035
      hand.rotation.z = Math.sin(t * 0.35 + i) * 0.055
      hand.rotation.y = (hand.userData.baseRotY as number) + Math.sin(t * 0.28 + i * 1.3) * 0.16
    })

    // Acoustic wavefronts expand and fade from the voice emitter.
    voiceRefs.current.forEach((ring, i) => {
      if (!ring) return
      const mat = ring.material as THREE.MeshBasicMaterial
      const k = reduced ? 0.35 + i * 0.3 : (t * 0.42 + i / 3) % 1
      const s = radius * (0.18 + k * 0.95)
      ring.scale.setScalar(s)
      mat.opacity = reduced ? 0.3 - i * 0.07 : (1 - k) * 0.62
    })

    // Pulses travel the signal arcs between recognition nodes.
    arcs.forEach(({ curve }, i) => {
      const pulse = pulseRefs.current[i]
      if (!pulse) return
      const k = reduced ? 0.35 + i * 0.2 : (((t * 0.16 + i * 0.33) % 1) + 1) % 1
      curve.getPointAt(k, pulse.position)
    })
  })

  return (
    <group ref={root}>
      {/* dotted telemetry track */}
      <points geometry={ticks} frustumCulled={false}>
        <pointsMaterial size={radius * 0.05} map={dotSprite()} color={INDIGO} transparent opacity={0.5} depthWrite={false} sizeAttenuation blending={THREE.AdditiveBlending} />
      </points>

      {/* signal arcs + travelling pulses */}
      {arcs.map(({ geometry }, i) => (
        <mesh key={i} geometry={geometry}>
          <meshBasicMaterial color={i === 1 ? INDIGO : CYAN} transparent opacity={0.5} depthWrite={false} blending={THREE.AdditiveBlending} />
        </mesh>
      ))}
      {NODE_POS.map((p, i) => (
        <mesh key={i} ref={el => { nodeRefs.current[i] = el }} position={new THREE.Vector3(...p).normalize().multiplyScalar(radius * 1.045)}>
          <sphereGeometry args={[radius * 0.026, 12, 10]} />
          <meshBasicMaterial color="#72e5f5" transparent opacity={0.92} depthWrite={false} blending={THREE.AdditiveBlending} />
        </mesh>
      ))}

      {/* voice emitter: acoustic wavefronts leaving the speech node */}
      {[0, 1, 2].map(i => (
        <mesh key={'v' + i} ref={el => { voiceRefs.current[i] = el }} position={[radius * 0.62, -radius * 0.52, radius * 0.66]} rotation={[0.35, -0.85, -Math.PI * 0.375]}>
          <torusGeometry args={[1, 0.011, 6, 40, Math.PI * 0.75]} />
          <meshBasicMaterial color={i === 1 ? INDIGO : CYAN} transparent opacity={0.34} depthWrite={false} blending={THREE.AdditiveBlending} />
        </mesh>
      ))}

      {/* three tracked hand skeletons: 21 landmarks and bones each */}
      {HAND_POS.map((p, i) => {
        const pos: [number, number, number] = [p[0] * radius, p[1] * radius, p[2] * radius]
        const rotY = [0.34, -0.32, 0.08][i]
        const tiltZ = [0.16, -0.2, -0.05][i]
        const tint = i === 1 ? CORAL : CYAN
        return (
          <group key={'h' + i} ref={el => { handRefs.current[i] = el }} position={pos} rotation={[0.05 * (i - 1), rotY, tiltZ]} userData={{ baseY: pos[1], baseRotY: rotY }}>
            <group scale={radius * 0.72}>
              <lineSegments geometry={geo.bones} frustumCulled={false}>
                <lineBasicMaterial color={tint} transparent opacity={0.86} depthWrite={false} blending={THREE.AdditiveBlending} />
              </lineSegments>
              <points geometry={geo.joints} frustumCulled={false}>
                <pointsMaterial size={0.095} map={dotSprite()} color={tint} transparent opacity={0.95} depthWrite={false} sizeAttenuation blending={THREE.AdditiveBlending} />
              </points>
              <points geometry={geo.tips} frustumCulled={false}>
                <pointsMaterial size={0.17} map={dotSprite()} color={ICE} transparent opacity={0.95} depthWrite={false} sizeAttenuation blending={THREE.AdditiveBlending} />
              </points>
            </group>
          </group>
        )
      })}

      {/* pulses travelling along the signal arcs */}
      {arcs.map((_, i) => (
        <mesh key={'ap' + i} ref={el => { pulseRefs.current[i] = el }}>
          <sphereGeometry args={[radius * 0.028, 12, 10]} />
          <meshBasicMaterial color={i === 1 ? CORAL : ICE} transparent opacity={0.95} depthWrite={false} blending={THREE.AdditiveBlending} />
        </mesh>
      ))}

      {/* speech waveform ring */}
      <instancedMesh ref={waveRef} args={[undefined, undefined, BARS]} frustumCulled={false}>
        <boxGeometry args={[radius * 0.026, radius * 0.14, radius * 0.018]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={0.78} depthWrite={false} blending={THREE.AdditiveBlending} />
      </instancedMesh>
    </group>
  )
}

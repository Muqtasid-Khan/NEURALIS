import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, MutableRefObject } from 'react'
import { useDisposable } from './dispose'
import { Canvas, useFrame } from '@react-three/fiber'
import { OrbitControls, Html } from '@react-three/drei'
import * as THREE from 'three'
import { GALAXIES, Galaxy } from '../data/universe'
import { audio } from '../audio'
import { CameraRig, DebugProbe, KeyboardFlight, announce, usePulse } from './shared'
import { Stability } from './stability'
import { FrameMonitor } from './FrameMonitor'
import { Prewarm } from './Prewarm'
import { useGovernedDpr } from '../state/governor'
import { dprRange, readDisplay } from '../state/resolution'
import { diagEnabled } from '../state/diagnostics'
import { prebakeNebula } from './nebula'
import { galaxySky, skyWidth } from './sky'
import { TIERS, Tier } from '../state/quality'
import { CosmicDust, DeepField, GalaxyHalo, Nebula, Reticle, Starfield, coreFor, dof, galaxyGeometry, spriteCap, spriteNear, useSpriteMaterial } from './cosmos'
import { GALAXY_POINTS, galaxyKind, galaxyPlacement } from './layout'

interface PortalProps { galaxy: Galaxy; index: number; selected: boolean; reduced: boolean; pts: number; onSelect: (id: string) => void; onEnter: (id: string) => void; onHover: (id: string | null) => void; targets: MutableRefObject<Map<string, THREE.Object3D>> }
const Portal = memo(function Portal({ galaxy, index, selected, reduced, pts, onSelect, onEnter, onHover, targets }: PortalProps) {
  const [hovered, setHovered] = useState(false), body = useRef<THREE.Group>(null)
  const pulse = usePulse(hovered, reduced), pl = galaxyPlacement(index), kind = galaxyKind(index)
  const geo = useDisposable(() => galaxyGeometry(kind, galaxy.color, index, Math.round(GALAXY_POINTS.full * pts)), [kind, galaxy.color, index, pts])
  const core = useDisposable(() => coreFor(kind, galaxy.color), [kind, galaxy.color]), mat = useSpriteMaterial(0.85, reduced), coreMat = useSpriteMaterial(0.7, reduced)
  useFrame((_, dt) => {
    const o = pulse(Math.min(dt, 0.05), selected ? 1.08 : 1); body.current?.scale.setScalar(o.s)
    mat.uniforms.uOpacity.value = Math.min(1, 0.8 + (o.glow - 0.16) * 0.5); coreMat.uniforms.uOpacity.value = 0.55 + (o.glow - 0.16) * 0.9
  })
  const over = (e: { stopPropagation: () => void }) => { e.stopPropagation(); setHovered(true); audio.hoverGalaxy(galaxy.id); onHover(galaxy.id); announce('planet') }
  const out = () => { setHovered(false); audio.hoverGalaxy(null); onHover(null); announce('none') }
  const active = hovered || selected
  const register = useCallback((g: THREE.Group | null) => { if (g) targets.current.set(galaxy.id, g); else targets.current.delete(galaxy.id) }, [galaxy.id, targets])
  return (
    <group position={pl.pos} scale={pl.scale} ref={register}>
      <GalaxyHalo color={galaxy.color} size={7.8} opacity={selected ? 0.62 : hovered ? 0.52 : 0.4} />
      <group ref={body} onPointerOver={over} onPointerOut={out} onClick={e => { e.stopPropagation(); onSelect(galaxy.id) }} onDoubleClick={e => { e.stopPropagation(); onEnter(galaxy.id) }}>
        <group rotation={[pl.tilt, 0, pl.roll]}>
          <points geometry={geo} material={mat} frustumCulled={false} />
          <points geometry={core} material={coreMat} frustumCulled={false} />
        </group>
        <mesh><sphereGeometry args={[2.3, 12, 8]} /><meshBasicMaterial transparent opacity={0} depthWrite={false} /></mesh>
        <Reticle radius={2.3} opacity={selected ? 0.9 : hovered ? 0.55 : 0} />
        <Html center position={[0, 2.95, 0]} zIndexRange={[10, 0]} style={{ pointerEvents: 'none' }}>
          <span className="scene-label" data-active={active}>{galaxy.short}</span>
        </Html>
      </group>
    </group>
  )
})

/** Canvas props are module constants: R3F re-configures the renderer on every re-render, so anything that changes identity (or value) per render is applied again. */
const CANVAS = { camera: { position: [0, 12, 43] as [number, number, number], fov: 50, near: 0.05, far: 900 }, gl: { antialias: false, alpha: false, powerPreference: 'high-performance' as const }, style: { background: '#02060d' }, onCreated: ({ gl }: { gl: THREE.WebGLRenderer }) => { gl.debug.checkShaderErrors = diagEnabled(); gl.setClearColor('#02060d', 1) } }

export interface UniverseSceneProps { selected: string | null; onSelect: (id: string | null) => void; onHover: (id: string | null) => void; onEnter: (id: string) => void; reduced: boolean; entering: boolean; tier: Tier }
export default function UniverseScene({ selected, onSelect, onHover, onEnter, reduced, entering, tier }: UniverseSceneProps) {
  const T = TIERS[tier], lowPower = tier !== 'high', dpr = useGovernedDpr(dprRange(tier, T.dpr, readDisplay()))
  useEffect(() => { if (entering && !reduced) audio.startTransition('galaxy'); else audio.stopTransition(); return () => audio.stopTransition() }, [entering, reduced])
  useLayoutEffect(() => { spriteCap.value = T.sprite * Math.max(1, dpr / T.dpr); spriteNear.value = T.near; dof.max.value = T.dof }, [T, dpr])      // tier-wide render budget (shared uniforms)
  // Bake the destination galaxy's sky during the dive, so it is ready when that scene mounts.
  useEffect(() => { const i = GALAXIES.findIndex(g => g.id === selected); if (!entering || i < 0) return; const s = galaxySky(GALAXIES[i].color, i); prebakeNebula(s.a, s.b, s.seed, s.amount, skyWidth(tier)) }, [entering, selected, tier])
  const targets = useRef(new Map<string, THREE.Object3D>()), colors = useMemo(() => GALAXIES.map(g => g.color), [])
  const density = tier === 'high' ? 1 : tier === 'balanced' ? 0.62 : 0.34
  // Preserve the full cinematic field on desktop; cap background particle work on phones.
  const starCount = tier === 'light' ? 3600 : 7200
  return (
    <Canvas dpr={dpr} onCreated={CANVAS.onCreated} style={CANVAS.style} camera={CANVAS.camera} onPointerMissed={() => onSelect(null)}
      gl={CANVAS.gl} aria-label="Interactive 3D universe of ten galaxies. A list of galaxies is available in the index.">
      <Nebula a="#1e3f7d" b="#6a327c" seed={3.7} amount={0.24} reduced={reduced} tier={tier} />
      <Starfield count={starCount} density={density} reduced={reduced} seed={17} />
      <DeepField colors={colors} density={density} reduced={reduced} />
      <CosmicDust count={Math.round(170 * density)} color="#a9c6ff" reduced={reduced} spread={26} seed={31} />
      {GALAXIES.map((g, i) => <Portal key={g.id} galaxy={g} index={i} selected={selected === g.id} reduced={reduced} pts={T.points} onSelect={onSelect} onEnter={onEnter} onHover={onHover} targets={targets} />)}
      <OrbitControls makeDefault enablePan={false} minDistance={entering ? 0.4 : 5} maxDistance={76} enableDamping dampingFactor={0.055} rotateSpeed={0.5} zoomSpeed={0.65} autoRotate={!reduced && !selected && !entering} autoRotateSpeed={0.22} />
      <CameraRig targets={targets} selected={selected} focus={entering ? 1.1 : 6} home={24} intro={!reduced} speed={entering ? 4.2 : 3} warp={entering} onTransitionComplete={() => audio.stopTransition()} />
      <KeyboardFlight minDistance={5} maxDistance={76} />
      <Stability /><FrameMonitor scene="universe" /><DebugProbe targets={targets} />
      <Prewarm tier={tier} />
    </Canvas>
  )
}

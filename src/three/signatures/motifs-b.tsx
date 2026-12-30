import { useCallback, useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { useDisposable } from '../dispose'
import { Field, Frame, Ring, Spinner, arc, cyl, hashString, pushColor, pushLine, rng, shellPoint, type FieldSpec, type MotifProps, type V3 } from './kit'

/* ------------------------------------------------------------------ small shared helpers */

/** Wireframe edges of a polyhedron (icosahedron, octahedron, box, …). */
function Wire({ geometry, color, opacity = 0.6 }: { geometry: THREE.BufferGeometry; color: string; opacity?: number }) {
  const edges = useDisposable(() => new THREE.EdgesGeometry(geometry), [geometry])
  useDisposable(() => geometry, [geometry])
  return (
    <lineSegments geometry={edges} frustumCulled={false}>
      <lineBasicMaterial color={color} transparent opacity={opacity} depthWrite={false} blending={THREE.AdditiveBlending} />
    </lineSegments>
  )
}

const box = (a: number, r: number, y: number): V3 => cyl(a, r, y)

/* ------------------------------------------------------------------ grids, tables and pixels */

/** Representation, NumPy, missing values, one-hot encoding, evaluation checklists and tables. */
export function Grid({ c, count, speed, tilt, variant, reduced }: MotifProps) {
  const rand = useMemo(() => rng(hashString('grid' + variant + count)), [variant, count])
  const spec = useMemo<FieldSpec>(() => {
    const s: FieldSpec = { pts: [], pcols: [], lines: [], lcols: [], tubes: [], dots: [], markers: [] }
    if (variant === 0 || variant === 1) {
      // A lattice of data cells on the surface of a cube enclosing the planet.
      const N = variant === 0 ? 5 : 4, half = variant === 0 ? 1.52 : 1.46, step = (2 * half) / (N - 1)
      for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) for (let k = 0; k < N; k++) {
        if (Math.max(i, j, k) !== N - 1 && Math.min(i, j, k) !== 0) continue
        const x = -half + i * step, y = -half + j * step, z = -half + k * step
        s.pts!.push(x, y, z); pushColor(s.pcols!, (i + j + k) % 3 === 0 ? c[2] : (i + j) % 2 ? c[0] : c[1])
      }
      // Cube frame so the lattice reads as a bounding data cube around the world.
      const corners: V3[] = [[-half, -half, -half], [half, -half, -half], [half, -half, half], [-half, -half, half], [-half, half, -half], [half, half, -half], [half, half, half], [-half, half, half]]
      const edges: [number, number][] = [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]]
      for (const [a, b] of edges) { pushLine(s.lines!, corners[a], corners[b]); pushColor(s.lcols!, c[1]); pushColor(s.lcols!, c[1]) }
      if (variant === 1) { for (let i = 0; i < N; i++) for (let k = 0; k < N; k++) { const x = -half + i * step, z = -half + k * step; s.dots!.push({ p: [x, half + 0.01, z], c: c[2], r: 0.035 }) } }
      s.markers!.push({ c: c[2], r: 0.05, path: [[-half, half, -half], [half, half, -half], [half, half, half], [-half, half, half]], speed: 0.12, closed: true })
      return s
    }
    if (variant === 2) {
      // Missing values: a regular grid with holes; bright markers arrive to fill them.
      const cols = 11, rows = 3
      for (let r = 0; r < rows; r++) for (let i = 0; i < cols; i++) {
        const a = -1.75 + (3.5 * i) / (cols - 1), y = -0.32 + r * 0.32, missing = rand() < 0.24
        if (!missing) { s.pts!.push(...box(a, 1.62, y)); pushColor(s.pcols!, c[0]) }
        else {
          const gap = box(a, 1.62, y)
          s.dots!.push({ p: gap, c: c[1], r: 0.022 })
          s.markers!.push({ c: c[2], r: 0.045, path: [[Math.cos(a) * 1.95, y + 0.25, Math.sin(a) * 1.95], gap], speed: 0.14 + rand() * 0.08, phase: rand(), closed: false })
        }
      }
      return s
    }
    if (variant === 3) {
      // One-hot encoding: two rings of slots, one active in each.
      for (const [ri, r] of [[1, 1.56], [2, 1.78]] as const) {
        const n = ri ? 12 : 10
        for (let i = 0; i < n; i++) {
          const a = (i / n) * Math.PI * 2
          if (i === (ri === 1 ? 2 : 7)) { s.dots!.push({ p: box(a, r, 0), c: c[2], r: 0.075 }) } else { s.pts!.push(...box(a, r, 0)); pushColor(s.pcols!, ri === 1 ? c[1] : c[0]) }
        }
        s.tubes!.push({ pts: arc(r, 0, Math.PI * 2, 0, 40), c: c[1], r: 0.005, closed: true })
      }
      s.markers!.push({ c: c[2], r: 0.04, path: arc(1.67, 0, Math.PI * 2, 0.12, 30), speed: 0.15, closed: true })
      return s
    }
    if (variant === 4) {
      // Evaluation workbench: a grid of check tiles with a scanning highlight.
      for (let r = 0; r < 3; r++) for (let i = 0; i < 5; i++) {
        const a = -1.2 + (2.4 * i) / 4, y = -0.3 + r * 0.3, pass = (i + r) % 4 !== 3
        s.pts!.push(...box(a, 1.62, y)); pushColor(s.pcols!, pass ? c[0] : c[1])
        if (pass) s.dots!.push({ p: box(a + 0.07, 1.66, y), c: c[2], r: 0.025 })
      }
      s.markers!.push({ c: c[2], r: 0.055, path: arc(1.66, -1.35, 1.35, 0.3, 20), speed: 0.16, closed: true })
      return s
    }
    // Pandas-style table: a curved sheet of rows and columns, one column highlighted.
    for (let r = 0; r < 5; r++) for (let k = 0; k < 5; k++) {
      const a = -1.15 + (2.3 * k) / 4, y = -0.42 + r * 0.21
      s.pts!.push(...box(a, 1.62, y)); pushColor(s.pcols!, k === 2 ? c[2] : r === 0 ? c[1] : c[0])
    }
    s.tubes!.push({ pts: arc(1.66, -1.3, 1.3, 0.5, 20), c: c[1], r: 0.006 })
    s.tubes!.push({ pts: arc(1.66, -1.3, 1.3, -0.52, 20), c: c[1], r: 0.006 })
    s.markers!.push({ c: c[2], r: 0.045, path: Array.from({ length: 5 }, (_, r) => box(-1.15 + (2.3 * 2) / 4, 1.68, -0.42 + r * 0.21)), speed: 0.2, closed: true })
    return s
  }, [c, variant, rand])
  return <Spinner spin={speed} reduced={reduced} rotation={[tilt, 0, 0]}><Field spec={spec} reduced={reduced} /></Spinner>
}

/** Image recognition and web scraping: pixel fields under a detector, and pages feeding a collector. */
export function Pixels({ c, speed, tilt, variant, reduced }: MotifProps) {
  if (variant === 1) {
    return <ScrapeBeams c={c} speed={speed} tilt={tilt} reduced={reduced} />
  }
  return <PixelField c={c} speed={speed} tilt={tilt} reduced={reduced} />
}

function PixelField({ c, speed, tilt, reduced }: { c: [string, string, string]; speed: number; tilt: number; reduced: boolean }) {
  const spec = useMemo<FieldSpec>(() => {
    const s: FieldSpec = { pts: [], pcols: [], tubes: [], markers: [], dots: [] }
    const N = 5, Y = 1.4, half = 1.05, step = (2 * half) / (N - 1)
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
      const x = -half + i * step, z = -half + j * step, on = (i + j) % 2 === 0
      s.pts!.push(x, Y, z); pushColor(s.pcols!, on ? c[0] : c[1])
    }
    // Detector box around a 2×2 patch, pulsing with a travelling marker.
    const x0 = -half + step * 1 - step * 0.45, x1 = x0 + step * 1.9, z0 = -half + step * 2 - step * 0.45, z1 = z0 + step * 1.9
    s.tubes!.push({ pts: [[x0, Y + 0.03, z0], [x1, Y + 0.03, z0], [x1, Y + 0.03, z1], [x0, Y + 0.03, z1]], c: c[2], r: 0.012, closed: true })
    s.markers!.push({ c: c[2], r: 0.055, path: [[x0, Y + 0.06, z0], [x1, Y + 0.06, z0], [x1, Y + 0.06, z1], [x0, Y + 0.06, z1]], speed: 0.22, closed: true })
    s.tubes!.push({ pts: [[-half - 0.12, Y + 0.02, -half - 0.12], [half + 0.12, Y + 0.02, -half - 0.12], [half + 0.12, Y + 0.02, half + 0.12], [-half - 0.12, Y + 0.02, half + 0.12]], c: c[1], r: 0.005, closed: true })
    return s
  }, [c])
  return <Frame spin={speed} reduced={reduced} rotation={[tilt, 0, 0]}><Field spec={spec} reduced={reduced} /></Frame>
}

function ScrapeBeams({ c, speed, tilt, reduced }: { c: [string, string, string]; speed: number; tilt: number; reduced: boolean }) {
  const spec = useMemo<FieldSpec>(() => {
    const s: FieldSpec = { tubes: [], dots: [], markers: [], pts: [], pcols: [] }
    const collector = box(0, 1.38, 0.45)
    s.dots!.push({ p: collector, c: c[2], r: 0.075 })
    s.tubes!.push({ pts: arc(1.38, 0, Math.PI * 2, 0.45, 28), c: c[2], r: 0.007, closed: true })
    for (const a of [-1.0, 0, 1.0]) {
      const page = box(a, 1.78, 0.1)
      s.tubes!.push({ pts: arc(1.78, a - 0.16, a + 0.16, 0.1, 8), c: c[0], r: 0.012 })
      for (let i = 0; i < 3; i++) { s.pts!.push(...box(a - 0.06 + i * 0.06, 1.76, -0.2 + i * 0.12)); pushColor(s.pcols!, c[1]) }
      const beam: V3[] = [page, box(a * 0.6, 1.55, 0.3), collector]
      s.tubes!.push({ pts: beam, c: c[1], r: 0.005 })
      s.markers!.push({ c: c[2], r: 0.045, path: beam, speed: 0.2 + Math.abs(a) * 0.05, phase: a * 0.1, closed: false })
    }
    return s
  }, [c])
  return <Spinner spin={speed} reduced={reduced} rotation={[tilt, 0, 0]}><Field spec={spec} reduced={reduced} /></Spinner>
}

/* ------------------------------------------------------------------ charts */

/** Bars, circular bars, line charts, ROC, staircases, abacus, progress arcs, candlesticks and races. */
export function Chart({ c, count, speed, tilt, variant, reduced }: MotifProps) {
  const barsRef = useRef<(THREE.Mesh | null)[]>([])
  const spec = useMemo<FieldSpec>(() => {
    const s: FieldSpec = { pts: [], pcols: [], lines: [], lcols: [], tubes: [], dots: [], markers: [] }
    const rand = rng(hashString('chart' + variant + count))
    if (variant === 0) {
      // Forecast: rising bars and a trend line.
      const n = Math.max(5, Math.min(8, count))
      for (let i = 0; i < n; i++) {
        const a = -1.25 + (2.5 * i) / (n - 1), h = 0.16 + 0.11 * i + (rand() - 0.5) * 0.05
        s.tubes!.push({ pts: [box(a, 1.64, 0), box(a, 1.64, -0.55 + h)], c: i === n - 1 ? c[0] : c[1], r: 0.016 })
        s.dots!.push({ p: box(a, 1.66, -0.55 + h), c: i === n - 1 ? c[2] : c[0], r: 0.06 })
      }
      const trend = Array.from({ length: 20 }, (_, i) => { const a = -1.25 + (2.5 * i) / 19; return box(a, 1.72, -0.5 + 0.125 * i) })
      s.tubes!.push({ pts: trend, c: c[0], r: 0.009 })
      s.markers!.push({ c: c[2], r: 0.045, path: trend, speed: 0.16, closed: false })
      return s
    }
    if (variant === 1) {
      // Business dashboard: a circular bar chart with a donut gauge.
      const n = Math.max(10, count)
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2, h = 0.14 + 0.3 * Math.abs(Math.sin(i * 1.7 + 0.4))
        s.tubes!.push({ pts: [box(a, 1.68, 0), box(a, 1.68, -0.35 + h)], c: i % 3 === 0 ? c[0] : i % 3 === 1 ? c[1] : c[2], r: 0.013 })
      }
      s.tubes!.push({ pts: arc(1.4, 0, Math.PI * 2, 0.42, 40), c: c[2], r: 0.012, closed: true })
      s.markers!.push({ c: c[2], r: 0.05, path: arc(1.4, 0, Math.PI * 2, 0.42, 30), speed: 0.1, closed: true })
      return s
    }
    if (variant === 2) {
      // Line chart with axes above the pole.
      const Y = 1.32, W = 1.2, D = 0.95
      s.tubes!.push({ pts: [[-W, Y, D], [-W, Y, -D], [W, Y, -D]], c: c[1], r: 0.008 })
      const line: V3[] = []
      for (let i = 0; i < 14; i++) { const x = -W + (2 * W * i) / 13, z = (rand() - 0.5) * 1.2 * (D / W) * 0.8; line.push([x, Y + 0.04, Math.max(-D + 0.08, Math.min(D - 0.08, z))]) }
      s.tubes!.push({ pts: line, c: c[0], r: 0.011 })
      for (const p of line) s.dots!.push({ p, c: c[2], r: 0.03 })
      s.markers!.push({ c: c[2], r: 0.05, path: line, speed: 0.16, closed: false })
      return s
    }
    if (variant === 3) {
      // ROC curve: a rising arc above the pole and the diagonal chance line.
      const curve: V3[] = Array.from({ length: 30 }, (_, i) => { const t = i / 29; return [-1.15 + 2.3 * t, 1.18 + 0.78 * (1 - Math.pow(1 - t, 2.4)), 0.2] })
      s.tubes!.push({ pts: curve, c: c[0], r: 0.012 })
      s.tubes!.push({ pts: [[-1.15, 1.18, -0.1], [1.15, 1.96, -0.1]], c: c[1], r: 0.005 })
      s.markers!.push({ c: c[2], r: 0.055, path: curve, speed: 0.14, closed: false })
      s.dots!.push({ p: curve[20], c: c[2], r: 0.05 })
      return s
    }
    if (variant === 4 || variant === 5) {
      // Staircase: learning-rate descent (4) or a learning pathway rising (5).
      const steps = 6, up = variant === 5
      const path: V3[] = []
      for (let i = 0; i < steps; i++) {
        const a0 = -1.3 + (2.6 * i) / steps, a1 = -1.3 + (2.6 * (i + 1)) / steps, y0 = up ? -0.55 + 0.17 * i : 0.5 - 0.17 * i, y1 = up ? -0.55 + 0.17 * (i + 1) : 0.5 - 0.17 * (i + 1)
        path.push(box(a0, 1.66, y0), box(a1, 1.66, y0), box(a1, 1.66, y1))
      }
      s.tubes!.push({ pts: path, c: c[0], r: 0.012 })
      s.markers!.push({ c: c[2], r: 0.05, path, speed: 0.13, closed: false })
      s.dots!.push({ p: path[path.length - 1], c: c[2], r: 0.055 })
      if (up) s.tubes!.push({ pts: arc(1.9, 0, Math.PI * 2, 0, 36), c: c[1], r: 0.006, closed: true })
      return s
    }
    if (variant === 6) {
      // Abacus: rows of beads sliding on rods.
      for (let r = 0; r < 4; r++) {
        const y = -0.45 + r * 0.3, rod = arc(1.64, -1.5, 1.5, y, 24)
        s.tubes!.push({ pts: rod, c: c[1], r: 0.004 })
        for (let i = 0; i < 7; i++) { const a = -1.35 + i * 0.42; s.pts!.push(...box(a, 1.64, y)); pushColor(s.pcols!, i <= r + 2 ? c[0] : c[1]) }
        s.markers!.push({ c: c[2], r: 0.045, path: arc(1.64, -1.35, 1.2, y, 14), speed: 0.09 + r * 0.03, phase: r * 0.25, closed: true })
      }
      return s
    }
    if (variant === 7) {
      // Progress: a filled arc with milestone ticks around the limb.
      s.tubes!.push({ pts: arc(1.7, 0, Math.PI * 2, 0, 48), c: c[1], r: 0.006, closed: true })
      s.tubes!.push({ pts: arc(1.7, -1.2, 1.75, 0, 36), c: c[0], r: 0.014 })
      for (let i = 0; i < 8; i++) { const a = -1.2 + (2.95 * i) / 7; s.dots!.push({ p: box(a, 1.82, 0), c: i === 7 ? c[2] : c[1], r: i === 7 ? 0.055 : 0.03 }) }
      s.markers!.push({ c: c[2], r: 0.06, path: arc(1.7, -1.2, 1.75, 0, 30), speed: 0.1, closed: true })
      return s
    }
    if (variant === 8) {
      // Candlesticks: bodies and wicks around the market ring.
      const n = Math.max(10, count)
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2, open = Math.sin(i * 1.3) * 0.42, close = open + (rand() - 0.45) * 0.5, hi = Math.max(open, close) + 0.1 + rand() * 0.14, lo = Math.min(open, close) - 0.1 - rand() * 0.14
        pushLine(s.lines!, box(a, 1.68, lo), box(a, 1.68, hi)); pushColor(s.lcols!, c[1]); pushColor(s.lcols!, c[1])
        s.tubes!.push({ pts: [box(a, 1.7, open), box(a, 1.7, close)], c: close >= open ? c[0] : c[2], r: 0.02 })
      }
      s.markers!.push({ c: c[2], r: 0.045, path: arc(1.78, 0, Math.PI * 2, 0, 30), speed: 0.08, closed: true })
      return s
    }
    if (variant === 9) {
      // Gallery: three miniature plots orbiting together.
      for (const a of [-1.0, 0, 1.0]) {
        const frame: V3[] = [box(a - 0.26, 1.7, -0.3), box(a - 0.26, 1.7, 0.34), box(a + 0.26, 1.7, 0.34), box(a + 0.26, 1.7, -0.3)]
        s.tubes!.push({ pts: frame, c: c[1], r: 0.007, closed: true })
        const line: V3[] = Array.from({ length: 9 }, (_, i) => box(a - 0.2 + i * 0.05, 1.72, (rand() - 0.5) * 0.5))
        s.tubes!.push({ pts: line, c: c[0], r: 0.008 })
        for (const p of line) s.dots!.push({ p, c: c[2], r: 0.025 })
      }
      return s
    }
    if (variant === 11) {
      // Validation: k folds around the ring, one held out and highlighted at a time.
      const folds = 5
      for (let k = 0; k < folds; k++) {
        const a0 = (k / folds) * Math.PI * 2 + 0.05, a1 = ((k + 1) / folds) * Math.PI * 2 - 0.05
        s.tubes!.push({ pts: arc(1.68, a0, a1, 0, 16), c: k === 2 ? c[2] : c[k % 2], r: k === 2 ? 0.02 : 0.012 })
        for (let i = 0; i < 4; i++) { const a = a0 + ((a1 - a0) * (i + 0.5)) / 4; s.dots!.push({ p: box(a, 1.84, 0), c: k === 2 ? c[2] : c[1], r: 0.035 }) }
      }
      s.markers!.push({ c: c[2], r: 0.05, path: arc(1.68, 0, Math.PI * 2, 0, 30), speed: 0.12, closed: true })
      return s
    }
    // Model comparison: two hypotheses racing around the ring.
    const pathA: V3[] = Array.from({ length: 24 }, (_, i) => box(-2 + (4 * i) / 23, 1.64, 0.18 * Math.sin(i * 0.55)))
    const pathB: V3[] = Array.from({ length: 24 }, (_, i) => box(-2 + (4 * i) / 23, 1.74, 0.1 * Math.sin(i * 0.9 + 0.6)))
    s.tubes!.push({ pts: pathA, c: c[0], r: 0.012 })
    s.tubes!.push({ pts: pathB, c: c[1], r: 0.009 })
    s.markers!.push({ c: c[0], r: 0.055, path: pathA, speed: 0.14, closed: true }, { c: c[1], r: 0.05, path: pathB, speed: 0.19, closed: true })
    return s
  }, [c, count, variant])
  useFrame(({ clock }) => {
    if (reduced || variant !== 1) return
    barsRef.current.forEach((m, i) => { if (m) m.scale.y = 1 + 0.25 * Math.sin(clock.elapsedTime * 0.9 + i) })
  })
  return <Spinner spin={speed} reduced={reduced} rotation={[tilt, 0, 0]}><Field spec={spec} reduced={reduced} /></Spinner>
}

/* ------------------------------------------------------------------ streams, trees, faces */

/** Acquisition, wrangling, preprocessing, pipelines, project milestones and token streams. */
export function Stream({ c, count, speed, tilt, variant, reduced }: MotifProps) {
  const spec = useMemo<FieldSpec>(() => {
    const s: FieldSpec = { pts: [], pcols: [], lines: [], lcols: [], tubes: [], dots: [], markers: [] }
    const rand = rng(hashString('stream' + variant + count))
    if (variant === 0) {
      // Acquisition: streams of records converge on a collector ring.
      const collector = box(0, 1.4, 0.42)
      s.dots!.push({ p: collector, c: c[2], r: 0.075 })
      s.tubes!.push({ pts: arc(1.4, 0, Math.PI * 2, 0.42, 30), c: c[2], r: 0.008, closed: true })
      for (const a of [-1.15, 0, 1.15]) {
        const stream: V3[] = [box(a, 2.05, 0.75), box(a * 0.72, 1.78, 0.62), box(a * 0.3, 1.52, 0.5), collector]
        s.tubes!.push({ pts: stream, c: c[0], r: 0.007 })
        s.markers!.push({ c: c[1], r: 0.05, path: stream, speed: 0.22 + Math.abs(a) * 0.04, phase: Math.abs(a) * 0.2, closed: false })
      }
      for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; s.pts!.push(...box(a, 2.0, -0.2 + (rand() - 0.5) * 0.3)); pushColor(s.pcols!, c[1]) }
      return s
    }
    if (variant === 1) {
      // Wrangling: three tables bend into one joined view.
      for (let r = 0; r < 3; r++) {
        const y = -0.4 + r * 0.4, arcPts = arc(1.62 + r * 0.06, -1.3 + r * 0.2, 1.3 - r * 0.1, y, 20)
        s.tubes!.push({ pts: arcPts, c: r === 1 ? c[2] : c[r], r: 0.006 })
        for (let i = 0; i < 7; i++) { const a = -1.1 + i * 0.36 + r * 0.12; s.pts!.push(...box(a, 1.66 + r * 0.06, y)); pushColor(s.pcols!, c[r]) }
        s.markers!.push({ c: c[r], r: 0.045, path: arcPts, speed: 0.11 + r * 0.03, phase: r * 0.3, closed: false })
      }
      return s
    }
    if (variant === 2) {
      // Preprocessing: three sieve rings, raw particles above and clean ones below.
      for (let k = 0; k < 3; k++) { const r = 1.82 - k * 0.17; s.tubes!.push({ pts: arc(r, 0, Math.PI * 2, 0.75 - k * 0.16, 36), c: k === 2 ? c[2] : c[1], r: 0.009, closed: true }) }
      for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; s.pts!.push(...box(a, 1.9, 0.92 + rand() * 0.12)); pushColor(s.pcols!, c[0]) }
      for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2 + 0.2; s.pts!.push(...box(a, 1.42, 0.18)); pushColor(s.pcols!, c[2]) }
      const drop: V3[] = [box(0.4, 1.9, 0.95), box(0.4, 1.62, 0.6), box(0.4, 1.42, 0.22)]
      s.markers!.push({ c: c[2], r: 0.05, path: drop, speed: 0.3, closed: true }, { c: c[0], r: 0.045, path: drop.map(p => box(-0.6, 1.9, 0.9 + (p[1] - 0.95) * 0.4)) as V3[], speed: 0.24, closed: true })
      return s
    }
    if (variant === 3 || variant === 4) {
      // Pipelines: estimator blocks wired in sequence (3) or assembling from parts (4).
      const n = 4
      const angles = [-1.25, -0.42, 0.42, 1.25]
      const blocks = angles.map((a, i) => box(a, 1.72, 0.12 + (i % 2 ? 0.12 : -0.12)))
      s.tubes!.push({ pts: blocks, c: c[0], r: 0.01 })
      blocks.forEach((p, i) => {
        s.dots!.push({ p, c: i === n - 1 ? c[2] : c[1], r: 0.085 })
        if (variant === 4) { const start: V3 = [p[0] * 1.25, p[1] + (i % 2 ? -0.5 : 0.5), p[2] * 1.25]; s.dots!.push({ p: start, c: c[1], r: 0.03 }); s.markers!.push({ c: c[0], r: 0.045, path: [start, p], speed: 0.16 + i * 0.02, phase: i * 0.2, closed: false }) }
      })
      if (variant === 3) s.markers!.push({ c: c[2], r: 0.055, path: blocks, speed: 0.2, closed: true })
      return s
    }
    if (variant === 5) {
      // Semester project: a chain of milestones along the ring.
      const ring = arc(1.68, -1.45, 1.45, 0.05, 36)
      s.tubes!.push({ pts: ring, c: c[1], r: 0.008 })
      for (let i = 0; i < 6; i++) { const a = -1.45 + (2.9 * i) / 5; s.dots!.push({ p: box(a, 1.68, 0.05), c: i === 5 ? c[2] : c[0], r: i === 5 ? 0.07 : 0.05 }) }
      s.markers!.push({ c: c[2], r: 0.05, path: ring, speed: 0.12, closed: true })
      return s
    }
    // Token streams: typed tokens orbiting the world; flagged tokens glow.
    const n = Math.max(9, Math.min(14, count))
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2, y = Math.sin(i * 2.3) * 0.22, flagged = i % 4 === 1, len = 0.18 + (i % 3) * 0.07
      s.lines!.push(...box(a - len / 2, 1.72, y), ...box(a + len / 2, 1.72, y)); pushColor(s.lcols!, flagged ? c[2] : c[0]); pushColor(s.lcols!, flagged ? c[2] : c[0])
      s.dots!.push({ p: box(a, 1.72, y), c: flagged ? c[2] : c[1], r: flagged ? 0.055 : 0.04 })
    }
    s.markers!.push({ c: c[2], r: 0.045, path: arc(1.8, 0, Math.PI * 2, 0.3, 30), speed: 0.1, closed: true })
    return s
  }, [c, count, variant])
  return <Spinner spin={speed} reduced={reduced} rotation={[tilt, 0, 0]}><Field spec={spec} reduced={reduced} /></Spinner>
}

/** Decision trees, random forests and algorithm flowcharts. */
export function Tree({ c, speed, tilt, variant, reduced }: MotifProps) {
  const spec = useMemo<FieldSpec>(() => {
    const s: FieldSpec = { pts: [], pcols: [], lines: [], lcols: [], tubes: [], dots: [], markers: [] }
    const link = (a: V3, b: V3, color: string) => { pushLine(s.lines!, a, b); pushColor(s.lcols!, color); pushColor(s.lcols!, color) }
    if (variant === 1) {
      // Random forest: five small trees around the ring, each voting.
      for (let t = 0; t < 5; t++) {
        const a0 = (t / 5) * Math.PI * 2, root = box(a0, 1.95, 0.42)
        const kids = [box(a0 - 0.2, 1.8, 0.0), box(a0 + 0.2, 1.8, 0.0)]
        kids.forEach((k, i) => { link(root, k, c[1]); [box(a0 + (i ? 0.32 : -0.32), 1.66, -0.42), box(a0 + (i ? 0.1 : -0.1), 1.66, -0.42)].forEach((leaf, j) => { link(k, leaf, c[1]); s.dots!.push({ p: leaf, c: c[2], r: 0.032 }); if ((t + i + j) % 3 === 0) s.markers!.push({ c: c[0], r: 0.035, path: [root, k, leaf, root], speed: 0.18 + t * 0.02, phase: t * 0.17, closed: true }) }) })
        s.dots!.push({ p: root, c: c[0], r: 0.055 }, { p: kids[0], c: c[1], r: 0.04 }, { p: kids[1], c: c[1], r: 0.04 })
      }
      return s
    }
    if (variant === 2) {
      // Flowchart: decision nodes linked in a loop with pulses circulating.
      const nodes: V3[] = [box(0, 1.92, 0.42), box(0.8, 1.76, 0.12), box(0.62, 1.7, -0.42), box(-0.62, 1.7, -0.42), box(-0.8, 1.76, 0.12)]
      s.tubes!.push({ pts: nodes, c: c[1], r: 0.007, closed: true })
      nodes.forEach((p, i) => s.dots!.push({ p, c: i === 0 ? c[2] : i === 1 ? c[0] : c[1], r: i === 0 ? 0.08 : 0.055 }))
      s.markers!.push({ c: c[2], r: 0.045, path: nodes, speed: 0.2, closed: true }, { c: c[0], r: 0.04, path: [...nodes].reverse(), speed: 0.13, closed: true })
      return s
    }
    // Decision tree: a binary branching structure hugging the limb.
    const ys = [0.78, 0.3, -0.2, -0.62], rs = [1.96, 1.84, 1.72, 1.62], spreads = [0, 0.42, 0.78, 1.08]
    const layers: V3[][] = ys.map((y, d) => {
      const n = 2 ** d
      return Array.from({ length: n }, (_, i) => box(n === 1 ? 0 : -spreads[d] + (2 * spreads[d] * i) / (n - 1), rs[d], y))
    })
    layers.forEach((layer, d) => layer.forEach((p, i) => {
      s.dots!.push({ p, c: d === 0 ? c[0] : d === 3 ? c[2] : c[1], r: d === 0 ? 0.075 : d === 3 ? 0.05 : 0.045 })
      if (d > 0) { link(layers[d - 1][Math.floor(i / 2)], p, c[1]) }
    }))
    const pathA = [layers[0][0], layers[1][0], layers[2][0], layers[3][0]], pathB = [layers[0][0], layers[1][1], layers[2][3], layers[3][7]]
    s.markers!.push({ c: c[2], r: 0.05, path: pathA, speed: 0.22, closed: true }, { c: c[0], r: 0.045, path: pathB, speed: 0.17, closed: true })
    return s
  }, [c, variant])
  return <Spinner spin={speed} reduced={reduced} rotation={[tilt, 0, 0]}><Field spec={spec} reduced={reduced} /></Spinner>
}

/**
 * Face detection: a dense landmark mesh over the front of the world — a grid of tracked surface
 * points joined by thin edges, with the contour, brow, nose ridge and lip line picked out in the
 * accent colours and a single scan arc sweeping across it. This is tracking geometry, not a drawn
 * face: no eyes, no mouth, no character.
 */
export function Face({ c, speed, tilt, variant, reduced }: MotifProps) {
  const scan = useRef<THREE.Group>(null)
  useFrame(({ clock }) => {
    if (reduced || !scan.current) return
    scan.current.rotation.y = Math.sin(clock.elapsedTime * 0.55) * 1.15
  })
  const spec = useMemo<FieldSpec>(() => {
    const s: FieldSpec = { pts: [], pcols: [], tubes: [], dots: [], markers: [] }
    const R = 1.13
    // Depth relief of a face seen from the front: brow ridge, nose bridge and tip, cheeks, lips, chin.
    const relief = (u: number, v: number) => {
      const nose = Math.exp(-(u * u) / 0.006 - ((v + 0.02) * (v + 0.02)) / 0.085) * 0.16
      const tip = Math.exp(-(u * u) / 0.004 - ((v + 0.13) * (v + 0.13)) / 0.006) * 0.07
      const brow = Math.exp(-((v - 0.27) * (v - 0.27)) / 0.006) * Math.exp(-(u * u) / 0.2) * 0.04
      const cheek = Math.exp(-((Math.abs(u) - 0.3) * (Math.abs(u) - 0.3)) / 0.03 - ((v + 0.02) * (v + 0.02)) / 0.05) * 0.035
      const lips = Math.exp(-((v + 0.33) * (v + 0.33)) / 0.004) * Math.exp(-(u * u) / 0.03) * 0.045
      const chin = Math.exp(-((v + 0.62) * (v + 0.62)) / 0.02) * Math.exp(-(u * u) / 0.06) * 0.04
      return nose + tip + brow + cheek + lips + chin
    }
    const proj = (u: number, v: number, extra = 0): V3 => {
      const w = Math.sqrt(Math.max(0.05, 1 - u * u - v * v * 0.8))
      const r = R * (1 + relief(u, v) + extra)
      return [u * r * 1.02, v * r * 1.12, w * r * 0.86]
    }
    const COLS = 13, ROWS = 15
    const grid: V3[][] = []
    for (let r = 0; r < ROWS; r++) {
      const v = -0.78 + (1.56 * r) / (ROWS - 1)
      const row: V3[] = []
      for (let k = 0; k < COLS; k++) {
        const uMax = 0.6 * Math.sqrt(Math.max(0.08, 1 - (v / 0.95) * (v / 0.95)))
        const u = -uMax + (2 * uMax * k) / (COLS - 1)
        row.push(proj(u, v))
      }
      grid.push(row)
    }
    // Mesh edges: thin rows and columns read as a tracked surface, not as a wireframe cage.
    for (let r = 0; r < ROWS; r++) for (let k = 0; k < COLS - 1; k++) {
      pushLine(s.pts!, grid[r][k], grid[r][k + 1]); const col = r % 4 === 0 ? c[0] : c[1]; pushColor(s.pcols!, col); pushColor(s.pcols!, col)
    }
    for (let k = 0; k < COLS; k++) for (let r = 0; r < ROWS - 1; r++) {
      pushLine(s.pts!, grid[r][k], grid[r + 1][k]); const col = k === (COLS - 1) / 2 ? c[2] : c[1]; pushColor(s.pcols!, col); pushColor(s.pcols!, col)
    }
    // Jaw contour, brow line and lip line highlighted on the mesh.
    const jaw: V3[] = Array.from({ length: 21 }, (_, i) => { const t = (i / 20) * Math.PI; return proj(0.58 * Math.cos(t), 0.3 - 1.06 * Math.sin(t)) })
    s.tubes!.push({ pts: jaw, c: c[0], r: 0.009 })
    const brow: V3[] = Array.from({ length: 13 }, (_, i) => { const u = -0.5 + (1.0 * i) / 12; return proj(u, 0.28 - 0.05 * Math.abs(u) * 2) })
    s.tubes!.push({ pts: brow, c: c[2], r: 0.006 })
    const lips: V3[] = Array.from({ length: 11 }, (_, i) => { const u = -0.2 + (0.4 * i) / 10; return proj(u, -0.33 - 0.025 * Math.cos((u / 0.2) * Math.PI * 0.5)) })
    s.tubes!.push({ pts: lips, c: c[2], r: 0.005 })
    // Tracked landmarks: every mesh node small, key points larger.
    for (let r = 0; r < ROWS; r += 2) for (let k = 0; k < COLS; k += 2) s.dots!.push({ p: grid[r][k], c: (r + k) % 4 === 0 ? c[2] : c[1], r: 0.016 })
    for (const [u, v] of [[0, 0.28], [-0.3, 0.28], [0.3, 0.28], [0, -0.13], [-0.3, 0.02], [0.3, 0.02], [0, -0.33], [-0.36, -0.6], [0.36, -0.6], [0, -0.78]] as const) s.dots!.push({ p: proj(u, v, 0.01), c: c[2], r: 0.03 })
    if (variant === 1) {
      // Demonstrator: candidate-window brackets and confidence bars beside the mesh.
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
        const u = sx * 0.7, v = sy * 0.86
        s.tubes!.push({ pts: [[u - sx * 0.16, v * 1.1, 0.72], [u, v * 1.1, 0.72], [u, v * 1.1 - sy * 0.2, 0.72]], c: c[2], r: 0.01 })
      }
      for (let i = 0; i < 4; i++) { const h = 0.1 + i * 0.08; s.tubes!.push({ pts: [[0.82 + i * 0.07, -0.6, 0.6], [0.82 + i * 0.07, -0.6 + h, 0.6]], c: i === 3 ? c[2] : c[0], r: 0.008 }) }
    }
    if (variant === 2) {
      // Pipeline: three aligned stage planes in front of the face with markers crossing them.
      for (let k = 0; k < 3; k++) {
        const z = 1.22 + k * 0.16, half = 0.62 - k * 0.07
        const frame: V3[] = [[-half, -half, z], [half, -half, z], [half, half, z], [-half, half, z], [-half, -half, z]]
        s.tubes!.push({ pts: frame, c: k === 2 ? c[2] : c[1], r: 0.006 })
        s.markers!.push({ c: k === 2 ? c[2] : c[0], r: 0.04, path: frame, speed: 0.14 + k * 0.04, closed: false })
      }
    }
    return s
  }, [c, variant])
  return (
    <group rotation={[tilt, 0, 0]}>
      <group ref={scan}>
        {/* one partial meridian arc sweeping across the mesh (never a closed ring) */}
        <group rotation={[0, -Math.PI / 2, 0]}>
          <mesh rotation={[0, 0, -0.7]}>
            <torusGeometry args={[1.21, 0.006, 6, 40, 1.4]} />
            <meshBasicMaterial color={c[2]} transparent opacity={0.55} depthWrite={false} blending={THREE.AdditiveBlending} />
          </mesh>
        </group>
      </group>
      <Field spec={spec} reduced={reduced} />
    </group>
  )
}

/* ------------------------------------------------------------------ data engineering & tooling */

/** Dataset repository: a stacked archive with records orbiting it. */
export function Archive({ c, speed, tilt, reduced }: MotifProps) {
  const spec = useMemo<FieldSpec>(() => {
    const s: FieldSpec = { pts: [], pcols: [], tubes: [], markers: [], dots: [] }
    s.tubes!.push({ pts: arc(1.68, 0, Math.PI * 2, 0, 36), c: c[1], r: 0.006, closed: true })
    for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2; s.pts!.push(...cyl(a, 1.68, 0.05)); pushColor(s.pcols!, i % 3 === 0 ? c[2] : c[0]) }
    s.markers!.push({ c: c[2], r: 0.05, path: arc(1.68, 0, Math.PI * 2, 0, 30), speed: 0.1, closed: true })
    return s
  }, [c])
  return (
    <Spinner spin={speed} reduced={reduced} rotation={[tilt, 0, 0]}>
      <group position={[1.78, 0.05, 0.15]} rotation={[0, 0, -0.2]}>
        {[0, 1, 2, 3].map(i => (
          <mesh key={i} position={[0, -0.27 + i * 0.18, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.42 - i * 0.02, 0.42 - i * 0.02, 0.12, 24]} />
            <meshBasicMaterial color={i === 0 ? c[2] : c[i % 2]} transparent opacity={0.75} />
          </mesh>
        ))}
        <Ring r={0.5} tube={0.008} color={c[2]} opacity={0.5} rotation={[Math.PI / 2, 0, 0]} />
      </group>
      <Field spec={spec} reduced={reduced} />
    </Spinner>
  )
}

function Gear({ color, teeth, size, speed, position, rotation, reduced }: { color: string; teeth: number; size: number; speed: number; position: V3; rotation: V3; reduced: boolean }) {
  const ref = useRef<THREE.Group>(null)
  useFrame((_, dt) => { if (!reduced && ref.current) ref.current.rotation.z += dt * speed })
  return (
    <group position={position} rotation={rotation}>
      <group ref={ref}>
        <mesh><torusGeometry args={[size, size * 0.16, 6, 28]} /><meshBasicMaterial color={color} transparent opacity={0.85} /></mesh>
        {Array.from({ length: teeth }, (_, i) => { const a = (i / teeth) * Math.PI * 2; return <mesh key={i} position={[Math.cos(a) * size * 1.12, Math.sin(a) * size * 1.12, 0]} rotation={[0, 0, a]}><boxGeometry args={[size * 0.24, size * 0.14, size * 0.12]} /><meshBasicMaterial color={color} transparent opacity={0.8} /></mesh> })}
        <mesh position={[size * 0.45, 0, 0.01]}><boxGeometry args={[size * 0.9, size * 0.08, size * 0.08]} /><meshBasicMaterial color="#ffffff" transparent opacity={0.55} /></mesh>
      </group>
    </group>
  )
}

/** Feature engineering: interlocking gears turning raw inputs into features. */
export function Gears({ c, reduced }: MotifProps) {
  return (
    <group>
      <Gear color={c[0]} teeth={10} size={0.42} speed={0.5} position={cyl(-0.45, 1.66, 0.12)} rotation={[0, Math.PI / 2 + 0.45, 0]} reduced={reduced} />
      <Gear color={c[1]} teeth={8} size={0.3} speed={-0.5 * (10 / 8)} position={cyl(0.38, 1.7, -0.08)} rotation={[0, Math.PI / 2 - 0.38, 0]} reduced={reduced} />
      <Gear color={c[2]} teeth={7} size={0.24} speed={0.5 * (10 / 7)} position={cyl(0.98, 1.72, 0.28)} rotation={[0, Math.PI / 2 - 0.98, 0]} reduced={reduced} />
    </group>
  )
}

function NormalizeBars({ c, count, reduced }: { c: [string, string, string]; count: number; reduced: boolean }) {
  const refs = useRef<(THREE.Mesh | null)[]>([])
  const n = Math.max(8, Math.min(16, count))
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    refs.current.forEach((m, i) => {
      if (!m) return
      const k = reduced ? 0.55 : 0.55 + 0.45 * Math.cos(t * 0.5 + i * 0.9)
      m.scale.y = 0.35 + 0.65 * (0.4 + 0.6 * k) * (0.75 + 0.25 * ((i * 7) % 5) / 4)
    })
  })
  return (
    <group>
      {Array.from({ length: n }, (_, i) => {
        const a = (i / n) * Math.PI * 2
        return <mesh key={i} ref={el => { refs.current[i] = el }} position={cyl(a, 1.72, 0)} rotation={[0, Math.PI / 2 - a, 0]}>
          <boxGeometry args={[0.07, 0.5, 0.05]} />
          <meshBasicMaterial color={i % 3 === 0 ? c[2] : c[0]} transparent opacity={0.85} />
        </mesh>
      })}
    </group>
  )
}

/** Feature scaling: rings and bars being pulled to a common unit scale. */
export function Scale({ c, count, speed, tilt, variant, reduced }: MotifProps) {
  return (
    <group rotation={[tilt, 0, 0]}>
      <group rotation={[0, 0, 0]}>
        <Ring r={1.48} color={c[1]} opacity={0.35} />
        <Ring r={1.72} color={c[0]} opacity={0.3} />
        <Ring r={1.94} color={c[2]} opacity={0.25} />
        <Frame spin={speed} reduced={reduced}>
          <NormalizeBars c={c} count={count} reduced={reduced} />
          {variant === 1 && <Ring r={1.82} tube={0.005} color={c[2]} opacity={0.5} />}
          <mesh position={cyl(0, 1.86, 0.55)}><sphereGeometry args={[0.05, 10, 8]} /><meshBasicMaterial color={c[2]} /></mesh>
        </Frame>
      </group>
    </group>
  )
}

/** Data exploration: a radar sweep that lights up samples as it passes. */
export function Radar({ c, speed, tilt, reduced }: MotifProps) {
  const sweep = useRef<THREE.Group>(null)
  useFrame((_, dt) => { if (!reduced && sweep.current) sweep.current.rotation.y += dt * 0.85 })
  const dots = useMemo(() => {
    const rand = rng(hashString('radar')), out: { p: V3; c: string; r: number }[] = []
    for (let i = 0; i < 16; i++) { const a = rand() * Math.PI * 2, r = 1.45 + rand() * 0.5; out.push({ p: cyl(a, r, (rand() - 0.5) * 0.5), c: i % 4 === 0 ? c[2] : c[0], r: 0.035 + rand() * 0.03 }) }
    return out
  }, [c])
  return (
    <group rotation={[tilt, 0, 0]}>
      <group rotation={[Math.PI / 2, 0, 0]}>
        <Ring r={1.42} color={c[1]} opacity={0.35} />
        <Ring r={1.66} color={c[1]} opacity={0.28} />
        <Ring r={1.9} color={c[1]} opacity={0.2} />
      </group>
      {dots.map((d, i) => <mesh key={i} position={d.p}><sphereGeometry args={[d.r, 8, 6]} /><meshBasicMaterial color={d.c} transparent opacity={0.9} /></mesh>)}
      <group ref={sweep}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[1.7, 0.008, 5, 24, 0.8]} />
          <meshBasicMaterial color={c[2]} transparent opacity={0.75} depthWrite={false} blending={THREE.AdditiveBlending} />
        </mesh>
        <mesh position={[Math.cos(0.8) * 0.85, 0, Math.sin(0.8) * 0.85]} rotation={[0, -0.8, 0]}>
          <boxGeometry args={[1.7, 0.01, 0.02]} />
          <meshBasicMaterial color={c[2]} transparent opacity={0.35} depthWrite={false} blending={THREE.AdditiveBlending} />
        </mesh>
      </group>
    </group>
  )
}

/* ------------------------------------------------------------------ tuning, dialogue, assessment & code */

function Dial({ color, speed, position, rotation, phase, reduced }: { color: string; speed: number; position: V3; rotation: V3; phase: number; reduced: boolean }) {
  const ref = useRef<THREE.Group>(null)
  useFrame(({ clock }) => { if (ref.current) ref.current.rotation.z = reduced ? phase : Math.sin(clock.elapsedTime * speed + phase) * 1.1 })
  return (
    <group position={position} rotation={rotation}>
      <mesh><torusGeometry args={[0.28, 0.022, 6, 28]} /><meshBasicMaterial color={color} transparent opacity={0.8} /></mesh>
      <mesh><torusGeometry args={[0.34, 0.012, 5, 16, 2.4]} /><meshBasicMaterial color="#ffffff" transparent opacity={0.45} /></mesh>
      <group ref={ref}>
        <mesh position={[0, 0.14, 0.02]}><boxGeometry args={[0.035, 0.28, 0.035]} /><meshBasicMaterial color="#ffffff" transparent opacity={0.85} /></mesh>
        <mesh position={[0, 0.27, 0.03]}><sphereGeometry args={[0.045, 8, 6]} /><meshBasicMaterial color={color} /></mesh>
      </group>
    </group>
  )
}

/** Hyperparameter tuning: a ring of dials, each searching its own range. */
export function Dials({ c, speed, tilt, variant, reduced }: MotifProps) {
  const positions = [-1.15, -0.38, 0.38, 1.15]
  return (
    <group rotation={[tilt, 0, 0]}>
      {positions.map((a, i) => <Dial key={i} color={i % 2 ? c[1] : c[0]} speed={0.5 + i * 0.18} phase={i * 1.3} position={cyl(a, 1.72, 0.08)} rotation={[0, Math.PI / 2 - a, 0]} reduced={reduced} />)}
      {variant === 1 && <Spinner spin={speed} reduced={reduced}><Field spec={{ markers: [{ c: c[2], r: 0.05, path: arc(1.95, 0, Math.PI * 2, -0.35, 30), speed: 0.14, closed: true }], tubes: [{ pts: arc(1.95, 0, Math.PI * 2, -0.35, 36), c: c[2], r: 0.005, closed: true }] }} reduced={reduced} /></Spinner>}
    </group>
  )
}

/** What-if playground: three sliders whose knobs travel as parameters change. */
export function Sliders({ c, speed, tilt, reduced }: MotifProps) {
  const spec = useMemo<FieldSpec>(() => {
    const s: FieldSpec = { tubes: [], markers: [], dots: [] }
    for (let r = 0; r < 3; r++) {
      const y = -0.34 + r * 0.34, track = arc(1.7, -1.2, 1.2, y, 22)
      s.tubes!.push({ pts: track, c: c[1], r: 0.008 })
      s.dots!.push({ p: box(-1.2, 1.78, y), c: c[1], r: 0.035 }, { p: box(1.2, 1.78, y), c: c[1], r: 0.035 })
      s.markers!.push({ c: r === 1 ? c[2] : c[0], r: 0.06, path: track, speed: 0.1 + r * 0.05, phase: r * 0.3, closed: true })
    }
    return s
  }, [c])
  return <Spinner spin={speed} reduced={reduced} rotation={[tilt, 0, 0]}><Field spec={spec} reduced={reduced} /></Spinner>
}

/** Viva dialogue and instant feedback: exchanges of speech, or rings of response. */
export function Dialogue({ c, speed, tilt, variant, reduced }: MotifProps) {
  const spec = useMemo<FieldSpec>(() => {
    const s: FieldSpec = { tubes: [], dots: [], markers: [] }
    if (variant === 1) {
      for (let k = 0; k < 3; k++) s.tubes!.push({ pts: arc(1.48 + k * 0.2, 0, Math.PI * 2, 0, 36), c: k === 2 ? c[2] : c[k], r: 0.007, closed: true })
      s.dots!.push({ p: box(0, 1.4, 0.55), c: c[2], r: 0.07 })
      s.markers!.push({ c: c[0], r: 0.05, path: arc(1.48, 0, Math.PI * 2, 0, 24), speed: 0.22, closed: true }, { c: c[1], r: 0.05, path: arc(1.68, 0, Math.PI * 2, 0, 24), speed: 0.15, closed: true }, { c: c[2], r: 0.05, path: arc(1.88, 0, Math.PI * 2, 0, 24), speed: 0.1, closed: true })
      return s
    }
    const left = box(-0.55, 1.78, 0.22), right = box(0.55, 1.78, -0.12)
    s.dots!.push({ p: left, c: c[0], r: 0.085 }, { p: right, c: c[1], r: 0.085 })
    for (let k = 0; k < 2; k++) {
      const wave: V3[] = Array.from({ length: 22 }, (_, i) => { const t = i / 21, p: V3 = [left[0] + (right[0] - left[0]) * t, left[1] + (right[1] - left[1]) * t + (k ? -0.22 : 0.2), left[2] + (right[2] - left[2]) * t + Math.sin(t * Math.PI * 4 + k) * 0.08]; return p })
      s.tubes!.push({ pts: wave, c: k ? c[1] : c[0], r: 0.008 })
    }
    s.markers!.push({ c: c[2], r: 0.05, path: [left, box(0, 1.86, 0.3), right], speed: 0.2, closed: true }, { c: c[2], r: 0.045, path: [right, box(0, 1.86, -0.2), left], speed: 0.15, phase: 0.4, closed: true })
    return s
  }, [c, variant])
  return <Spinner spin={speed} reduced={reduced} rotation={[tilt, 0, 0]}><Field spec={spec} reduced={reduced} /></Spinner>
}

/** MCQ / quizzes: option bubbles where the correct answer lights up. */
export function Choices({ c, speed, tilt, variant, reduced }: MotifProps) {
  const spec = useMemo<FieldSpec>(() => {
    const s: FieldSpec = { tubes: [], dots: [], markers: [] }
    const n = variant === 1 ? 5 : 4, correct = variant === 1 ? 3 : 1
    // Bubbles are spread around the whole limb, not bunched on one side.
    const angles = Array.from({ length: n }, (_, i) => -Math.PI / 2 + (i / n) * Math.PI * 2 + (variant === 1 ? 0.25 : 0.1))
    angles.forEach((a, i) => {
      const p = box(a, 1.74, 0.06), r = 0.3, on = i === correct
      s.tubes!.push({ pts: Array.from({ length: 24 }, (_, k) => { const t = (k / 24) * Math.PI * 2, rr = r * (on ? 1 : 0.86); return [p[0] + Math.cos(t) * rr * Math.cos(a), p[1] + Math.sin(t) * rr, p[2] + Math.cos(t) * rr * Math.sin(a)] as V3 }), c: on ? c[2] : c[0], r: on ? 0.016 : 0.011, closed: true })
      s.dots!.push({ p, c: on ? c[2] : c[1], r: on ? 0.085 : 0.045 })
    })
    s.markers!.push({ c: c[1], r: 0.045, path: angles.map(a => box(a, 1.95, 0.06)), speed: 0.14, closed: true })
    if (variant === 1) s.tubes!.push({ pts: arc(1.42, -1.3, 1.3, 0.5, 24), c: c[1], r: 0.008 })
    return s
  }, [c, variant])
  return <Spinner spin={speed} reduced={reduced} rotation={[tilt, 0, 0]}><Field spec={spec} reduced={reduced} /></Spinner>
}

/** Healthcare: a heartbeat trace wrapped around the limb. */
export function Pulse({ c, speed, tilt, reduced }: MotifProps) {
  const spec = useMemo<FieldSpec>(() => {
    const s: FieldSpec = { tubes: [], markers: [], dots: [] }
    const bump = (a: number, ctr: number, w: number) => Math.exp(-((a - ctr) / w) * ((a - ctr) / w))
    const beat = (a: number) => 0.55 * bump(a, 0.25, 0.05) - 0.24 * bump(a, 0.34, 0.045) + 0.14 * bump(a, 0.5, 0.09) + 0.55 * bump(a, 1.35, 0.05) - 0.24 * bump(a, 1.44, 0.045) + 0.14 * bump(a, 1.6, 0.09)
    const trace: V3[] = Array.from({ length: 72 }, (_, i) => { const a = -2 + (4 * i) / 71; return box(a, 1.64, beat(a) - 0.05) })
    s.tubes!.push({ pts: trace, c: c[0], r: 0.011 })
    s.markers!.push({ c: c[2], r: 0.055, path: trace, speed: 0.24, closed: true })
    for (let i = 0; i < 6; i++) s.dots!.push({ p: box(-1.6 + i * 0.64, 1.74, -0.35), c: i % 2 ? c[1] : c[2], r: 0.035 })
    return s
  }, [c])
  return <Spinner spin={speed} reduced={reduced} rotation={[tilt, 0, 0]}><Field spec={spec} reduced={reduced} /></Spinner>
}

/** Interactive Python laboratory: a glass flask with rising bubbles. */
export function Flask({ c, speed, tilt, reduced }: MotifProps) {
  const spec = useMemo<FieldSpec>(() => {
    const s: FieldSpec = { tubes: [], markers: [], dots: [] }
    const outline: V3[] = [[1.52, 0.92, 0], [1.52, 0.56, 0], [1.24, 0.16, 0], [1.3, 0.03, 0], [1.9, 0.03, 0], [1.96, 0.16, 0], [1.7, 0.56, 0], [1.7, 0.92, 0]]
    s.tubes!.push({ pts: outline, c: c[0], r: 0.014 })
    s.tubes!.push({ pts: [[1.34, 0.32, 0], [1.6, 0.3, 0], [1.86, 0.32, 0]], c: c[2], r: 0.008 })
    for (let i = 0; i < 5; i++) {
      const x = 1.42 + i * 0.09, top = 0.26 + (i % 3) * 0.06
      s.markers!.push({ c: i % 2 ? c[1] : c[2], r: 0.04 + (i % 2) * 0.015, path: [[x, 0.1, 0.12], [x + 0.03, top * 0.6, 0.16], [x - 0.02, top, 0.1]], speed: 0.18 + i * 0.03, phase: i * 0.2, closed: false })
    }
    s.dots!.push({ p: [1.6, 0.1, 0.14], c: c[2], r: 0.05 })
    return s
  }, [c])
  return <Spinner spin={speed} reduced={reduced} rotation={[tilt, 0, 0]}><Field spec={spec} reduced={reduced} /></Spinner>
}

/** Python fundamentals: two intertwined ribbons, a quiet nod to the language's twin snakes. */
export function Ribbon({ c, speed, tilt, reduced }: MotifProps) {
  const spec = useMemo<FieldSpec>(() => {
    const s: FieldSpec = { lines: [], lcols: [], tubes: [], dots: [], markers: [] }
    const a: V3[] = [], b: V3[] = []
    for (let i = 0; i < 60; i++) { const t = (i / 59) * Math.PI * 4 - Math.PI * 2; a.push([Math.cos(t) * 1.58, Math.sin(t) * 0.42, Math.sin(t) * 1.58]); b.push([Math.cos(t + Math.PI) * 1.58, Math.sin(t + Math.PI) * 0.42, Math.sin(t + Math.PI) * 1.58]) }
    s.tubes!.push({ pts: a, c: c[0], r: 0.022 }, { pts: b, c: c[1], r: 0.022 })
    for (let i = 0; i < 9; i++) { const p = a[Math.floor((i + 0.5) * 6)], q = b[Math.floor((i + 0.5) * 6)]; pushLine(s.lines!, p, q); pushColor(s.lcols!, c[2]); pushColor(s.lcols!, c[2]) }
    s.markers!.push({ c: c[2], r: 0.055, path: a, speed: 0.16, closed: true }, { c: c[2], r: 0.05, path: b, speed: 0.16, phase: 0.5, closed: true })
    return s
  }, [c])
  return <Spinner spin={speed} reduced={reduced} rotation={[tilt, 0, 0]}><Field spec={spec} reduced={reduced} /></Spinner>
}

/** Geometry and mathematics challenges: nested wireframe polyhedra around the world. */
export function Polyhedra({ c, speed, tilt, variant, reduced }: MotifProps) {
  const outer = useMemo(() => new THREE.IcosahedronGeometry(1.78, 0), [])
  const inner = useMemo(() => new THREE.OctahedronGeometry(1.32, 0), [])
  const spec = useMemo<FieldSpec>(() => {
    const s: FieldSpec = { dots: [], markers: [], tubes: [] }
    const verts = outer.getAttribute('position'), seen = new Set<string>()
    for (let i = 0; i < verts.count; i++) {
      const x = verts.getX(i), y = verts.getY(i), z = verts.getZ(i), key = x.toFixed(2) + ',' + y.toFixed(2) + ',' + z.toFixed(2)
      if (seen.has(key)) continue
      seen.add(key)
      s.dots!.push({ p: [x, y, z], c: c[2], r: 0.045 })
    }
    s.markers!.push({ c: c[2], r: 0.055, path: [[1.78, 0, 0], [0.55, 0.95, 1.38], [-1.44, 0.55, 0.85], [-1.44, -0.55, 0.85], [0.55, -0.95, 1.38]], speed: 0.12, closed: true })
    if (variant === 1) s.tubes!.push({ pts: arc(1.42, 0, Math.PI * 2, 0.4, 36), c: c[0], r: 0.006, closed: true })
    return s
  }, [c, outer, variant])
  return (
    <Spinner spin={speed} reduced={reduced} rotation={[tilt, 0, 0]}>
      <Wire geometry={outer} color={c[0]} opacity={0.55} />
      <Wire geometry={inner} color={c[1]} opacity={0.4} />
      <Field spec={spec} reduced={reduced} />
    </Spinner>
  )
}

/** 3D visualisation: a wireframe coordinate cube with points suspended inside. */
export function Cube({ c, speed, tilt, reduced }: MotifProps) {
  const boxGeo = useMemo(() => new THREE.BoxGeometry(2.7, 2.7, 2.7), [])
  const spec = useMemo<FieldSpec>(() => {
    const s: FieldSpec = { pts: [], pcols: [], markers: [] }
    const rand = rng(hashString('cube'))
    for (let i = 0; i < 26; i++) { const p = shellPoint(rand, 1.15 + rand() * 0.25); s.pts!.push(...p); pushColor(s.pcols!, i % 3 === 0 ? c[2] : c[0]) }
    s.markers!.push({ c: c[2], r: 0.055, path: [[-1.35, -1.35, -1.35], [1.35, -1.35, -1.35], [1.35, 1.35, 1.35], [-1.35, 1.35, 1.35]], speed: 0.12, closed: true })
    return s
  }, [c])
  return (
    <Spinner spin={speed} reduced={reduced} rotation={[tilt, 0, 0]}>
      <Wire geometry={boxGeo} color={c[1]} opacity={0.5} />
      <Field spec={spec} reduced={reduced} />
    </Spinner>
  )
}

/** Algorithm animation lab: orbiting keyframes with a playhead tracing the timeline. */
export function Timeline({ c, speed, tilt, reduced }: MotifProps) {
  const spec = useMemo<FieldSpec>(() => {
    const s: FieldSpec = { tubes: [], dots: [], markers: [] }
    s.tubes!.push({ pts: arc(1.68, 0, Math.PI * 2, 0, 48), c: c[1], r: 0.008, closed: true })
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; s.dots!.push({ p: box(a, 1.68, 0), c: i === 2 ? c[2] : c[0], r: i === 2 ? 0.07 : 0.045 }) }
    s.markers!.push({ c: c[2], r: 0.055, path: arc(1.68, 0, Math.PI * 2, 0, 36), speed: 0.14, closed: true })
    s.tubes!.push({ pts: arc(1.68, 0, 1.2, 0, 14), c: c[2], r: 0.012 })
    return s
  }, [c])
  return <Spinner spin={speed} reduced={reduced} rotation={[tilt, 0, 0]}><Field spec={spec} reduced={reduced} /></Spinner>
}

/** k-Nearest Neighbours and case-study webs: nodes joined by meaningful edges with travelling pulses. */
export function Constellation({ c, count, speed, tilt, variant, reduced }: MotifProps) {
  const spec = useMemo<FieldSpec>(() => {
    const s: FieldSpec = { pts: [], pcols: [], lines: [], lcols: [], tubes: [], dots: [], markers: [] }
    const rand = rng(hashString('constellation' + variant + count)), n = Math.max(7, count)
    const nodes: V3[] = Array.from({ length: n }, (_, i) => shellPoint(rand, 1.58 + rand() * 0.24, -0.72, 0.78))
    const dist = (a: V3, b: V3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
    if (variant === 1) {
      // Case studies: a web where each world links to its two closest neighbours.
      nodes.forEach((p, i) => { s.dots!.push({ p, c: i % 3 === 0 ? c[2] : c[0], r: 0.05 }); s.pts!.push(...p); pushColor(s.pcols!, c[0]) })
      nodes.forEach((p, i) => {
        const near = nodes.map((q, j) => ({ j, d: dist(p, q) })).filter(x => x.j !== i).sort((a, b) => a.d - b.d).slice(0, 2)
        for (const { j } of near) if (i < j) { pushLine(s.lines!, p, nodes[j]); pushColor(s.lcols!, c[1]); pushColor(s.lcols!, c[1]); if ((i + j) % 4 === 0) s.markers!.push({ c: c[2], r: 0.04, path: [p, nodes[j]], speed: 0.2, closed: true }) }
      })
      return s
    }
    const query: V3 = box(0, 1.82, 0.12)
    const near = nodes.map((q, j) => ({ j, d: dist(query, q) })).sort((a, b) => a.d - b.d).slice(0, 3)
    const kset = new Set(near.map(x => x.j))
    nodes.forEach((p, i) => { s.pts!.push(...p); pushColor(s.pcols!, kset.has(i) ? c[2] : c[1]); if (kset.has(i)) s.dots!.push({ p, c: c[2], r: 0.055 }) })
    s.dots!.push({ p: query, c: '#ffffff', r: 0.085 })
    for (const { j } of near) {
      pushLine(s.lines!, query, nodes[j]); pushColor(s.lcols!, c[0]); pushColor(s.lcols!, c[0])
      s.markers!.push({ c: c[2], r: 0.045, path: [query, nodes[j]], speed: 0.3, phase: j * 0.13, closed: true })
    }
    for (let a = 0; a < near.length; a++) for (let b = a + 1; b < near.length; b++) { pushLine(s.lines!, nodes[near[a].j], nodes[near[b].j]); pushColor(s.lcols!, c[1]); pushColor(s.lcols!, c[1]) }
    s.tubes!.push({ pts: arc(1.82, 0, Math.PI * 2, 0.12, 28), c: c[1], r: 0.005, closed: true })
    return s
  }, [c, count, variant])
  return <Spinner spin={speed} reduced={reduced} rotation={[tilt, 0, 0]}><Field spec={spec} reduced={reduced} /></Spinner>
}

/** Distance and similarity: two worlds joined by a calibrated metric arc. */
export function Metric({ c, speed, tilt, reduced }: MotifProps) {
  const spec = useMemo<FieldSpec>(() => {
    const s: FieldSpec = { tubes: [], dots: [], markers: [] }
    const a = -0.58, b = 0.58, seg = arc(1.66, a, b, 0, 24)
    s.dots!.push({ p: box(a, 1.66, 0), c: c[0], r: 0.075 }, { p: box(b, 1.66, 0), c: c[1], r: 0.075 })
    s.tubes!.push({ pts: seg, c: c[2], r: 0.01 })
    for (let i = 0; i <= 6; i++) s.dots!.push({ p: box(a + ((b - a) * i) / 6, 1.66, 0.13), c: c[2], r: 0.026 })
    for (let k = 0; k < 2; k++) s.tubes!.push({ pts: arc(1.44 + k * 0.34, 0, Math.PI * 2, 0, 40), c: c[k], r: 0.005, closed: true })
    s.markers!.push({ c: c[2], r: 0.05, path: seg, speed: 0.22, closed: false })
    return s
  }, [c])
  return <Spinner spin={speed} reduced={reduced} rotation={[tilt, 0, 0]}><Field spec={spec} reduced={reduced} /></Spinner>
}

/** Regularisation: coefficients pulled toward zero by a penalty ring. */
export function Shrink({ c, count, speed, tilt, reduced }: MotifProps) {
  const refs = useRef<(THREE.Mesh | null)[]>([])
  const n = Math.max(10, Math.min(18, count))
  useFrame(({ clock }) => {
    if (reduced) return
    const t = clock.elapsedTime
    refs.current.forEach((m, i) => { if (m) { const k = 0.5 + 0.5 * Math.cos(t * 0.6 + i * 0.7); m.scale.y = 0.12 + 0.88 * k * k } })
  })
  const spec = useMemo<FieldSpec>(() => ({
    tubes: [{ pts: arc(1.62, 0, Math.PI * 2, 0.3, 36), c: c[2], r: 0.006, closed: true }],
    markers: [{ c: c[2], r: 0.05, path: arc(1.62, 0, Math.PI * 2, 0.3, 30), speed: 0.16, closed: true }],
  }), [c])
  return (
    <group rotation={[tilt, 0, 0]}>
      <group rotation={[Math.PI / 2, 0, 0]}><Ring r={1.62} color={c[2]} opacity={0.4} /><Ring r={1.9} color={c[1]} opacity={0.25} /></group>
      {Array.from({ length: n }, (_, i) => {
        const a = (i / n) * Math.PI * 2
        return <mesh key={i} ref={el => { refs.current[i] = el }} position={cyl(a, 1.77, 0)} rotation={[0, Math.PI / 2 - a, 0]}>
          <boxGeometry args={[0.06, 0.62, 0.05]} />
          <meshBasicMaterial color={i % 3 === 0 ? c[2] : c[0]} transparent opacity={0.85} />
        </mesh>
      })}
      <Frame spin={speed} reduced={reduced}><Field spec={spec} reduced={reduced} /></Frame>
    </group>
  )
}

/** Churn: a funnel of rings where departing customers slip away while the rest are retained. */
export function Funnel({ c, speed, tilt, reduced }: MotifProps) {
  const spec = useMemo<FieldSpec>(() => {
    const s: FieldSpec = { tubes: [], markers: [], dots: [] }
    const rings = [1.86, 1.66, 1.46, 1.26]
    rings.forEach((r, k) => { const y = 0.72 - k * 0.34; s.tubes!.push({ pts: arc(r, 0, Math.PI * 2, y, 40), c: k === 3 ? c[2] : c[k % 2], r: k === 3 ? 0.014 : 0.009, closed: true }) })
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2, r = 1.86 - (i % 4) * 0.2, y = 0.72 - (i % 4) * 0.34; s.dots!.push({ p: cyl(a, r, y), c: i % 3 === 0 ? c[2] : c[1], r: 0.04 }) }
    s.markers!.push({ c: c[2], r: 0.055, path: [cyl(0.3, 1.86, 0.72), cyl(0.5, 1.66, 0.38), cyl(0.3, 1.46, 0.04), cyl(0, 1.26, -0.3)], speed: 0.24, closed: true }, { c: c[1], r: 0.045, path: [cyl(-0.6, 1.86, 0.72), cyl(-0.9, 2.0, 0.95), cyl(-1.2, 2.2, 1.1)], speed: 0.16, phase: 0.2, closed: true })
    return s
  }, [c])
  return <Spinner spin={speed} reduced={reduced} rotation={[tilt, 0, 0]}><Field spec={spec} reduced={reduced} /></Spinner>
}

/* ------------------------------------------------------------------ FMCG demand & predictive maintenance */

/**
 * FMCG demand intelligence and replenishment: a demand signal (weekly rhythm with promotion
 * spikes) runs across the upper limb, parcels stream left to right along two wavy supply lanes
 * across the front of the world, and three depots stack and drain their crates in a reorder
 * cycle. The composition is front-facing (no orbit ring) and all moving parts are instanced,
 * so the whole motif costs four draw calls; reduced motion freezes it at a composed still.
 */
export function Supply({ c, count, speed, tilt, reduced }: MotifProps) {
  const crates = useRef<THREE.InstancedMesh>(null)
  const parcels = useRef<THREE.InstancedMesh>(null)
  const bars = useRef<THREE.InstancedMesh>(null)
  const dummy = useMemo(() => new THREE.Object3D(), [])
  const nParcels = Math.max(12, Math.min(26, count))
  const nBars = 32
  const DEPOT_X = [-1.18, 0, 1.18]
  const MAX_STACK = 7
  const BASE_Y = -1.06
  const STEP = 0.088
  const crateGeo = useDisposable(() => new THREE.BoxGeometry(0.15, 0.08, 0.15), [])
  const parcelGeo = useDisposable(() => new THREE.BoxGeometry(0.085, 0.055, 0.085), [])
  const barGeo = useDisposable(() => new THREE.BoxGeometry(0.034, 1, 0.034), [])
  const crateMat = useDisposable(() => new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.94 }), [])
  const parcelMat = useDisposable(() => new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.92 }), [])
  const barMat = useDisposable(() => new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.78, depthWrite: false, blending: THREE.AdditiveBlending }), [])
  // Two open, undulating supply lanes crossing the front of the world from left to right.
  const lanes = useMemo(() => [0, 1].map(k => new THREE.CatmullRomCurve3(
    Array.from({ length: 28 }, (_, i) => {
      const x = -1.95 + (3.9 * i) / 27
      return new THREE.Vector3(x, -0.3 - k * 0.2 + Math.sin(x * 2.6 + k * 1.4) * 0.09, 0.95 + k * 0.12 + Math.cos(x * 1.15 + k) * 0.16)
    }), false, 'catmullrom', 0.5,
  )), [])
  const place = useCallback((t: number) => {
    const cm = crates.current
    if (cm) {
      DEPOT_X.forEach((x, i) => {
        // Sawtooth stock cycle: steady depletion toward the reorder point, then a fast replenishment.
        const ph = (((t * (0.1 + speed) + i * 0.37) % 1) + 1) % 1
        const stock = ph < 0.72 ? 1 - (ph / 0.72) * 0.82 : 0.18 + ((ph - 0.72) / 0.28) * 0.82
        const shown = Math.max(1, Math.round(stock * MAX_STACK))
        for (let k = 0; k < MAX_STACK; k++) {
          dummy.position.set(x + 0.022 * (k % 2) - 0.011, BASE_Y + k * STEP, 0.74 + 0.014 * (k % 2))
          dummy.rotation.set(0, 0.22 * (k % 2) * (i % 2 ? -1 : 1), 0)
          dummy.scale.setScalar(k < shown ? 1 : 0)
          dummy.updateMatrix()
          cm.setMatrixAt(i * MAX_STACK + k, dummy.matrix)
        }
      })
      cm.instanceMatrix.needsUpdate = true
    }
    const pm = parcels.current
    if (pm) {
      for (let i = 0; i < nParcels; i++) {
        const lane = i % 2
        const u = (((t * (0.05 + speed * 0.9) + i / nParcels) % 1) + 1) % 1
        lanes[lane].getPointAt(u, dummy.position)
        dummy.rotation.set(0, u * 9 + lane, 0.18)
        dummy.scale.setScalar(1)
        dummy.updateMatrix()
        pm.setMatrixAt(i, dummy.matrix)
      }
      pm.instanceMatrix.needsUpdate = true
    }
    const bm = bars.current
    if (bm) {
      for (let i = 0; i < nBars; i++) {
        const a = -0.95 + (1.9 * i) / (nBars - 1)
        const ripple = 0.5 + 0.5 * Math.sin(a * 9 + t * 1.6)
        const weekly = 0.55 + 0.45 * Math.sin(t * 1.05 - a * 3.1)
        const promo = Math.pow(Math.max(0, Math.sin(t * 0.33 + i * 0.72)), 8)
        const h = 0.07 + 0.24 * ripple * weekly + 0.3 * promo
        const r = 1.5
        dummy.position.set(Math.sin(a) * r, 0.5 + h / 2, Math.cos(a) * r)
        dummy.rotation.set(0, a, 0)
        dummy.scale.set(1, h, 1)
        dummy.updateMatrix()
        bm.setMatrixAt(i, dummy.matrix)
      }
      bm.instanceMatrix.needsUpdate = true
    }
  }, [dummy, lanes, nParcels, speed])
  useLayoutEffect(() => {
    const col = new THREE.Color()
    const cm = crates.current
    if (cm) { for (let i = 0; i < DEPOT_X.length * MAX_STACK; i++) { col.set(i % MAX_STACK === MAX_STACK - 1 ? c[1] : c[0]); cm.setColorAt(i, col) } if (cm.instanceColor) cm.instanceColor.needsUpdate = true }
    const pm = parcels.current
    if (pm) { for (let i = 0; i < nParcels; i++) { col.set(i % 2 ? c[1] : c[2]); pm.setColorAt(i, col) } if (pm.instanceColor) pm.instanceColor.needsUpdate = true }
    const bm = bars.current
    if (bm) { for (let i = 0; i < nBars; i++) { col.set(i % 6 === 5 ? c[0] : c[1]); bm.setColorAt(i, col) } if (bm.instanceColor) bm.instanceColor.needsUpdate = true }
    place(0)
  }, [c, nParcels, place])
  useFrame(({ clock }) => { if (!reduced) place(clock.elapsedTime) })
  const spec = useMemo<FieldSpec>(() => {
    const s: FieldSpec = { tubes: [], dots: [] }
    lanes.forEach((curve, k) => s.tubes!.push({ pts: curve.getPoints(48).map(p => [p.x, p.y, p.z] as V3), c: k ? c[0] : c[1], r: 0.0045 }))
    // Reorder-point tick and floor pad for each depot.
    DEPOT_X.forEach(x => {
      s.dots!.push({ p: [x + 0.15, BASE_Y + 2 * STEP, 0.74], c: c[2], r: 0.024 }, { p: [x, BASE_Y - 0.06, 0.74], c: c[2], r: 0.028 })
    })
    return s
  }, [c, lanes])
  return (
    <group rotation={[tilt, 0, 0]}>
      <Field spec={spec} reduced={reduced} />
      <instancedMesh ref={crates} args={[crateGeo, crateMat, DEPOT_X.length * MAX_STACK]} frustumCulled={false} />
      <instancedMesh ref={parcels} args={[parcelGeo, parcelMat, nParcels]} frustumCulled={false} />
      <instancedMesh ref={bars} args={[barGeo, barMat, nBars]} frustumCulled={false} />
    </group>
  )
}

/**
 * Predictive maintenance intelligence: a two-stage bladed turbine rotor (rim, hub, pitched blades)
 * turns beside the world, a vibration trace runs along the lower limb and a degradation curve
 * climbs toward the dashed failure threshold on the right. The rotor spins about its own axis
 * like real machinery; nothing here is an orbit ring.
 */
export function Turbine({ c, count, speed, tilt, reduced }: MotifProps) {
  const n = Math.max(10, Math.min(18, count))
  const rotorA = useRef<THREE.Group>(null)
  const rotorB = useRef<THREE.Group>(null)
  const bladeGeo = useDisposable(() => new THREE.BoxGeometry(0.4, 0.022, 0.08), [])
  const hubGeo = useDisposable(() => new THREE.CylinderGeometry(0.085, 0.1, 0.22, 20), [])
  const rimGeo = useDisposable(() => new THREE.TorusGeometry(0.52, 0.012, 6, 72), [])
  const rimBGeo = useDisposable(() => new THREE.TorusGeometry(0.39, 0.01, 6, 56), [])
  const matA = useDisposable(() => new THREE.MeshBasicMaterial({ color: c[1], transparent: true, opacity: 0.88, depthWrite: false }), [c])
  const matB = useDisposable(() => new THREE.MeshBasicMaterial({ color: c[0], transparent: true, opacity: 0.9, depthWrite: false }), [c])
  const matHub = useDisposable(() => new THREE.MeshBasicMaterial({ color: c[2], transparent: true, opacity: 0.8, depthWrite: false }), [c])
  useLayoutEffect(() => {
    if (rotorA.current) rotorA.current.rotation.z = 0.3
    if (rotorB.current) rotorB.current.rotation.z = -0.2
  }, [])
  useFrame(({ clock }) => {
    if (reduced) return
    const t = clock.elapsedTime
    if (rotorA.current) rotorA.current.rotation.z = 0.3 + t * (0.9 + speed * 6)
    if (rotorB.current) rotorB.current.rotation.z = -0.2 - t * (0.7 + speed * 4.4)
  })
  const spec = useMemo<FieldSpec>(() => {
    const s: FieldSpec = { lines: [], lcols: [], tubes: [], dots: [], markers: [] }
    // Vibration trace along the lower limb: a high-frequency ripple riding a slow envelope.
    let prev: V3 | null = null
    for (let i = 0; i < 78; i++) {
      const x = -1.35 + (2.7 * i) / 77
      const env = 0.55 + 0.45 * Math.sin(x * 2.2 + 0.6)
      const p: V3 = [x, -1.08 + Math.sin(x * 20 + 1.2) * 0.055 * env, 0.84 + Math.cos(x * 0.8) * 0.2]
      if (prev) { pushLine(s.lines!, prev, p); pushColor(s.lcols!, i % 3 === 0 ? c[1] : c[2]); pushColor(s.lcols!, i % 3 === 0 ? c[1] : c[2]) }
      prev = p
    }
    // Degradation curve rising toward the dashed failure threshold on the right.
    const curve: V3[] = Array.from({ length: 40 }, (_, i) => {
      const u = i / 39
      return [0.46 + u * 1.04, -0.9 + 1.5 * Math.pow(u, 2.6), 1.05]
    })
    s.tubes!.push({ pts: curve, c: c[0], r: 0.013 })
    for (let i = 0; i < 15; i++) s.dots!.push({ p: [0.42 + (i / 14) * 1.2, 0.3, 1.05], c: i === 14 ? c[0] : c[2], r: i === 14 ? 0.045 : 0.022 })
    s.markers!.push({ c: c[2], r: 0.05, path: curve, speed: 0.16, closed: false }, { c: c[2], r: 0.04, path: Array.from({ length: 30 }, (_, i) => { const x = -1.35 + (2.7 * i) / 29; return [x, -1.08, 0.84 + Math.cos(x * 0.8) * 0.2] as V3 }), speed: 0.22, closed: false })
    return s
  }, [c])
  const blade = (i: number, total: number, radius: number, mat: THREE.Material, pitch: number) => {
    const a = (i / total) * Math.PI * 2
    return (
      <group key={i} rotation={[0, 0, a]}>
        <mesh geometry={bladeGeo} material={mat} position={[radius, 0, 0]} rotation={[pitch, 0, 0]} frustumCulled={false} />
      </group>
    )
  }
  return (
    <group rotation={[tilt, 0, 0]}>
      {/* two-stage turbine rotor: front stage (steel) and rear stage (warm) counter-rotate */}
      <group position={[-1.02, 0.86, 0.5]} rotation={[0.28, -0.42, 0.12]}>
        <group ref={rotorA}>
          <mesh geometry={rimGeo} material={matA} frustumCulled={false} />
          {Array.from({ length: n }, (_, i) => blade(i, n, 0.32, matA, 0.62))}
        </group>
        <group ref={rotorB} position={[0, 0, -0.14]}>
          <mesh geometry={rimBGeo} material={matB} frustumCulled={false} />
          {Array.from({ length: Math.max(8, n - 3) }, (_, i) => blade(i, Math.max(8, n - 3), 0.24, matB, -0.56))}
        </group>
        <mesh geometry={hubGeo} material={matHub} rotation={[Math.PI / 2, 0, 0]} position={[0, 0, -0.05]} frustumCulled={false} />
      </group>
      <Field spec={spec} reduced={reduced} />
    </group>
  )
}

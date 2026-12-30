import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { Field, Frame, Ring, Spinner, arc, cyl, dotSprite, hashString, pushColor, pushLine, rng, shellPoint, type FieldSpec, type MotifProps, type V3 } from './kit'

/* ------------------------------------------------------------------ distributions */

const bell = (a: number, mu: number, sig: number) => Math.exp(-((a - mu) * (a - mu)) / (2 * sig * sig))
const band = (a: number, r: number, y: number): V3 => cyl(a, r, y)

/** Naive Bayes / probability / statistics / Monte-Carlo: distribution curves wrapped around the world. */
export function Curves({ c, count, speed, tilt, variant, reduced }: MotifProps) {
  const spec = useMemo<FieldSpec>(() => {
    const s: FieldSpec = { pts: [], pcols: [], lines: [], lcols: [], tubes: [], dots: [], markers: [] }
    const R = 1.64, base = -0.62, amp = 0.86
    const addCurve = (mu: number, sig: number, color: string) => {
      const pts: V3[] = []
      for (let i = 0; i < 52; i++) { const a = -2.25 + (4.5 * i) / 51; pts.push(band(a, R, base + amp * bell(a, mu, sig))) }
      s.tubes!.push({ pts, c: color, r: 0.011 })
    }
    const rand = rng(hashString('curves' + variant + count))
    if (variant === 3) {
      // Monte Carlo simulation: samples rain into a band of bins under the true density.
      addCurve(0, 0.62, c[0])
      addCurve(0, 0.36, c[2])
      const n = Math.max(18, count)
      for (let i = 0; i < n; i++) { const a = (rand() - 0.5) * 3.5, y = base + 0.05 + rand() * 0.5; s.pts!.push(...band(a, R - 0.04, y)); pushColor(s.pcols!, Math.abs(a) < 0.62 ? c[2] : c[1]) }
      for (let i = 0; i < 8; i++) { const a = -1.65 + i * 0.47; pushLine(s.lines!, band(a, R, base), band(a, R, base + 0.07)); pushColor(s.lcols!, c[1]); pushColor(s.lcols!, c[1]) }
      s.markers!.push({ c: c[2], r: 0.05, path: arc(R, -1.8, 1.8, base + 0.06, 20), speed: 0.14, closed: true })
      return s
    }
    if (variant === 2) {
      // Statistics: histogram of samples with a fitted bell and a mean marker.
      const bars = 11
      for (let i = 0; i < bars; i++) {
        const a = -1.9 + (3.8 * i) / (bars - 1), h = 0.16 + 0.62 * bell(a, 0.15, 0.62) * (0.8 + rand() * 0.35)
        s.pts!.push(...band(a, R, base + h)); s.pts!.push(...band(a, R, base + 0.01))
        pushColor(s.pcols!, c[0]); pushColor(s.pcols!, c[1])
        pushLine(s.lines!, band(a, R, base), band(a, R, base + h)); pushColor(s.lcols!, c[1]); pushColor(s.lcols!, c[1])
      }
      addCurve(0.15, 0.55, c[2])
      s.dots!.push({ p: band(0.15, R, base), c: c[2], r: 0.055 })
      s.markers!.push({ c: c[2], r: 0.05, path: arc(R, -2.1, 2.1, base + 0.02, 20), speed: 0.09 })
    } else {
      const muA = variant === 1 ? -0.75 : -0.52, muB = variant === 1 ? 0.75 : 0.52
      addCurve(muA, variant === 1 ? 0.34 : 0.42, c[0])
      addCurve(muB, variant === 1 ? 0.34 : 0.42, c[1])
      if (variant === 1) addCurve(0, 0.78, c[2])
      // Sample dots under each class curve.
      const n = Math.max(10, count)
      for (let i = 0; i < n; i++) {
        const a = muA + (rand() - 0.5) * 1.5, y = base + amp * bell(a, muA, 0.42) * rand() * 0.9
        s.pts!.push(...band(a, R - 0.03, y)); pushColor(s.pcols!, i % 2 ? c[0] : c[1])
      }
      // Decision boundary where the two posteriors cross.
      const boundary = band(0, R + 0.03, base - 0.08)
      s.tubes!.push({ pts: [band(0, R + 0.03, base - 0.1), boundary, band(0, R + 0.03, base + 0.9)], c: c[2], r: 0.009 })
      s.markers!.push({ c: c[2], r: 0.05, path: arc(R, muA, muB, base + amp * bell(muA, muA, 0.42) * 0.55, 18), speed: 0.16, closed: true })
    }
    return s
  }, [c, count, variant])
  return <Spinner spin={speed} reduced={reduced} rotation={[tilt, 0, 0]}><Field spec={spec} reduced={reduced} /></Spinner>
}

/** Bayes' theorem: two overlapping hypotheses whose weights trade as evidence arrives. */
export function Bayes({ c, speed, tilt, reduced }: MotifProps) {
  const spec = useMemo<FieldSpec>(() => {
    const s: FieldSpec = { pts: [], pcols: [], lines: [], lcols: [], tubes: [], dots: [], markers: [] }
    s.tubes!.push({ pts: arc(1.55, 0, Math.PI * 2, 0.32, 40), c: c[0], r: 0.014, closed: true })
    s.tubes!.push({ pts: arc(1.55, 0, Math.PI * 2, -0.32, 40), c: c[1], r: 0.014, closed: true })
    // Prior / posterior bars on opposite meridians.
    for (const side of [0, Math.PI]) {
      for (let i = 0; i < 5; i++) {
        const a = side - 0.32 + i * 0.16, h = (side === 0 ? 0.35 + 0.1 * i : 0.75 - 0.1 * i)
        pushLine(s.lines!, cyl(a, 1.86, -0.5), cyl(a, 1.86, -0.5 + h)); pushColor(s.lcols!, i < 3 ? c[0] : c[1]); pushColor(s.lcols!, i < 3 ? c[0] : c[1])
      }
    }
    for (let i = 0; i < 14; i++) {
      const a = -1.2 + i * 0.185, y = Math.sin(i * 2.1) * 0.2
      s.pts!.push(...cyl(a, 1.7, y + 0.32)); pushColor(s.pcols!, i % 2 ? c[0] : c[1])
    }
    s.markers!.push({ c: c[2], r: 0.055, path: [cyl(-0.6, 1.72, 0.32), cyl(0, 1.86, 0.55), cyl(0.6, 1.72, 0.32), cyl(0, 1.86, 0.05)], speed: 0.1, closed: true })
    return s
  }, [c])
  return <Spinner spin={speed} reduced={reduced} rotation={[tilt, 0, 0]}><Field spec={spec} reduced={reduced} /></Spinner>
}

/** Logistic regression and threshold tuning: an S-curve wrapped around the limb with a moving cut-off. */
export function Sigmoid({ c, speed, tilt, variant, reduced }: MotifProps) {
  const spec = useMemo<FieldSpec>(() => {
    const s: FieldSpec = { pts: [], pcols: [], lines: [], lcols: [], tubes: [], dots: [], markers: [] }
    const R = 1.64
    const curve: V3[] = []
    for (let i = 0; i < 56; i++) { const a = -2.2 + (4.4 * i) / 55; curve.push(cyl(a, R, 0.92 * Math.tanh(1.5 * a) - 0.02)) }
    s.tubes!.push({ pts: curve, c: c[0], r: 0.012 })
    const rand = rng(hashString('sigmoid' + variant))
    for (let i = 0; i < 14; i++) {
      const a = (rand() - 0.5) * 3.8, upper = a > 0, y = upper ? 0.62 + rand() * 0.28 : -0.66 - rand() * 0.28
      s.pts!.push(...cyl(a, R - 0.04, y)); pushColor(s.pcols!, upper ? c[0] : c[1])
    }
    // Threshold meridian at the decision boundary.
    const cut = variant === 1 ? 0.35 : 0
    s.tubes!.push({ pts: [cyl(cut, R + 0.05, -0.9), cyl(cut, R + 0.05, 0), cyl(cut, R + 0.05, 0.9)], c: c[2], r: 0.009 })
    const sweep = variant === 1
      ? Array.from({ length: 30 }, (_, i) => cyl(-1.3 + (2.6 * i) / 29, R + 0.05, 0.92 * Math.tanh(1.5 * (-1.3 + (2.6 * i) / 29))))
      : curve
    s.markers!.push({ c: c[2], r: 0.055, path: sweep, speed: variant === 1 ? 0.2 : 0.12, closed: variant !== 1 })
    return s
  }, [c, variant])
  return <Spinner spin={speed} reduced={reduced} rotation={[tilt, 0, 0]}><Field spec={spec} reduced={reduced} /></Spinner>
}

/** Linear regression: a scatter belt with a fitted line and pulsing residual stems. */
export function Regression({ c, count, speed, tilt, variant, reduced }: MotifProps) {
  const spec = useMemo<FieldSpec>(() => {
    const s: FieldSpec = { pts: [], pcols: [], lines: [], lcols: [], tubes: [], dots: [], markers: [] }
    const R = 1.6, n = Math.max(10, count)
    const rand = rng(hashString('regression' + variant + n))
    const fit = (a: number) => 0.4 * a + 0.02
    for (let i = 0; i < n; i++) {
      const a = -1.95 + (3.9 * i) / (n - 1) + (rand() - 0.5) * 0.1
      const y = fit(a) + (rand() - 0.5) * 0.42, rr = R + 0.04 + rand() * 0.12
      s.pts!.push(...cyl(a, rr, y)); pushColor(s.pcols!, i % 3 === 0 ? c[2] : c[0])
      pushLine(s.lines!, cyl(a, rr, y), cyl(a, R + 0.02, fit(a))); pushColor(s.lcols!, c[1]); pushColor(s.lcols!, c[1])
    }
    const line = Array.from({ length: 30 }, (_, i) => { const a = -2.05 + (4.1 * i) / 29; return cyl(a, R + 0.02, fit(a)) })
    s.tubes!.push({ pts: line, c: c[0], r: 0.012 })
    if (variant === 1) {
      const alt = Array.from({ length: 30 }, (_, i) => { const a = -2.05 + (4.1 * i) / 29; return cyl(a, R + 0.09, 0.3 * a + 0.16) })
      s.tubes!.push({ pts: alt, c: c[2], r: 0.007 })
      s.markers!.push({ c: c[2], r: 0.045, path: alt, speed: 0.14, closed: false })
    }
    s.markers!.push({ c: c[2], r: 0.055, path: line, speed: 0.1, closed: false })
    return s
  }, [c, count, variant])
  return <Spinner spin={speed} reduced={reduced} rotation={[tilt, 0, 0]}><Field spec={spec} reduced={reduced} /></Spinner>
}

/** Support vector machine: two classes held apart by a maximum-margin street. */
export function Margin({ c, count, speed, tilt, reduced }: MotifProps) {
  const spec = useMemo<FieldSpec>(() => {
    const s: FieldSpec = { pts: [], pcols: [], lines: [], lcols: [], tubes: [], dots: [], markers: [] }
    const R = 1.62, n = Math.max(12, count), front = Math.PI / 2
    const rand = rng(hashString('margin' + n))
    for (let i = 0; i < n; i++) {
      // Two classes either side of a maximum-margin street that faces the viewer.
      const side = i % 2 === 0, a = front + (side ? 1 : -1) * (0.44 + rand() * 1.15), y = (side ? 1 : -1) * (0.18 + rand() * 0.55)
      s.pts!.push(...cyl(a, R + 0.06 + rand() * 0.16, y)); pushColor(s.pcols!, side ? c[0] : c[1])
    }
    // Street: three meridians (two margin walls and the separator).
    s.tubes!.push({ pts: [cyl(front, R + 0.02, -0.95), cyl(front, R + 0.02, 0), cyl(front, R + 0.02, 0.95)], c: c[2], r: 0.011 })
    for (const off of [-0.26, 0.26]) s.tubes!.push({ pts: [cyl(front + off, R + 0.04, -0.95), cyl(front + off, R + 0.04, 0), cyl(front + off, R + 0.04, 0.95)], c: c[0], r: 0.006 })
    s.dots!.push({ p: cyl(front - 0.26, R + 0.06, 0.3), c: c[2], r: 0.06 }, { p: cyl(front + 0.26, R + 0.06, -0.28), c: c[2], r: 0.06 })
    s.markers!.push({ c: c[2], r: 0.05, path: [cyl(front - 0.26, R + 0.06, 0.3), cyl(front + 0.26, R + 0.06, -0.28)], speed: 0.22, closed: true })
    return s
  }, [c, count])
  return <Spinner spin={speed} reduced={reduced} rotation={[tilt, 0, 0]}><Field spec={spec} reduced={reduced} /></Spinner>
}

/* ------------------------------------------------------------------ clustering & projections */

/** k-Means / clustering / segmentation / outliers: groups, centroids and the world that refuses to join. */
export function Clusters({ c, count, speed, tilt, variant, reduced }: MotifProps) {
  const palette = [c[0], c[1], c[2]]
  const spec = useMemo<FieldSpec>(() => {
    const s: FieldSpec = { pts: [], pcols: [], lines: [], lcols: [], tubes: [], dots: [], markers: [] }
    const rand = rng(hashString('clusters' + variant + count))
    if (variant === 1) {
      // Customer segmentation: a mosaic of coloured segments with clear gaps.
      const segs = 5
      for (let k = 0; k < segs; k++) {
        const a0 = (k / segs) * Math.PI * 2 + 0.08, a1 = ((k + 1) / segs) * Math.PI * 2 - 0.08, y = (k % 2 ? 0.16 : -0.16)
        s.tubes!.push({ pts: arc(1.62 + (k % 3) * 0.09, a0, a1, y, 20), c: palette[k % 3], r: 0.03 })
        for (let i = 0; i < 4; i++) { const a = a0 + ((a1 - a0) * (i + 0.5)) / 4; s.pts!.push(...cyl(a, 1.85, y * 0.4)); pushColor(s.pcols!, palette[(k + i) % 3]) }
      }
      s.markers!.push({ c: c[2], r: 0.05, path: arc(1.72, 0, Math.PI * 2, 0, 36), speed: 0.07, closed: true })
      return s
    }
    if (variant === 3) {
      // Outliers: a tight, well-behaved population and one distant glow.
      const n = Math.max(22, count)
      for (let i = 0; i < n; i++) {
        const a = -1.25 + rand() * 2.5, y = (rand() - 0.5) * 0.55
        s.pts!.push(...cyl(a, 1.58 + rand() * 0.12, y)); pushColor(s.pcols!, i % 4 === 0 ? c[1] : c[0])
      }
      s.tubes!.push({ pts: arc(1.62, -1.3, 1.3, 0, 24), c: c[1], r: 0.008 })
      const far: V3 = [1.55, 0.78, 0.72]
      s.dots!.push({ p: far, c: c[2], r: 0.085 })
      s.tubes!.push({ pts: [cyl(0.9, 1.62, 0.2), [1.5, 0.55, 0.55], far], c: c[2], r: 0.005 })
      s.markers!.push({ c: c[2], r: 0.04, path: [cyl(0.9, 1.62, 0.2), [1.5, 0.55, 0.55], far], speed: 0.25, closed: true })
      return s
    }
    const K = 3, n = Math.max(18, count)
    const centres = variant === 2
      ? [[-0.9, 0.55, 0.75], [0.75, -0.5, 0.8], [0.15, 0.2, -1.25]] as V3[]
      : [band(0.2, 1.62, 0.38), band(2.29, 1.68, -0.5), band(-1.89, 1.6, 0.62)]
    for (let k = 0; k < K; k++) {
      const cen = centres[k]
      s.dots!.push({ p: cen, c: palette[k], r: variant === 2 ? 0.065 : 0.085 })
      for (let i = 0; i < Math.ceil(n / K); i++) {
        const p: V3 = variant === 2
          ? [cen[0] + (rand() - 0.5) * 0.55, cen[1] + (rand() - 0.5) * 0.55, cen[2] + (rand() - 0.5) * 0.45]
          : band(Math.atan2(cen[2], cen[0]) + (rand() - 0.5) * 0.5, 1.6 + (rand() - 0.5) * 0.3, cen[1] + (rand() - 0.5) * 0.62)
        s.pts!.push(...p); pushColor(s.pcols!, palette[k])
        if (i < (variant === 2 ? 3 : 4)) { pushLine(s.lines!, cen, p); pushColor(s.lcols!, palette[k]); pushColor(s.lcols!, palette[k]) }
      }
    }
    s.markers!.push({ c: c[2], r: 0.05, path: centres, speed: 0.12, closed: true })
    return s
  }, [c, count, variant])
  return <Spinner spin={speed} reduced={reduced} rotation={[tilt, 0, 0]}><Field spec={spec} reduced={reduced} /></Spinner>
}

/** PCA / eigen / dimensionality reduction: ellipses, principal axes and the cloud that collapses into them. */
export function Eigen({ c, count, speed, tilt, variant, reduced }: MotifProps) {
  const flatten = useRef<THREE.Group>(null)
  const cloud = useMemo(() => {
    const rand = rng(hashString('eigen' + variant + count)), n = Math.max(26, count)
    const pos: number[] = [], cols: number[] = []
    for (let i = 0; i < n; i++) {
      const p = shellPoint(rand, 1.66 + rand() * 0.12)
      pos.push(...p); pushColor(cols, i % 3 === 0 ? c[2] : i % 3 === 1 ? c[0] : c[1])
    }
    return { pos, cols }
  }, [c, count, variant])
  useFrame(({ clock }) => {
    if (!flatten.current) return
    const k = reduced ? 0.62 : 0.62 + 0.38 * Math.cos(clock.elapsedTime * 0.35 + variant)
    flatten.current.scale.set(1, k, 1)
  })
  const spec = useMemo<FieldSpec>(() => {
    const s: FieldSpec = { pts: [], pcols: [], lines: [], lcols: [], tubes: [], dots: [], markers: [] }
    const ellipse = (a: number, b: number, rot: number) => Array.from({ length: 48 }, (_, i) => {
      const t = (i / 48) * Math.PI * 2, x = Math.cos(t) * a, y = Math.sin(t) * b
      return [x * Math.cos(rot) - y * Math.sin(rot), x * Math.sin(rot) + y * Math.cos(rot), 0] as V3
    })
    if (variant === 1) {
      s.tubes!.push({ pts: ellipse(1.86, 0.48, 0.1), c: c[0], r: 0.012, closed: true })
      s.tubes!.push({ pts: ellipse(1.5, 0.98, 0.55), c: c[1], r: 0.009, closed: true })
      s.dots!.push({ p: [1.86 * Math.cos(0.1), 1.86 * Math.sin(0.1), 0], c: c[2], r: 0.06 }, { p: [0, 1.5, 0], c: c[2], r: 0.045 })
      s.markers!.push({ c: c[2], r: 0.045, path: ellipse(1.5, 0.98, 0.55), speed: 0.09, closed: true })
    } else if (variant === 2 || variant === 3) {
      s.tubes!.push({ pts: ellipse(1.78, 1.78, 0), c: c[0], r: 0.008, closed: true })
      s.tubes!.push({ pts: ellipse(1.78, 0.3, 0), c: c[2], r: 0.006, closed: true })
      s.dots!.push({ p: [1.78, 0, 0], c: c[2], r: 0.055 }, { p: [-1.78, 0, 0], c: c[2], r: 0.055 })
      s.markers!.push({ c: c[2], r: 0.045, path: ellipse(1.78, 0.3, 0), speed: 0.09, closed: true })
    } else {
      // PCA: a data cloud, its residuals onto the first principal axis, and the variance ellipse it defines.
      const rot = 0.24, ca = Math.cos(rot), sa = Math.sin(rot), a = 1.86, b = 1.16
      const plane = (u: number, v: number): V3 => [u * ca - v * sa, 0, u * sa + v * ca]
      const rim = (n: number, scale = 1) => Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; return plane(Math.cos(t) * a * scale, Math.sin(t) * b * scale) })
      s.tubes!.push({ pts: rim(64), c: c[0], r: 0.012, closed: true })
      s.tubes!.push({ pts: [plane(-a, 0), plane(a, 0)], c: c[2], r: 0.008 })
      s.tubes!.push({ pts: [plane(0, -b), plane(0, b)], c: c[1], r: 0.006 })
      const rand = rng(hashString('pca' + count)), n = Math.max(20, count)
      for (let i = 0; i < n; i++) {
        let u = (rand() - 0.5) * 3.5, v = (rand() - 0.5) * 0.95
        const r = Math.hypot(u, v)
        if (r < 1.22) { const k = 1.22 / Math.max(r, 0.001); u *= k; v *= k }
        const p = plane(u, v), q = plane(u, 0)
        s.pts!.push(...p); pushColor(s.pcols!, v >= 0 ? c[0] : c[1])
        pushLine(s.lines!, p, q); pushColor(s.lcols!, c[1]); pushColor(s.lcols!, c[1])
      }
      s.dots!.push({ p: plane(a, 0), c: c[2], r: 0.06 })
      s.markers!.push({ c: c[2], r: 0.05, path: rim(40), speed: 0.09, closed: true })
    }
    return s
  }, [c, count, variant])
  if (variant === 2 || variant === 3) {
    return (
      <group rotation={[tilt, 0, 0]}>
        <group ref={flatten}>
          <points frustumCulled={false}>
            <bufferGeometry>
              <bufferAttribute attach="attributes-position" args={[new Float32Array(cloud.pos), 3]} />
              <bufferAttribute attach="attributes-color" args={[new Float32Array(cloud.cols), 3]} />
            </bufferGeometry>
            <pointsMaterial size={0.17} map={dotSprite()} vertexColors transparent opacity={0.85} depthWrite={false} sizeAttenuation blending={THREE.AdditiveBlending} />
          </points>
        </group>
        <Field spec={spec} reduced={reduced} />
      </group>
    )
  }
  return <Spinner spin={speed} reduced={reduced} rotation={[tilt, 0, 0]}><Field spec={spec} reduced={reduced} /></Spinner>
}

/** Manifold learning: a rolled Swiss roll of points that turns to reveal its intrinsic structure. */
export function Manifold({ c, count, speed, tilt, reduced }: MotifProps) {
  const spec = useMemo<FieldSpec>(() => {
    const s: FieldSpec = { pts: [], pcols: [], tubes: [] }
    const rand = rng(hashString('manifold' + count)), n = Math.max(60, count * 2)
    for (let i = 0; i < n; i++) {
      const t = (i / (n - 1)) * Math.PI * 3.05, r = 0.34 + 0.185 * t, y = -0.82 + 0.165 * t
      const jitter = (rand() - 0.5) * 0.12
      s.pts!.push(Math.cos(t) * (r + jitter), y + (rand() - 0.5) * 0.04, Math.sin(t) * (r + jitter))
      pushColor(s.pcols!, i % 5 < 2 ? c[0] : i % 5 < 4 ? c[1] : c[2])
    }
    for (const off of [-0.12, 0.12]) {
      const edge: V3[] = []
      for (let i = 0; i < 40; i++) { const t = (i / 39) * Math.PI * 3.05, r = 0.34 + 0.185 * t + off; edge.push([Math.cos(t) * r, -0.82 + 0.165 * t, Math.sin(t) * r]) }
      s.tubes!.push({ pts: edge, c: off < 0 ? c[1] : c[0], r: 0.006 })
    }
    return s
  }, [c, count])
  return <Spinner spin={speed} reduced={reduced} rotation={[tilt, 0, 0]}><Field spec={spec} reduced={reduced} /></Spinner>
}

/* ------------------------------------------------------------------ surfaces, curves and descent */

/** Calculus, optimisation, losses, overfitting, complexity, initialisation and sensitivity. */
export function Surface({ c, count, speed, tilt, variant, reduced }: MotifProps) {
  const spec = useMemo<FieldSpec>(() => {
    const s: FieldSpec = { pts: [], pcols: [], lines: [], lcols: [], tubes: [], dots: [], markers: [] }
    const rand = rng(hashString('surface' + variant + count))
    const grid = (f: (u: number, v: number) => number, yBase: number, n = 9, span = 1.25) => {
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
        const u = -span + (2 * span * i) / (n - 1), v = -span + (2 * span * j) / (n - 1)
        if (i < n - 1) { const u2 = -span + (2 * span * (i + 1)) / (n - 1); pushLine(s.lines!, [u, yBase + f(u, v), v], [u2, yBase + f(u2, v), v]); pushColor(s.lcols!, c[i % 2]); pushColor(s.lcols!, c[i % 2]) }
        if (j < n - 1) { const v2 = -span + (2 * span * (j + 1)) / (n - 1); pushLine(s.lines!, [u, yBase + f(u, v), v], [u, yBase + f(u, v2), v2]); pushColor(s.lcols!, c[j % 2]); pushColor(s.lcols!, c[j % 2]) }
      }
    }
    if (variant === 0) {
      // Calculus: a curved sheet above the north pole with a tangent plane at one point.
      const f = (u: number, v: number) => 0.26 * Math.sin(u * 1.7) * Math.cos(v * 1.6) + 0.1 * Math.cos(u * 1.2 + v)
      grid(f, 1.42, 9, 1.25)
      s.tubes!.push({ pts: [[-0.5, 1.42 + f(-0.4, 0.3) + 0.02, 0.45], [0.5, 1.42 + f(-0.4, 0.3) + 0.02, 0.45]], c: c[2], r: 0.007 })
      s.tubes!.push({ pts: [[0, 1.42 + f(-0.4, 0.3) + 0.02, -0.1], [0, 1.42 + f(-0.4, 0.3) + 0.02, 0.95]], c: c[2], r: 0.007 })
      s.dots!.push({ p: [-0.4, 1.42 + f(-0.4, 0.3) + 0.04, 0.3], c: c[2], r: 0.055 })
      s.markers!.push({ c: c[2], r: 0.04, path: [[-1.1, 1.42 + f(-1.1, 0) + 0.04, 0], [0, 1.42 + f(0, 0.6) + 0.04, 0.6], [1.1, 1.42 + f(1.1, -0.4) + 0.04, -0.4]], speed: 0.14, closed: true })
      return s
    }
    if (variant === 1 || variant === 4) {
      // Optimisation: the loss bowl itself, drawn as a surface mesh (concentric contours that follow
      // the paraboloid plus radial spokes), with a marker rolling down to the minimum.
      const y0 = 1.12, bowl = (r: number) => y0 + 0.2 * r * r
      for (let k = 0; k < 5; k++) {
        const r = 1.45 - k * 0.3, y = bowl(r)
        s.tubes!.push({ pts: arc(r, 0, Math.PI * 2, y, 44), c: k === 0 ? c[0] : k === 4 ? c[2] : c[1], r: k === 4 ? 0.012 : variant === 4 ? 0.005 : 0.006, closed: true })
      }
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * Math.PI * 2, spoke: V3[] = Array.from({ length: 10 }, (_, i) => { const r = 0.12 + (1.33 * i) / 9; return [Math.cos(a) * r, bowl(r), Math.sin(a) * r] })
        s.tubes!.push({ pts: spoke, c: c[1], r: 0.004 })
      }
      const path: V3[] = Array.from({ length: 48 }, (_, i) => {
        const f = i / 47, t = f * Math.PI * 3.2, r = 1.45 - f * 1.35
        const wob = variant === 4 ? Math.cos(f * Math.PI * 9) * 0.14 * (1 - f * 0.5) : 0
        return [Math.cos(t) * (r + wob), bowl(r) + 0.02, Math.sin(t) * (r + wob)]
      })
      if (variant === 4) {
        s.tubes!.push({ pts: path, c: c[2], r: 0.012 })
        for (let i = 4; i < path.length; i += 6) s.dots!.push({ p: path[i], c: c[0], r: 0.03 })
      }
      s.markers!.push({ c: c[2], r: 0.055, path, speed: variant === 4 ? 0.16 : 0.11, closed: false })
      s.dots!.push({ p: [0, y0 + 0.02, 0], c: c[2], r: 0.055 })
      return s
    }
    if (variant === 2) {
      grid((u, v) => 0.22 * (u * u + v * v) * 0.55, 1.12, 9, 1.25)
      for (let i = 0; i < 10; i++) { const u = (rand() - 0.5) * 2.1, v = (rand() - 0.5) * 2.1; s.pts!.push(u, 1.12 + 0.121 * (u * u + v * v) + 0.06 + rand() * 0.14, v); pushColor(s.pcols!, i % 2 ? c[2] : c[0]) }
      s.markers!.push({ c: c[2], r: 0.05, path: [[-1, 1.12 + 0.121 * 2 + 0.05, 1], [0, 1.17, 0], [1, 1.12 + 0.121 * 2 + 0.05, -1]], speed: 0.1, closed: true })
      return s
    }
    if (variant === 3) {
      // Loss function: a U-shaped valley with the minimum lit.
      const u: V3[] = Array.from({ length: 40 }, (_, i) => { const x = -1.6 + (3.2 * i) / 39; return [x, 1.12 + 0.42 * (x / 1.6) * (x / 1.6) * 1.2, 0] })
      s.tubes!.push({ pts: u, c: c[0], r: 0.012 })
      s.dots!.push({ p: [0, 1.12, 0], c: c[2], r: 0.065 })
      s.markers!.push({ c: c[2], r: 0.05, path: u, speed: 0.16, closed: false })
      return s
    }
    if (variant === 5) {
      // Overfitting: a smooth truth and a wildly wiggly fit chasing noisy samples.
      const smooth: V3[] = Array.from({ length: 36 }, (_, i) => { const a = -2 + (4 * i) / 35; return band(a, 1.64, 0.15 * a) })
      const wiggly: V3[] = Array.from({ length: 60 }, (_, i) => { const a = -2 + (4 * i) / 59; return band(a, 1.68, 0.15 * a + 0.26 * Math.sin(a * 7.5)) })
      s.tubes!.push({ pts: smooth, c: c[1], r: 0.011 })
      s.tubes!.push({ pts: wiggly, c: c[0], r: 0.008 })
      for (let i = 0; i < 16; i++) { const a = -2 + (4 * i) / 15; s.pts!.push(...band(a, 1.66, 0.15 * a + (rand() - 0.5) * 0.5)); pushColor(s.pcols!, i % 2 ? c[2] : c[0]) }
      s.markers!.push({ c: c[2], r: 0.045, path: wiggly, speed: 0.13, closed: false })
      return s
    }
    if (variant === 6) {
      // Complexity: three hypotheses of growing flexibility.
      for (let k = 0; k < 3; k++) {
        const amp = 0.08 + k * 0.16, freq = 1.5 + k * 2.2
        s.tubes!.push({ pts: Array.from({ length: 52 }, (_, i) => { const a = -2.1 + (4.2 * i) / 51; return band(a, 1.62 + k * 0.05, amp * Math.sin(a * freq)) }), c: [c[1], c[0], c[2]][k], r: k === 2 ? 0.008 : 0.011 })
      }
      return s
    }
    if (variant === 7) {
      // Initialisation: scattered starts converge onto the orbit ring.
      const ring = arc(1.66, 0, Math.PI * 2, 0, 40)
      s.tubes!.push({ pts: ring, c: c[2], r: 0.008, closed: true })
      for (let i = 0; i < 8; i++) {
        const start = shellPoint(rand, 1.95, -0.6, 0.9), end = ring[(i * 5) % ring.length]
        s.dots!.push({ p: start, c: c[1], r: 0.03 })
        s.markers!.push({ c: c[0], r: 0.05, path: [start, [start[0] * 0.9 + end[0] * 0.1, start[1] * 0.7 + end[1] * 0.3, start[2] * 0.9 + end[2] * 0.1], end], speed: 0.12 + i * 0.012, phase: i / 8, closed: false })
      }
      return s
    }
    // Sensitivity: a fan of rays from one point, each tip pulsing with its own weight.
    const origin: V3 = [1.35, 0.25, 0]
    for (let i = 0; i < 9; i++) {
      const a = -0.95 + (1.9 * i) / 8, tip: V3 = [Math.cos(a) * 1.95, 0.25 + Math.sin(a) * 1.55, Math.sin(a) * 0.35]
      pushLine(s.lines!, origin, tip); pushColor(s.lcols!, i % 2 ? c[0] : c[1]); pushColor(s.lcols!, i % 2 ? c[0] : c[1])
      s.dots!.push({ p: tip, c: i === 4 ? c[2] : c[0], r: i === 4 ? 0.06 : 0.035 })
    }
    s.dots!.push({ p: origin, c: c[2], r: 0.055 })
    s.markers!.push({ c: c[2], r: 0.04, path: [origin, [1.7, 0.6, 0.2], [1.85, 0.9, 0.3]], speed: 0.22, closed: true })
    return s
  }, [c, count, variant])
  return <Spinner spin={speed} reduced={reduced} rotation={[tilt, 0, 0]}><Field spec={spec} reduced={reduced} /></Spinner>
}

/** Decision boundary / classification: two populations divided by a living contour. */
export function Boundary({ c, count, speed, tilt, variant, reduced }: MotifProps) {
  const spec = useMemo<FieldSpec>(() => {
    const s: FieldSpec = { pts: [], pcols: [], tubes: [], markers: [], dots: [] }
    const rand = rng(hashString('boundary' + variant + count)), n = Math.max(24, count)
    for (let i = 0; i < n; i++) {
      const side = i % 2 === 0, a = (side ? -1 : 1) * (0.28 + rand() * 1.85), y = (rand() - 0.5) * 1.1
      s.pts!.push(...cyl(a, 1.6 + rand() * 0.24, y)); pushColor(s.pcols!, side ? c[0] : c[1])
    }
    const contour = (r: number, yOff: number, wob: number): V3[] => Array.from({ length: 64 }, (_, i) => { const a = (i / 64) * Math.PI * 2; return cyl(a, r + wob * Math.sin(a * 3 + yOff * 4), yOff + wob * 0.8 * Math.sin(a * 4)) })
    s.tubes!.push({ pts: contour(1.62, 0, 0.16), c: c[2], r: 0.012, closed: true })
    if (variant === 1) s.tubes!.push({ pts: contour(1.86, 0.1, 0.12), c: c[0], r: 0.006, closed: true })
    s.markers!.push({ c: c[2], r: 0.05, path: contour(1.62, 0, 0.16), speed: 0.08, closed: true })
    s.dots!.push({ p: cyl(0, 1.62, 0), c: c[2], r: 0.045 })
    return s
  }, [c, count, variant])
  return <Spinner spin={speed} reduced={reduced} rotation={[tilt, 0, 0]}><Field spec={spec} reduced={reduced} /></Spinner>
}

/** Neural network: layered nodes linked by edges, wrapped as an arc around the planet. */
export function Neural({ c, count, speed, tilt, variant, reduced }: MotifProps) {
  const spec = useMemo<FieldSpec>(() => {
    const s: FieldSpec = { pts: [], pcols: [], lines: [], lcols: [], tubes: [], dots: [], markers: [] }
    const layers = 4, angles = [-1.0, -0.34, 0.34, 1.0], sizes = [4, Math.max(4, Math.min(6, count)), Math.max(4, Math.min(6, count)), 3]
    const nodes: V3[][] = angles.map((a, li) => Array.from({ length: sizes[li] }, (_, i) => {
      const y = -0.42 + (0.84 * i) / Math.max(1, sizes[li] - 1)
      return cyl(a, 1.62 + (li % 2) * 0.04, y)
    }))
    nodes.forEach((layer, li) => layer.forEach((p, i) => { s.dots!.push({ p, c: li === 0 ? c[0] : li === layers - 1 ? c[2] : c[1], r: li === 0 || li === layers - 1 ? 0.05 : 0.04 }); s.pts!.push(...p); pushColor(s.pcols!, c[1]) }))
    for (let li = 0; li < layers - 1; li++) for (const a of nodes[li]) for (const b of nodes[li + 1]) {
      pushLine(s.lines!, a, b); pushColor(s.lcols!, c[1]); pushColor(s.lcols!, c[1])
    }
    // Two highlighted signal paths with travelling pulses.
    const path: V3[] = [nodes[0][1], nodes[1][Math.min(2, sizes[1] - 1)], nodes[2][Math.min(1, sizes[2] - 1)], nodes[3][1]]
    s.tubes!.push({ pts: path, c: c[2], r: 0.008 })
    s.markers!.push({ c: c[2], r: 0.05, path, speed: 0.3, closed: true })
    if (variant === 1) {
      // Training: a loss curve around the equator with a marker sliding down it.
      const loss: V3[] = Array.from({ length: 36 }, (_, i) => { const a = 1.3 + (i / 35) * 3.4; return cyl(a, 1.78, 0.55 - 0.62 * (1 - Math.exp(-i / 7)) - 0.25) })
      s.tubes!.push({ pts: loss, c: c[0], r: 0.01 })
      s.markers!.push({ c: c[0], r: 0.05, path: loss, speed: 0.12, closed: false })
    }
    return s
  }, [c, count, variant])
  return <Spinner spin={speed} reduced={reduced} rotation={[tilt, 0, 0]}><Field spec={spec} reduced={reduced} /></Spinner>
}

/** 2D visualisation: a flat coordinate frame with a scatter and trend line floating above the pole. */
export function Scatter2d({ c, count, speed, tilt, reduced }: MotifProps) {
  const spec = useMemo<FieldSpec>(() => {
    const s: FieldSpec = { pts: [], pcols: [], lines: [], lcols: [], tubes: [], markers: [], dots: [] }
    const Y = 1.38, W = 1.25, D = 1.05
    const frame: V3[] = [[-W, Y, -D], [W, Y, -D], [W, Y, D], [-W, Y, D]]
    s.tubes!.push({ pts: frame, c: c[1], r: 0.008, closed: true })
    for (let i = 1; i < 4; i++) { const z = -D + (2 * D * i) / 4; pushLine(s.lines!, [-W, Y, z], [W, Y, z]); pushColor(s.lcols!, c[1]); pushColor(s.lcols!, c[1]) }
    for (let i = 1; i < 4; i++) { const x = -W + (2 * W * i) / 4; pushLine(s.lines!, [x, Y, -D], [x, Y, D]); pushColor(s.lcols!, c[1]); pushColor(s.lcols!, c[1]) }
    const rand = rng(hashString('scatter2d' + count)), n = Math.max(10, count)
    const line: V3[] = []
    for (let i = 0; i < n; i++) {
      const x = -W + rand() * 2 * W, z = (x * 0.45 + (rand() - 0.5) * 1.1) * (D / W) * 0.85
      s.pts!.push(x, Y + 0.04, Math.max(-D, Math.min(D, z))); pushColor(s.pcols!, i % 3 === 0 ? c[2] : c[0])
    }
    for (let i = 0; i < 14; i++) { const x = -W + (2 * W * i) / 13; line.push([x, Y + 0.06, (x * 0.45) * (D / W) * 0.85]) }
    s.tubes!.push({ pts: line, c: c[0], r: 0.01 })
    s.markers!.push({ c: c[2], r: 0.05, path: line, speed: 0.16, closed: false })
    return s
  }, [c, count])
  return <Frame spin={speed} reduced={reduced} rotation={[tilt, 0, 0]}><Field spec={spec} reduced={reduced} /></Frame>
}

/** Noise experiments: a jittering sample cloud around a clean underlying signal. */
export function Noise({ c, count, speed, tilt, reduced }: MotifProps) {
  const n = Math.max(26, count)
  const geometry = useMemo(() => {
    const g = new THREE.BufferGeometry(), pos = new Float32Array(n * 3)
    const rand = rng(hashString('noise' + n))
    for (let i = 0; i < n; i++) { const a = -2 + (4 * i) / (n - 1); pos[i * 3] = Math.cos(a) * 1.64; pos[i * 3 + 1] = 0.15 * a + (rand() - 0.5) * 0.2; pos[i * 3 + 2] = Math.sin(a) * 1.64 }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    return g
  }, [n])
  const phase = useMemo(() => { const rand = rng(hashString('noisephase' + n)); return Array.from({ length: n }, () => rand() * 6.28) }, [n])
  const ref = useRef<THREE.Points>(null)
  useFrame(({ clock }) => {
    if (reduced || !ref.current) return
    const attr = ref.current.geometry.getAttribute('position') as THREE.BufferAttribute, t = clock.elapsedTime
    for (let i = 0; i < n; i++) {
      const a = -2 + (4 * i) / (n - 1), j = Math.sin(t * 2.2 + phase[i]) * 0.16
      attr.setY(i, 0.15 * a + j + Math.cos(t * 1.3 + phase[i] * 2) * 0.05)
    }
    attr.needsUpdate = true
  })
  const spec = useMemo<FieldSpec>(() => {
    const line = Array.from({ length: 30 }, (_, i) => { const a = -2 + (4 * i) / 29; return cyl(a, 1.64, 0.15 * a) as V3 })
    return { tubes: [{ pts: line, c: c[0], r: 0.012 }], markers: [{ c: c[2], r: 0.05, path: line, speed: 0.12, closed: false }] }
  }, [c])
  return (
    <Spinner spin={speed} reduced={reduced} rotation={[tilt, 0, 0]}>
      <points ref={ref} geometry={geometry} frustumCulled={false}>
        <pointsMaterial size={0.17} map={dotSprite()} color={c[1]} transparent opacity={0.9} depthWrite={false} sizeAttenuation blending={THREE.AdditiveBlending} />
      </points>
      <Field spec={spec} reduced={reduced} />
    </Spinner>
  )
}

/** A halo ring helper reused by a few world motifs (kept here so the imports stay tidy). */
export function GlowRing({ r, color, opacity = 0.4 }: { r: number; color: string; opacity?: number }) {
  return <Ring r={r} color={color} opacity={opacity} />
}

import { useLayoutEffect, useMemo, useRef, type ComponentType } from 'react'
import * as THREE from 'three'
import DactyloVoxOrbit from '../DactyloVoxOrbit'
import { signatureFor, type MotifId } from './catalog'
import type { MotifProps } from './kit'
import * as A from './motifs-a'
import * as B from './motifs-b'

/**
 * Renders the subject-specific animation signature that orbits a planet.
 * The same recipe is used in the galaxy orbit view (small radius) and in the planet hero
 * (radius ≈ 1), so a world is recognisable from its animation in both places.
 *
 * Several motif names share a renderer because they are variants of one visual family
 * (e.g. candlesticks and ROC curves are both charts); each variant draws a different
 * composition and animates differently.
 */
const MOTIFS: Record<Exclude<MotifId, 'gesture'>, ComponentType<MotifProps>> = {
  constellation: B.Constellation,
  ridges: A.Curves, densities: A.Curves, histogram: A.Curves, montecarlo: A.Curves,
  bayes: A.Bayes,
  sigmoid: A.Sigmoid,
  regression: A.Regression,
  margin: A.Margin,
  branches: B.Tree, grove: B.Tree, flowchart: B.Tree,
  centroids: A.Clusters, mosaic: A.Clusters, orbits: A.Clusters, outlier: A.Clusters,
  ellipse: A.Eigen, eigen: A.Eigen, collapse: A.Eigen, projection: A.Eigen,
  manifold: A.Manifold,
  tangent: A.Surface, bowl: A.Surface, paraboloid: A.Surface, valley: A.Surface, descent: A.Surface,
  overfit: A.Surface, complexity: A.Surface, converge: A.Surface, fan: A.Surface,
  boundary: A.Boundary,
  neural: A.Neural, training: A.Neural,
  scatter2d: A.Scatter2d,
  noise: A.Noise,
  lattice: B.Grid, tensor: B.Grid, gapfill: B.Grid, onehot: B.Grid, checklist: B.Grid, table: B.Grid,
  pixels: B.Pixels,
  bars: B.Chart, rings: B.Chart, linechart: B.Chart, roc: B.Chart, stairs: B.Chart, abacus: B.Chart,
  progress: B.Chart, candle: B.Chart, gallery: B.Chart, race: B.Chart, folds: B.Chart,
  stream: B.Stream, reshape: B.Stream, sieve: B.Stream, pipeline: B.Stream, assemble: B.Stream,
  milestones: B.Stream, tokens: B.Stream,
  landmark: B.Face, detector: B.Face, facepipeline: B.Face,
  archive: B.Archive,
  gears: B.Gears,
  scale: B.Scale,
  radar: B.Radar,
  dials: B.Dials,
  sliders: B.Sliders,
  dialogue: B.Dialogue,
  choices: B.Choices,
  pulse: B.Pulse,
  flask: B.Flask,
  ribbon: B.Ribbon,
  polyhedra: B.Polyhedra,
  cube: B.Cube,
  timeline: B.Timeline,
  metric: B.Metric,
  shrink: B.Shrink,
  funnel: B.Funnel,
  supply: B.Supply,
  turbine: B.Turbine,
}

export default function PlanetSignature({ id, radius, reduced }: { id: string; radius: number; reduced: boolean }) {
  const sig = useMemo(() => signatureFor(id), [id])
  const root = useRef<THREE.Group>(null)
  // Signatures are light added on top of the world: draw them after the translucent halo and
  // planetary rings (which do not write depth), so a ringed planet's ring never washes them out.
  // The opaque planet still occludes them, so they keep their depth.
  useLayoutEffect(() => {
    root.current?.traverse(o => { o.renderOrder = 3 })
  }, [id])
  // DactyloVox keeps its original hand-gesture network untouched; it is the reference design.
  if (sig.motif === 'gesture') {
    return <group scale={radius}><DactyloVoxOrbit radius={1} reduced={reduced} /></group>
  }
  const Motif = MOTIFS[sig.motif]
  return (
    <group ref={root} scale={radius}>
      <Motif c={sig.colors} count={sig.count} speed={sig.speed} tilt={sig.tilt} variant={sig.variant} reduced={reduced} />
    </group>
  )
}

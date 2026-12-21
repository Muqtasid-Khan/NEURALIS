import { useEffect, useMemo, useState } from 'react'
import * as THREE from 'three'
import { Canvas } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import { Link } from 'react-router-dom'

type Position = [number, number]
type PolygonCoordinates = Position[][]
type CountryFeature = {
  type: 'Feature'
  properties: { name: string; [key: string]: unknown }
  geometry: { type: 'Polygon' | 'MultiPolygon'; coordinates: PolygonCoordinates | PolygonCoordinates[] }
}
type CountryCollection = { type: 'FeatureCollection'; features: CountryFeature[] }

type LessonTerritory = { chapter: string; title: string; summary: string }
const TERRITORIES: Record<string, LessonTerritory> = {
  'United States of America': { chapter: '01', title: 'Introduction to Naive Bayes', summary: 'Understand probabilistic classification, class labels, feature evidence and the intuition behind choosing the most probable class.' },
  'United Kingdom': { chapter: '02', title: "Bayes' Theorem", summary: 'Build the posterior probability from the prior, likelihood and evidence, and interpret each term in a classification problem.' },
  Nigeria: { chapter: '03', title: 'The Naive Independence Assumption', summary: 'Explore conditional independence, factorization of likelihoods and the consequences of simplifying a joint probability model.' },
  Brazil: { chapter: '04', title: 'Gaussian Naive Bayes', summary: 'Model continuous features with class-conditional Gaussian distributions and estimate their parameters from data.' },
  'South Africa': { chapter: '05', title: 'Discrete Models and Laplace Smoothing', summary: 'Work with categorical and count features, zero-frequency problems, and additive smoothing.' },
  India: { chapter: '06', title: 'Interactive Naive Bayes Laboratory', summary: 'Change priors and feature evidence, inspect likelihoods and posterior probabilities, and observe how the predicted class changes.' },
  China: { chapter: '07', title: 'Model Behaviour and Limitations', summary: 'Examine probability calibration, correlated features, decision boundaries and situations where the independence assumption is weak.' },
  Japan: { chapter: '08', title: 'Applications and Python Implementation', summary: 'Connect the mathematical model to practical classification tasks and a reproducible Python workflow.' },
  Australia: { chapter: '09', title: 'Practice, Assessment and Viva', summary: 'Consolidate the method with worked reasoning, numerical exercises, conceptual checks and oral-examination preparation.' },
}

function project([longitude, latitude]: Position, radius = 1.006) {
  const lat = THREE.MathUtils.degToRad(latitude)
  const lon = THREE.MathUtils.degToRad(longitude)
  return new THREE.Vector3(
    -radius * Math.cos(lat) * Math.cos(lon),
    radius * Math.sin(lat),
    radius * Math.cos(lat) * Math.sin(lon),
  )
}

function makeCountryGeometry(feature: CountryFeature) {
  const polygons: PolygonCoordinates[] = feature.geometry.type === 'Polygon'
    ? [feature.geometry.coordinates as PolygonCoordinates]
    : feature.geometry.coordinates as PolygonCoordinates[]
  const positions: number[] = []
  for (const polygon of polygons) {
    if (!polygon.length || polygon[0].length < 4) continue
    const rings = polygon.map(ring => ring.slice(0, -1).map(([lon, lat]) => new THREE.Vector2(lon, lat)))
    const faces = THREE.ShapeUtils.triangulateShape(rings[0], rings.slice(1))
    const vertices = rings.flat()
    for (const face of faces) {
      for (const index of face) positions.push(...project([vertices[index].x, vertices[index].y]).toArray())
    }
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geometry.computeVertexNormals()
  return geometry
}

function makeBoundaryGeometry(features: CountryFeature[]) {
  const positions: number[] = []
  for (const feature of features) {
    const polygons: PolygonCoordinates[] = feature.geometry.type === 'Polygon'
      ? [feature.geometry.coordinates as PolygonCoordinates]
      : feature.geometry.coordinates as PolygonCoordinates[]
    for (const polygon of polygons) for (const ring of polygon) {
      for (let i = 0; i < ring.length - 1; i++) {
        positions.push(...project(ring[i], 1.009).toArray(), ...project(ring[i + 1], 1.009).toArray())
      }
    }
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  return geometry
}

function Globe({ features, selected, onSelect }: { features: CountryFeature[]; selected: string | null; onSelect: (name: string) => void }) {
  const territories = useMemo(() => features
    .filter(feature => TERRITORIES[feature.properties.name])
    .map(feature => ({ feature, geometry: makeCountryGeometry(feature) })), [features])
  const borders = useMemo(() => makeBoundaryGeometry(features), [features])

  useEffect(() => () => {
    borders.dispose()
    territories.forEach(item => item.geometry.dispose())
  }, [borders, territories])

  return (
    <>
      <ambientLight intensity={1.15} />
      <directionalLight position={[4, 3, 5]} intensity={2.1} />
      <group>
        <mesh>
          <sphereGeometry args={[1, 64, 48]} />
          <meshStandardMaterial color="#082b43" roughness={0.92} metalness={0.08} />
        </mesh>
        {territories.map(({ feature, geometry }) => {
          const name = feature.properties.name
          const active = selected === name
          return (
            <mesh key={name} geometry={geometry} onClick={event => { event.stopPropagation(); onSelect(name) }}>
              <meshBasicMaterial color={active ? '#f5c66d' : '#35c8b5'} transparent opacity={active ? 0.9 : 0.42} side={THREE.DoubleSide} depthWrite={false} />
            </mesh>
          )
        })}
        <lineSegments geometry={borders}>
          <lineBasicMaterial color="#a9d5df" transparent opacity={0.55} />
        </lineSegments>
        <mesh scale={1.035}>
          <sphereGeometry args={[1, 48, 32]} />
          <meshBasicMaterial color="#45a9dc" transparent opacity={0.075} side={THREE.BackSide} depthWrite={false} />
        </mesh>
      </group>
      <OrbitControls makeDefault enablePan={false} enableDamping dampingFactor={0.08} rotateSpeed={0.55} zoomSpeed={0.7} minDistance={1.65} maxDistance={4.5} />
    </>
  )
}

export default function AtlasPage() {
  const [features, setFeatures] = useState<CountryFeature[]>([])
  const [selected, setSelected] = useState<string>('India')
  const [loadError, setLoadError] = useState(false)

  useEffect(() => {
    let alive = true
    fetch(`${import.meta.env.BASE_URL}data/countries-110m.geojson`)
      .then(response => {
        if (!response.ok) throw new Error('Country boundary data could not be loaded')
        return response.json() as Promise<CountryCollection>
      })
      .then(data => { if (alive) setFeatures(data.features) })
      .catch(() => { if (alive) setLoadError(true) })
    return () => { alive = false }
  }, [])

  const lesson = TERRITORIES[selected]
  return (
    <main className="min-h-screen" style={{ background: 'var(--bg)' }}>
      <header className="max-w-7xl mx-auto px-5 pt-7 pb-4">
        <nav className="text-sm mb-4" style={{ color: 'var(--muted)' }}>
          <Link to="/" className="underline">Universe</Link> <span className="mx-2">/</span>
          <Link to="/galaxy/algorithms" className="underline">Algorithm Galaxy</Link> <span className="mx-2">/</span>
          <Link to="/galaxy/algorithms/naive-bayes" className="underline">Naive Bayes</Link> <span className="mx-2">/</span> Learning Atlas
        </nav>
        <p className="text-xs tracking-[.24em] uppercase" style={{ color: '#35c8b5' }}>NEURALIS · Geographic Learning Atlas</p>
        <h1 className="font-display text-3xl sm:text-4xl mt-2">Naive Bayes — The World of Probability</h1>
        <p className="mt-2 max-w-3xl text-sm sm:text-base" style={{ color: 'var(--muted)' }}>
          Explore real country boundaries on a three-dimensional globe. Each illuminated territory opens a learning destination.
          Drag to rotate and scroll or pinch to zoom.
        </p>
      </header>

      <section className="max-w-7xl mx-auto px-5 pb-10 grid lg:grid-cols-[minmax(0,1.55fr)_minmax(280px,.8fr)] gap-5 items-stretch">
        <div className="relative rounded-xl overflow-hidden border min-h-[380px] h-[52vh] max-h-[650px]" style={{ borderColor: 'var(--line)', background: '#020b16' }}>
          {features.length > 0 && <Canvas dpr={[1, 1.35]} camera={{ position: [0, 0, 3.35], fov: 42 }} gl={{ antialias: false, powerPreference: 'low-power' }}>
            <Globe features={features} selected={selected} onSelect={setSelected} />
          </Canvas>}
          {!features.length && !loadError && <div className="absolute inset-0 grid place-items-center text-sm text-slate-300">Preparing geographical atlas…</div>}
          {loadError && <div className="absolute inset-0 grid place-items-center p-6 text-center text-sm text-slate-300">The country map could not be loaded. Your existing planet guide is still available.</div>}
          <div className="absolute left-4 bottom-4 rounded-lg px-3 py-2 text-xs text-slate-200" style={{ background: 'rgba(2,11,22,.78)' }}>
            <span className="inline-block w-2 h-2 rounded-full mr-2" style={{ background: '#35c8b5' }} />Learning territories
            <span className="mx-3 opacity-40">|</span>
            <span className="inline-block w-2 h-2 rounded-full mr-2" style={{ background: '#f5c66d' }} />Selected
          </div>
        </div>

        <aside className="rounded-xl border p-5 sm:p-6 flex flex-col" style={{ borderColor: 'var(--line)', background: 'var(--panel)' }}>
          <p className="text-xs tracking-[.2em] uppercase" style={{ color: 'var(--muted)' }}>Selected territory</p>
          <h2 className="font-display text-2xl mt-3">{selected}</h2>
          {lesson ? <>
            <p className="text-xs mt-2 tracking-[.12em] uppercase" style={{ color: '#35c8b5' }}>Chapter {lesson.chapter} · Naive Bayes</p>
            <h3 className="text-lg font-semibold mt-5">{lesson.title}</h3>
            <p className="text-sm leading-6 mt-3" style={{ color: 'var(--muted)' }}>{lesson.summary}</p>
            <div className="mt-6 pt-4 border-t text-xs leading-5" style={{ borderColor: 'var(--line)', color: 'var(--muted)' }}>
              This is the first atlas prototype. The highlighted countries are mapped to the nine-part Naive Bayes learning journey.
            </div>
          </> : <p className="text-sm mt-4" style={{ color: 'var(--muted)' }}>This country is shown to preserve the real-world geography. Its learning territory has not yet been assigned.</p>}
          <div className="mt-auto pt-6 flex flex-col gap-3">
            <Link to="/galaxy/algorithms/naive-bayes" className="text-center rounded-lg px-4 py-3 text-sm font-semibold" style={{ background: '#35c8b5', color: '#04131d' }}>
              Open Naive Bayes planet guide →
            </Link>
            <Link to="/galaxy/algorithms" className="text-center text-sm underline" style={{ color: 'var(--muted)' }}>Return to Algorithm Galaxy</Link>
          </div>
        </aside>
      </section>
      <footer className="max-w-7xl mx-auto px-5 pb-8 text-xs" style={{ color: 'var(--muted)' }}>
        Geographic boundaries: Natural Earth 1:110m country dataset via datasets/geo-countries (public-domain source data). Boundaries follow the dataset's de facto representation and may not reflect every country's official position.
      </footer>
    </main>
  )
}

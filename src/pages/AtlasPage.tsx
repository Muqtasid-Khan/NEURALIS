import { useEffect, useMemo, useState } from 'react'
import * as THREE from 'three'
import { Canvas } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import { Link, Navigate, useParams } from 'react-router-dom'
import { SceneBoundary } from '../three/light'
import { galaxyById } from '../data/universe'
import { DETAILS } from '../data/details'
import { buildAtlasUnits, type AtlasUnit } from '../data/atlasCurriculum'

type Position = [number, number]
type Ring = Position[]
type PolygonCoordinates = Ring[]
type CountryFeature = {
  type: 'Feature'
  properties: { name?: string; NAME?: string; ADMIN?: string; continent?: string; CONTINENT?: string; [key: string]: unknown }
  geometry: { type: 'Polygon' | 'MultiPolygon'; coordinates: PolygonCoordinates | PolygonCoordinates[] }
}
type CountryCollection = { type: 'FeatureCollection'; features: CountryFeature[] }
type Assignment = { id: string; title: string; description: string; detail?: string; index: number; continent: string; activity?: string; checkpoint?: string }
const countryName = (f: CountryFeature) => String(f.properties.name ?? f.properties.ADMIN ?? f.properties.NAME ?? 'Unknown territory')
const continentName = (f: CountryFeature) => String(f.properties.continent ?? f.properties.CONTINENT ?? 'World')

function project([longitude, latitude]: Position, radius = 1.006) {
  const lat = THREE.MathUtils.degToRad(latitude), lon = THREE.MathUtils.degToRad(longitude)
  return new THREE.Vector3(-radius * Math.cos(lat) * Math.cos(lon), radius * Math.sin(lat), radius * Math.cos(lat) * Math.sin(lon))
}
function makeCountryGeometry(feature: CountryFeature) {
  const polygons: PolygonCoordinates[] = feature.geometry.type === 'Polygon' ? [feature.geometry.coordinates as PolygonCoordinates] : feature.geometry.coordinates as PolygonCoordinates[]
  const positions: number[] = []
  for (const polygon of polygons) {
    if (!polygon.length || polygon[0].length < 4) continue
    const rings = polygon.map(ring => ring.slice(0, -1).map(([lon, lat]) => new THREE.Vector2(lon, lat)))
    const faces = THREE.ShapeUtils.triangulateShape(rings[0], rings.slice(1))
    const vertices = rings.flat()
    for (const face of faces) for (const index of face) positions.push(...project([vertices[index].x, vertices[index].y]).toArray())
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geometry.computeVertexNormals()
  return geometry
}
function makeBoundaryGeometry(features: CountryFeature[]) {
  const positions: number[] = []
  for (const feature of features) {
    const polygons: PolygonCoordinates[] = feature.geometry.type === 'Polygon' ? [feature.geometry.coordinates as PolygonCoordinates] : feature.geometry.coordinates as PolygonCoordinates[]
    for (const polygon of polygons) for (const ring of polygon) for (let i = 0; i < ring.length - 1; i++) positions.push(...project(ring[i], 1.009).toArray(), ...project(ring[i + 1], 1.009).toArray())
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  return geometry
}
function Globe({ features, selected, assignments, onSelect }: { features: CountryFeature[]; selected: string; assignments: Record<string, Assignment>; onSelect: (name: string) => void }) {
  const territories = useMemo(() => features.map(feature => ({ name: countryName(feature), geometry: makeCountryGeometry(feature) })), [features])
  const borders = useMemo(() => makeBoundaryGeometry(features), [features])
  useEffect(() => () => { borders.dispose(); territories.forEach(item => item.geometry.dispose()) }, [borders, territories])
  return <>
    <ambientLight intensity={1.1} /><directionalLight position={[4, 3, 5]} intensity={1.8} />
    <mesh><sphereGeometry args={[1, 48, 32]} /><meshStandardMaterial color="#082b43" roughness={0.92} metalness={0.08} /></mesh>
    {territories.map(({ name, geometry }) => <mesh key={name} geometry={geometry} onClick={event => { event.stopPropagation(); onSelect(name) }}>
      <meshBasicMaterial color={selected === name ? '#f5c66d' : assignments[name] ? '#35a99f' : '#345568'} transparent opacity={selected === name ? 0.96 : 0.72} side={THREE.DoubleSide} depthWrite={false} />
    </mesh>)}
    <lineSegments geometry={borders}><lineBasicMaterial color="#a9d5df" transparent opacity={0.55} /></lineSegments>
    <mesh scale={1.035}><sphereGeometry args={[1, 40, 28]} /><meshBasicMaterial color="#45a9dc" transparent opacity={0.075} side={THREE.BackSide} depthWrite={false} /></mesh>
    <OrbitControls makeDefault enablePan={false} enableDamping dampingFactor={0.08} rotateSpeed={0.55} zoomSpeed={0.7} minDistance={1.65} maxDistance={4.5} />
  </>
}

export default function AtlasPage() {
  const { gid = '', pid } = useParams()
  const galaxy = galaxyById(gid)
  const planet = pid ? galaxy?.planets.find(p => p.id === pid) : undefined
  const units = useMemo(() => galaxy && planet ? buildAtlasUnits(galaxy, planet) : [], [galaxy, planet])
  const [features, setFeatures] = useState<CountryFeature[]>([])
  const [selected, setSelected] = useState('India')
  const [loadError, setLoadError] = useState(false)
  useEffect(() => {
    let alive = true
    fetch('/data/countries-110m.geojson').then(response => { if (!response.ok) throw new Error('Country boundaries unavailable'); return response.json() as Promise<CountryCollection> })
      .then(data => { if (alive) { setFeatures(data.features); if (!data.features.some(f => countryName(f) === selected)) setSelected(countryName(data.features[0])) } })
      .catch(() => { if (alive) setLoadError(true) })
    return () => { alive = false }
  }, [])
  const assignments = useMemo(() => {
    const result: Record<string, Assignment> = {}
    if (!galaxy) return result
    const sorted = [...features].sort((a, b) => continentName(a).localeCompare(continentName(b)) || countryName(a).localeCompare(countryName(b)))
    const counters: Record<string, number> = {}
    for (const feature of sorted) {
      const continent = continentName(feature), index = counters[continent] ?? 0
      counters[continent] = index + 1
      if (planet) {
        const unitIndex = index % units.length, unit: AtlasUnit | undefined = units[unitIndex]
        if (unit) result[countryName(feature)] = { id: unit.id, title: unit.title, description: unit.explanation, detail: unit.focus, index: unitIndex, continent, activity: unit.activity, checkpoint: unit.checkpoint }
      } else {
        const planetIndex = index % galaxy.planets.length, target = galaxy.planets[planetIndex], detail = DETAILS[target.id]
        result[countryName(feature)] = { id: target.id, title: target.title, description: target.blurb, detail: detail?.idea, index: planetIndex, continent }
      }
    }
    return result
  }, [features, galaxy, planet, units])
  if (!galaxy || (pid && !planet)) return <Navigate to="/universe" replace />
  const selectedAssignment = assignments[selected]
  const parentHref = planet ? '/galaxy/' + galaxy.id + '/' + planet.id : '/galaxy/' + galaxy.id
  return <main className="min-h-screen" style={{ background: 'var(--bg)' }}>
    <header className="max-w-7xl mx-auto px-5 pt-7 pb-4">
      <nav className="text-sm mb-4" style={{ color: 'var(--muted)' }}>
        <Link to="/universe" className="underline">Universe</Link><span className="mx-2">/</span><Link to={'/galaxy/' + galaxy.id} className="underline">{galaxy.title}</Link>
        {planet && <><span className="mx-2">/</span><Link to={parentHref} className="underline">{planet.title}</Link></>}<span className="mx-2">/</span> Geographic atlas
      </nav>
      <p className="text-xs tracking-[.24em] uppercase" style={{ color: '#35c8b5' }}>NEURALIS · Geographic learning atlas</p>
      <h1 className="font-display text-3xl sm:text-4xl mt-2">{planet ? planet.title + ' — Learning Continents' : galaxy.title + ' — Learning World'}</h1>
      <p className="mt-2 max-w-3xl text-sm sm:text-base" style={{ color: 'var(--muted)' }}>{planet ? 'Every country is a learning station. Select a territory to open one part of this planet’s nine-stage study journey.' : 'Explore the galaxy as a world of knowledge. Every country opens one of this galaxy’s planets; select a territory to discover its learning destination.'} Drag to rotate and pinch or scroll to zoom.</p>
      <p className="mt-2 text-xs" style={{ color: 'var(--muted)' }}>{features.length || '—'} mapped countries · {planet ? units.length + ' learning regions' : galaxy.planets.length + ' planets'} · English-first content</p>
    </header>
    <section className="max-w-7xl mx-auto px-5 pb-10 grid lg:grid-cols-[minmax(0,1.55fr)_minmax(280px,.8fr)] gap-5 items-stretch">
      <div className="relative rounded-xl overflow-hidden border min-h-[380px] h-[52vh] max-h-[650px]" style={{ borderColor: 'var(--line)', background: '#020b16' }}>
        {features.length > 0 && <SceneBoundary fallback={
          <div className="absolute inset-0 overflow-y-auto p-5 text-slate-200" role="region" aria-label="Accessible country atlas">
            <p className="text-sm font-semibold">The interactive globe is unavailable in this browser session.</p>
            <p className="text-xs mt-1 mb-4 text-slate-400">You can still explore every mapped learning territory below.</p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {features.map(feature => { const name = countryName(feature); return <button key={name} type="button" onClick={() => setSelected(name)} className="rounded-lg border px-3 py-2 text-left text-xs" style={{ borderColor: selected === name ? '#f5c66d' : 'rgba(169,213,223,.22)', background: selected === name ? 'rgba(245,198,109,.12)' : 'rgba(255,255,255,.04)' }}>{name}</button> })}
            </div>
          </div>
        }>
          <Canvas dpr={[1, 1]} camera={{ position: [0, 0, 3.35], fov: 42 }} gl={{ antialias: false, powerPreference: 'low-power' }}>
            <Globe features={features} selected={selected} assignments={assignments} onSelect={setSelected} />
          </Canvas>
        </SceneBoundary>}
        {!features.length && !loadError && <div className="absolute inset-0 grid place-items-center text-sm text-slate-300">Preparing country boundaries…</div>}
        {loadError && <div className="absolute inset-0 grid place-items-center p-6 text-center text-sm text-slate-300">Country boundary data could not be loaded. The learning content is still available below; use the country list when the data connection is restored.</div>}
        <div className="absolute left-4 bottom-4 rounded-lg px-3 py-2 text-xs text-slate-200" style={{ background: 'rgba(2,11,22,.82)' }}><span className="inline-block w-2 h-2 rounded-full mr-2" style={{ background: '#35a99f' }} />Learning territories <span className="mx-3 opacity-40">|</span><span className="inline-block w-2 h-2 rounded-full mr-2" style={{ background: '#f5c66d' }} />Selected</div>
      </div>
      <aside className="rounded-xl border p-5 sm:p-6 flex flex-col" style={{ borderColor: 'var(--line)', background: 'var(--panel)' }}>
        <p className="text-xs tracking-[.2em] uppercase" style={{ color: 'var(--muted)' }}>Selected country</p>
        <h2 className="font-display text-2xl mt-3">{selected || 'Choose a country'}</h2>
        {selectedAssignment && <p className="text-xs mt-1 tracking-wider uppercase" style={{ color: 'var(--muted)' }}>{selectedAssignment.continent} · Country learning station</p>}
        {selectedAssignment ? <>
          <p className="text-xs mt-2 tracking-[.12em] uppercase" style={{ color: '#35c8b5' }}>{planet ? 'Learning region ' + (selectedAssignment.index + 1) + ' of ' + units.length : 'Planet ' + (selectedAssignment.index + 1) + ' of ' + galaxy.planets.length}</p>
          <h3 className="text-lg font-semibold mt-5">{selectedAssignment.title}</h3>
          <p className="text-sm leading-6 mt-3" style={{ color: 'var(--muted)' }}>{selectedAssignment.description}</p>
          {selectedAssignment.detail && <p className="text-sm leading-6 mt-3">{selectedAssignment.detail}</p>}
          {planet && <div className="mt-4 rounded-lg p-3 text-sm" style={{ background: 'var(--bg)', border: '1px solid var(--line)' }}><p className="text-xs uppercase tracking-wider mb-2" style={{ color: '#35c8b5' }}>Learning activity</p><p>{selectedAssignment.activity}</p><p className="mt-3 text-xs" style={{ color: 'var(--muted)' }}>Checkpoint: {selectedAssignment.checkpoint}</p></div>}
        </> : <p className="text-sm mt-4" style={{ color: 'var(--muted)' }}>Select a highlighted country to open its learning destination.</p>}
        <div className="mt-auto pt-6 flex flex-col gap-3">
          {selectedAssignment && <Link to={planet ? parentHref : '/galaxy/' + galaxy.id + '/' + selectedAssignment.id} className="text-center rounded-lg px-4 py-3 text-sm font-semibold" style={{ background: '#35c8b5', color: '#04131d' }}>{planet ? 'Open planet study guide →' : 'Land on this planet →'}</Link>}
          {planet ? <Link to={'/atlas/' + galaxy.id} className="text-center text-sm underline" style={{ color: 'var(--muted)' }}>Back to galaxy atlas</Link> : <Link to={parentHref} className="text-center text-sm underline" style={{ color: 'var(--muted)' }}>Return to galaxy view</Link>}
        </div>
      </aside>
    </section>
    {planet && <section className="max-w-7xl mx-auto px-5 pb-10"><h2 className="font-display text-2xl mb-4">Nine learning regions</h2><div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">{units.map((unit, i) => <article key={unit.id} className="rounded-lg border p-4" style={{ borderColor: 'var(--line)', background: 'var(--panel)' }}><p className="text-xs tracking-widest" style={{ color: '#35c8b5' }}>REGION {String(i + 1).padStart(2, '0')}</p><h3 className="font-semibold mt-2">{unit.title}</h3><p className="text-sm mt-2" style={{ color: 'var(--muted)' }}>{unit.focus}</p><p className="text-sm mt-3">{unit.explanation}</p><p className="text-xs mt-3" style={{ color: 'var(--muted)' }}>Activity: {unit.activity}</p></article>)}</div></section>}
    <footer className="max-w-7xl mx-auto px-5 pb-8 text-xs" style={{ color: 'var(--muted)' }}>Geographic boundaries: Natural Earth 1:110m country dataset. Country borders are navigable learning regions; they do not imply that educational topics originate in or are specific to those countries.</footer>
  </main>
}

import { lazy, Suspense } from 'react'
import { Navigate, useParams } from 'react-router-dom'
import { useReducedMotion } from '../state/prefs'
import { galaxyById } from '../data/universe'
import { LABS } from './labs'
import { CONTENT } from '../content/registry'
import { buildPlanetUnits } from '../data/planetCurriculum'
import { KNOWLEDGE_SOURCES, knowledgeForPlanet } from '../data/planetKnowledge'
import PlanetAtmosphere from '../components/planet/PlanetAtmosphere'
import PlanetExperience from '../components/planet/PlanetExperience'

import PlanetContents from '../components/planet/PlanetContents'
import PlanetFooter from '../components/planet/PlanetFooter'
import LearningPath from '../components/planet/LearningPath'
const Assessment = lazy(() => import('../components/planet/Assessment'))

const Study = lazy(() => import('../components/edu/StudyPlanet'))

export default function PlanetPage() {
  const reduced = useReducedMotion()
  const { gid = '', pid = '' } = useParams()
  const galaxy = galaxyById(gid)
  const planet = galaxy?.planets.find(p => p.id === pid)

  if (!galaxy || !planet) return <Navigate to={galaxy ? '/galaxy/' + galaxy.id : '/'} replace />

  const knowledge = knowledgeForPlanet(galaxy, planet)
  const units = buildPlanetUnits(galaxy, planet)
  const Lab = planet.lab ? LABS[planet.lab] : undefined
  const hasStudy = Boolean(CONTENT[planet.id])

  if (!knowledge) return <Navigate to={'/galaxy/' + galaxy.id} replace />

  return <div key={galaxy.id + planet.id} className={reduced ? 'pw-reduced' : ''}>
    <PlanetAtmosphere planetId={planet.id}>
    <PlanetExperience
      galaxy={galaxy}
      planet={planet}
      knowledge={knowledge}
      units={units}
      sources={KNOWLEDGE_SOURCES}
      studyAvailable={hasStudy}
      Lab={Lab}
      Study={hasStudy ? <Suspense fallback={<p className="px-6 py-12" style={{ color: 'var(--muted)' }}>Loading study guide…</p>}><Study planetId={planet.id} title={planet.title} color={galaxy.color} Lab={Lab} /></Suspense> : undefined}
    />
    </PlanetAtmosphere>
    <LearningPath id={planet.id} />
    <Suspense fallback={null}><Assessment key={planet.id} id={planet.id} /></Suspense>
    <PlanetFooter galaxy={galaxy} />
    <PlanetContents planetId={planet.id} />
  </div>
}

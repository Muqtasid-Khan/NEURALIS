import { useEffect, useState, type ComponentType } from 'react'
import { GUIDES } from '../../content/registry'
import type { PlanetContent } from '../../content/types'
import Reader from './Reader'

// Loads the English guide on demand, keeping lesson code out of the initial 3D universe bundle.
export default function StudyPlanet({ planetId, title, color, Lab }: { planetId: string; title: string; color: string; Lab?: ComponentType }) {
  const [content, setContent] = useState<PlanetContent | null>(null)
  const [error, setError] = useState(false)
  const loader = GUIDES[planetId]?.en

  useEffect(() => {
    let live = true
    setContent(null)
    setError(false)
    if (!loader) {
      setError(true)
      return () => { live = false }
    }
    loader()
      .then(module => { if (live) setContent(module.default) })
      .catch(() => { if (live) setError(true) })
    return () => { live = false }
  }, [loader])

  if (error) return <p className="max-w-3xl mx-auto px-6 py-12">Unable to load this lesson. Please reopen the planet.</p>
  if (!content) return <p className="max-w-3xl mx-auto px-6 py-12" style={{ color: 'var(--muted)' }}>Loading lesson…</p>

  return <Reader key={planetId} content={content} color={color} titleEn={title} planetId={planetId} Lab={Lab} />
}

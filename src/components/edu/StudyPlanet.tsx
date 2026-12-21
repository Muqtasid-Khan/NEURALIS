import { useEffect, useState, type ComponentType } from 'react'
import { CONTENT } from '../../content/registry'
import type { PlanetContent } from '../../content/types'
import Reader from './Reader'
// Loads one planet's content on demand, keeping lesson code out of the initial 3D universe bundle.
export default function StudyPlanet({ planetId, title, color, Lab }: { planetId: string; title: string; color: string; Lab?: ComponentType }) {
  const [c, setC] = useState<PlanetContent | null>(null), [err, setErr] = useState(false)
  useEffect(() => { let live = true; setC(null); setErr(false); CONTENT[planetId]().then(m => live && setC(m.default)).catch(() => live && setErr(true)); return () => { live = false } }, [planetId])
  if (err) return <p className="max-w-3xl mx-auto px-6 py-12">Unable to load this lesson. Please reopen the planet.</p>
  if (!c) return <p className="max-w-3xl mx-auto px-6 py-12" style={{ color: 'var(--muted)' }}>Loading lesson…</p>
  return <Reader content={c} color={color} titleEn={title} Lab={Lab} />
}

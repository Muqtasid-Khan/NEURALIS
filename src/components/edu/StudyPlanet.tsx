import { useEffect, useState, type ComponentType } from 'react'
import { GUIDES, languagesFor } from '../../content/registry'
import type { PlanetContent, ContentLanguage } from '../../content/types'
import Reader from './Reader'
// Loads one planet's content on demand, keeping lesson code out of the initial 3D universe bundle.
export default function StudyPlanet({ planetId, title, color, Lab }: { planetId: string; title: string; color: string; Lab?: ComponentType }) {
  const [c, setC] = useState<PlanetContent | null>(null), [err, setErr] = useState(false)
  const versions = GUIDES[planetId], languages = versions ? languagesFor(versions) : []
  const [choice, setChoice] = useState<ContentLanguage>('en')
  const language = languages.includes(choice) ? choice : languages[0]
  useEffect(() => { let live = true; setC(null); setErr(false); const loader = versions?.[language]; if (!loader) { setErr(true); return () => { live = false } } loader().then(m => live && setC(m.default)).catch(() => live && setErr(true)); return () => { live = false } }, [versions, language])
  if (err) return <p className="max-w-3xl mx-auto px-6 py-12">Unable to load this lesson. Please reopen the planet.</p>
  if (!c) return <p className="max-w-3xl mx-auto px-6 py-12" style={{ color: 'var(--muted)' }}>Loading lesson…</p>
  return <>
    {languages.length > 1 && <div role="group" aria-label="Guide language" className="flex justify-end gap-2 px-6 py-3">
      {languages.map(l => <button key={l} type="button" lang={l} aria-pressed={l === language} onClick={() => setChoice(l)} className="px-3 py-2 border rounded" style={{ borderColor: l === language ? color : 'transparent' }}>{l === 'en' ? 'English' : 'اردو'}</button>)}
    </div>}
    <Reader key={planetId + language} content={c} color={color} titleEn={title} Lab={Lab} />
  </>
}

import './edu.css'
import { useCallback, useEffect, useRef, useState, type ComponentType } from 'react'
import type { PlanetContent, ChapterKind } from '../../content/types'
import { useReducedMotion } from '../../state/prefs'
import Blocks from './Blocks'
import Rich from './Rich'
import { announceChapter, onChapterRequest, takePendingChapter, scrollBehaviorFor } from '../planet/planetNav'

const KIND_EN: Record<ChapterKind, string> = {
  fundamentals: 'Fundamentals', concepts: 'Core concepts', math: 'Mathematics',
  advanced: 'Advanced', applications: 'Applications', lab: 'Laboratory', practice: 'Practice'
}

export default function Reader({ content, color, titleEn, planetId, Lab }: { content: PlanetContent; color: string; titleEn: string; planetId: string; Lab?: ComponentType }) {
  const [ci, setCi] = useState(0)
  const top = useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()
  const n = content.chapters.length
  const ch = content.chapters[Math.max(0, Math.min(n - 1, ci))]
  const title = content.title ?? titleEn
  const subtitle = content.subtitle ?? ''
  const go = useCallback((i: number) => {
    const next = Math.max(0, Math.min(n - 1, i))
    setCi(next)
    if (top.current) top.current.scrollIntoView({ block: 'start', behavior: scrollBehaviorFor(top.current, reduced) })
  }, [n, reduced])

  useEffect(() => {
    document.documentElement.style.setProperty('--gc', color)
    return () => { document.documentElement.style.removeProperty('--gc') }
  }, [color])

  useEffect(() => {
    const pending = takePendingChapter(planetId)
    if (pending !== null) go(pending)
    return onChapterRequest(planetId, go)
  }, [planetId, go])

  useEffect(() => { announceChapter(planetId, ci) }, [planetId, ci])

  return (
    <div className="edu" dir="ltr" lang="en" ref={top}>
      <header className="edu-head">
        <p className="edu-eyebrow" dir="ltr">{titleEn}</p>
        <h1>{title}</h1><p className="edu-sub">{subtitle}</p>
        <p className="edu-intro"><Rich text={content.intro} /></p>
        <div className="edu-progress" role="progressbar" aria-valuemin={1} aria-valuemax={n} aria-valuenow={ci + 1} aria-label="Reading progress"><i style={{ width: `${(ci + 1) / n * 100}%` }} /></div>
      </header>
      <div className="edu-layout">
        <article className="edu-main" key={ch.id} aria-labelledby="edu-ch">
          <h2 id="edu-ch"><span className="edu-chn">Chapter {String(ci + 1).padStart(2, '0')} / {String(n).padStart(2, '0')} · {KIND_EN[ch.kind]}</span>{ch.title}</h2>
          <Blocks blocks={ch.blocks} Lab={Lab} language="en" />
          <nav className="edu-pager" aria-label="Chapters">
            <button type="button" className="edu-btn" disabled={ci === 0} onClick={() => go(ci - 1)}>← Previous chapter</button>
            <span className="edu-pager-pos" aria-hidden="true">{String(ci + 1).padStart(2, '0')} / {String(n).padStart(2, '0')}</span>
            <button type="button" className="edu-btn" disabled={ci === n - 1} onClick={() => go(ci + 1)}>Next chapter →</button>
          </nav>
        </article>
      </div>
    </div>
  )
}

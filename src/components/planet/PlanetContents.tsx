import { useEffect, useRef, useState } from 'react'
import { GUIDES } from '../../content/registry'
import { useReducedMotion } from '../../state/prefs'
import { PLANET_SECTIONS, requestChapter, onChapterState, scrollBehaviorFor } from './planetNav'

const KIND_LABEL: Record<string, string> = {
  fundamentals: 'Fundamentals', concepts: 'Core concepts', math: 'Mathematics',
  advanced: 'Advanced', applications: 'Applications', lab: 'Laboratory', practice: 'Practice',
}

type ChapterLink = { title: string; kind: string }

/** The single planet-level contents control: sections first, then the guide's chapters. */
export default function PlanetContents({ planetId }: { planetId: string }) {
  const reduced = useReducedMotion()
  const [open, setOpen] = useState(false)
  const [chapters, setChapters] = useState<ChapterLink[]>([])
  const [activeChapter, setActiveChapter] = useState(0)
  const [activeSection, setActiveSection] = useState<string>('overview')
  const rootRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    setOpen(false)
    setChapters([])
    setActiveChapter(0)
    setActiveSection('overview')
    let live = true
    GUIDES[planetId]?.en()
      .then(module => {
        if (live) setChapters(module.default.chapters.map(chapter => ({ title: chapter.title, kind: chapter.kind })))
      })
      .catch(() => { /* sections remain available even if the guide fails to load */ })
    return () => { live = false }
  }, [planetId])

  useEffect(() => onChapterState(planetId, setActiveChapter), [planetId])

  useEffect(() => {
    let frame = 0
    const update = () => {
      frame = 0
      const offset = 110
      let current: string = PLANET_SECTIONS[0].id
      for (const section of PLANET_SECTIONS) {
        const element = document.getElementById(section.id)
        if (!element) continue
        if (element.getBoundingClientRect().top <= offset) current = section.id
      }
      setActiveSection(prev => (prev === current ? prev : current))
    }
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(update) }
    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      if (frame) cancelAnimationFrame(frame)
    }
  }, [planetId])

  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        setOpen(false)
        buttonRef.current?.focus()
      }
    }
    const onPointer = (event: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('keydown', onKey)
    document.addEventListener('pointerdown', onPointer)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('pointerdown', onPointer)
    }
  }, [open])

  const close = (restoreFocus = false) => {
    setOpen(false)
    if (restoreFocus) buttonRef.current?.focus()
  }

  const goToSection = (id: string) => {
    close()
    setActiveSection(id)
    const target = document.getElementById(id)
    if (target) target.scrollIntoView({ behavior: scrollBehaviorFor(target, reduced), block: 'start' })
  }

  const goToChapter = (index: number) => {
    close()
    setActiveChapter(index)
    requestChapter(planetId, index)
  }

  return <div className="pc" ref={rootRef}>
    <button ref={buttonRef} type="button" className="pc-fab" aria-expanded={open} aria-controls="planet-contents-panel" aria-haspopup="dialog" onClick={() => setOpen(value => !value)}>
      <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.25" aria-hidden="true"><path d="M2.5 4h11M2.5 8h11M2.5 12h7" strokeLinecap="round" /></svg>
      <span>Planet Contents</span>
      <svg className="pc-chevron" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.25" aria-hidden="true"><path d="M4 10l4-4 4 4" strokeLinecap="round" strokeLinejoin="round" /></svg>
    </button>
    <div id="planet-contents-panel" ref={panelRef} className="pc-panel" data-open={open} role="dialog" aria-label="Planet contents" aria-hidden={!open} {...(!open ? { inert: '' } : {})}>
      <div className="pc-head">
        <div><span className="pc-eyebrow">Navigate this planet</span><b className="pc-title">Planet Contents</b></div>
        <button type="button" className="pc-close" aria-label="Close planet contents" onClick={() => close(true)}>
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8" strokeLinecap="round" /></svg>
        </button>
      </div>
      <div className="pc-scroll">
        <section aria-labelledby="pc-sections-title">
          <h2 id="pc-sections-title" className="pc-group">Sections</h2>
          <ol className="pc-list">
            {PLANET_SECTIONS.map((section, index) => <li key={section.id}>
              <button type="button" className="pc-item" aria-current={activeSection === section.id ? 'true' : undefined} onClick={() => goToSection(section.id)}>
                <span className="pc-num" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
                <span className="pc-label">{section.label}</span>
              </button>
            </li>)}
          </ol>
        </section>
        {chapters.length > 0 && <section aria-labelledby="pc-chapters-title">
          <h2 id="pc-chapters-title" className="pc-group">Chapters</h2>
          <ol className="pc-list">
            {chapters.map((chapter, index) => <li key={index}>
              <button type="button" className="pc-item" aria-current={activeChapter === index ? 'true' : undefined} onClick={() => goToChapter(index)}>
                <span className="pc-num" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
                <span className="pc-label">{chapter.title}<em>{KIND_LABEL[chapter.kind] ?? chapter.kind}</em></span>
              </button>
            </li>)}
          </ol>
        </section>}
      </div>
    </div>
  </div>
}

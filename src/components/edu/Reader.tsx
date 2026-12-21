import '@fontsource/noto-naskh-arabic/arabic-400.css'
import '@fontsource/noto-naskh-arabic/arabic-700.css'
import './edu.css'
import { useEffect, useRef, useState, type ComponentType } from 'react'
import type { PlanetContent, ChapterKind } from '../../content/types'
import Blocks from './Blocks'
import Rich from './Rich'
const KIND_EN: Record<ChapterKind, string> = { fundamentals: 'Fundamentals', concepts: 'Core concepts', math: 'Mathematics', advanced: 'Advanced', applications: 'Applications', lab: 'Laboratory', practice: 'Practice' }
const KIND_UR: Record<ChapterKind, string> = { fundamentals: 'بنیاد', concepts: 'تصور', math: 'ریاضی', advanced: 'اعلیٰ', applications: 'اطلاق', lab: 'لیبارٹری', practice: 'مشق' }
export default function Reader({ content, color, titleEn, Lab }: { content: PlanetContent; color: string; titleEn: string; Lab?: ComponentType }) {
  const [ci, setCi] = useState(0), top = useRef<HTMLDivElement>(null), n = content.chapters.length, ch = content.chapters[ci]
  const ur = content.language === 'ur' || (!content.title && !!content.titleUr)
  const title = ur ? (content.titleUr ?? content.title ?? titleEn) : (content.title ?? titleEn)
  const subtitle = ur ? (content.subtitleUr ?? content.subtitle ?? '') : (content.subtitle ?? '')
  const go = (i: number) => { setCi(Math.max(0, Math.min(n - 1, i))); top.current?.scrollIntoView({ block: 'start' }) }
  useEffect(() => { document.documentElement.style.setProperty('--gc', color); return () => { document.documentElement.style.removeProperty('--gc') } }, [color])
  const toc = (
    <ol className="edu-toc">{content.chapters.map((c, i) => (
      <li key={c.id}><button type="button" aria-current={i === ci ? 'page' : undefined} onClick={() => go(i)}><span className="edu-tn">{i + 1}</span><span>{c.title}</span><em>{(ur ? KIND_UR : KIND_EN)[c.kind]}</em></button></li>))}</ol>)
  return (
    <div className="edu" dir={ur ? 'rtl' : 'ltr'} lang={ur ? 'ur' : 'en'} ref={top}>
      <header className="edu-head">
        <p className="edu-eyebrow" dir="ltr">{titleEn}</p>
        <h1>{title}</h1><p className="edu-sub">{subtitle}</p>
        <p className="edu-intro"><Rich text={content.intro} /></p>
        <div className="edu-progress" role="progressbar" aria-valuemin={1} aria-valuemax={n} aria-valuenow={ci + 1} aria-label={ur ? 'پیش رفت' : 'Reading progress'}><i style={{ width: `${(ci + 1) / n * 100}%` }} /></div>
      </header>
      <div className="edu-layout">
        <aside className="edu-side"><div className="edu-sticky"><div className="edu-sidet">{ur ? 'فہرستِ مضامین' : 'Contents'}</div>{toc}</div></aside>
        <details className="edu-mtoc"><summary>{ur ? 'فہرستِ مضامین' : 'Contents'} — {ur ? 'باب' : 'Chapter'} {ci + 1} / {n}</summary>{toc}</details>
        <article className="edu-main" key={ch.id} aria-labelledby="edu-ch">
          <h2 id="edu-ch"><span className="edu-chn">{ur ? 'باب' : 'Chapter'} {ci + 1}</span>{ch.title}</h2>
          <Blocks blocks={ch.blocks} Lab={Lab} language={ur ? 'ur' : 'en'} />
          <nav className="edu-pager" aria-label={ur ? 'ابواب' : 'Chapters'}>
            <button className="edu-btn" disabled={ci === 0} onClick={() => go(ci - 1)}>{ur ? '→ پچھلا باب' : '← Previous chapter'}</button>
            <button className="edu-btn" disabled={ci === n - 1} onClick={() => go(ci + 1)}>{ur ? 'اگلا باب ←' : 'Next chapter →'}</button>
          </nav>
        </article>
      </div>
    </div>)
}

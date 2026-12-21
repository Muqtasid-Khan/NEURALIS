import '@fontsource/noto-naskh-arabic/arabic-400.css'
import '@fontsource/noto-naskh-arabic/arabic-700.css'
import './edu.css'
import { useEffect, useRef, useState, type ComponentType } from 'react'
import type { PlanetContent, ChapterKind } from '../../content/types'
import Blocks from './Blocks'
import Rich from './Rich'
const KIND: Record<ChapterKind, string> = { fundamentals: 'بنیاد', concepts: 'تصور', math: 'ریاضی', advanced: 'اعلیٰ', applications: 'اطلاق', lab: 'لیبارٹری', practice: 'مشق' }
export default function Reader({ content, color, titleEn, Lab }: { content: PlanetContent; color: string; titleEn: string; Lab?: ComponentType }) {
  const [ci, setCi] = useState(0), top = useRef<HTMLDivElement>(null), n = content.chapters.length, ch = content.chapters[ci]
  const go = (i: number) => { setCi(Math.max(0, Math.min(n - 1, i))); top.current?.scrollIntoView({ block: 'start' }) }
  useEffect(() => { document.documentElement.style.setProperty('--gc', color); return () => { document.documentElement.style.removeProperty('--gc') } }, [color])
  const toc = (
    <ol className="edu-toc">{content.chapters.map((c, i) => (
      <li key={c.id}><button type="button" aria-current={i === ci ? 'page' : undefined} onClick={() => go(i)}><span className="edu-tn">{i + 1}</span><span>{c.title}</span><em>{KIND[c.kind]}</em></button></li>))}</ol>)
  return (
    <div className="edu" dir="rtl" lang="ur" ref={top}>
      <header className="edu-head">
        <p className="edu-eyebrow" dir="ltr">{titleEn}</p>
        <h1>{content.titleUr}</h1><p className="edu-sub">{content.subtitleUr}</p>
        <p className="edu-intro"><Rich text={content.intro} /></p>
        <div className="edu-progress" role="progressbar" aria-valuemin={1} aria-valuemax={n} aria-valuenow={ci + 1} aria-label="پیش رفت"><i style={{ width: `${(ci + 1) / n * 100}%` }} /></div>
      </header>
      <div className="edu-layout">
        <aside className="edu-side"><div className="edu-sticky"><div className="edu-sidet">فہرستِ مضامین</div>{toc}</div></aside>
        <details className="edu-mtoc"><summary>فہرستِ مضامین — باب {ci + 1} / {n}</summary>{toc}</details>
        <article className="edu-main" key={ch.id} aria-labelledby="edu-ch">
          <h2 id="edu-ch"><span className="edu-chn">باب {ci + 1}</span>{ch.title}</h2>
          <Blocks blocks={ch.blocks} Lab={Lab} />
          <nav className="edu-pager" aria-label="ابواب">
            <button className="edu-btn" disabled={ci === 0} onClick={() => go(ci - 1)}>→ پچھلا باب</button>
            <button className="edu-btn" disabled={ci === n - 1} onClick={() => go(ci + 1)}>اگلا باب ←</button>
          </nav>
        </article>
      </div>
    </div>)
}

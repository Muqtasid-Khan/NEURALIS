import type { ComponentType } from 'react'
import type { Block, ContentLanguage } from '../../content/types'
import Rich, { Tex } from './Rich'
import { useReducedMotion } from '../../state/prefs'
import Chart from './Chart'
import Quiz from './Quiz'
const LEVEL: Record<ContentLanguage, Record<'basic'|'intermediate'|'challenge', string>> = {
  en: { basic: 'Basic', intermediate: 'Intermediate', challenge: 'Challenge' },
  ur: { basic: 'بنیادی', intermediate: 'درمیانہ', challenge: 'چیلنج' },
}
const LABELS = {
  en: { definition: 'Definition', example: 'Example', problem: 'Problem:', given: 'Given:', formula: 'Formula / principle:', steps: 'Solution (step by step):', answer: 'Final answer:', interpretation: 'Interpretation:', hint: 'Hint:', reveal: 'Reveal answer' },
  ur: { definition: 'تعریف', example: 'مثال', problem: 'مسئلہ:', given: 'دیا گیا:', formula: 'کلیہ / اصول:', steps: 'حل (مرحلہ وار):', answer: 'حتمی جواب:', interpretation: 'تشریح:', hint: 'اشارہ:', reveal: 'جواب دیکھیں' },
}
const safeHttps = (value: string) => { try { const u = new URL(value); return u.protocol === 'https:' ? u.href : null } catch { return null } }
const safeVideo = (value: string) => { try { const u = new URL(value); return u.protocol === 'https:' && ((u.hostname === 'www.youtube-nocookie.com' && u.pathname.startsWith('/embed/')) || (u.hostname === 'player.vimeo.com' && u.pathname.startsWith('/video/'))) ? u.href : null } catch { return null } }
export default function Blocks({ blocks, Lab, language = 'en' }: { blocks: Block[]; Lab?: ComponentType; language?: ContentLanguage }) {
  return <>{blocks.map((b, i) => <One key={i} b={b} Lab={Lab} language={language} />)}</>
}
function One({ b, Lab, language }: { b: Block; Lab?: ComponentType; language: ContentLanguage }) {
  const l = LABELS[language], reduced = useReducedMotion()
  switch (b.t) {
    case 'p': return <p className="edu-p"><Rich text={b.text} /></p>
    case 'h3': return <h3 className="edu-h3"><Rich text={b.text} /></h3>
    case 'eq': return <div className="edu-eqwrap" data-float="formula">{b.label && <div className="edu-eqlabel"><Rich text={b.label} /></div>}<div dir="ltr" className="edu-eqscroll"><Tex tex={b.tex} display /></div></div>
    case 'def': return <aside className="edu-box" data-k="def" data-float="note"><div className="edu-boxt">{l.definition} · <Rich text={b.term} /></div><div className="edu-boxbody"><Rich text={b.text} /></div></aside>
    case 'note': return <aside className="edu-box" data-k={b.kind} data-float="note"><div className="edu-boxt"><Rich text={b.title} /></div><div className="edu-boxbody"><Rich text={b.text} /></div></aside>
    case 'list': { const L = b.ordered ? 'ol' : 'ul'; return <L className="edu-list">{b.items.map((x, i) => <li key={i}><Rich text={x} /></li>)}</L> }
    case 'table': return <div className="edu-tablewrap"><div className="edu-tcap"><Rich text={b.caption} /></div><div className="edu-scroll"><table className="edu-table"><thead><tr>{b.head.map((h, i) => <th key={i}><Rich text={h} /></th>)}</tr></thead><tbody>{b.rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j}><Rich text={c} /></td>)}</tr>)}</tbody></table></div></div>
    case 'chart': return <Chart spec={b.chart} />
    case 'example': return <section className="edu-example" data-float="note"><h4><span>{l.example}</span> <Rich text={b.title} /></h4>
      <div className="edu-ex-row"><b>{l.problem}</b><div className="edu-ex-body"><Rich text={b.problem} /></div></div>
      <div className="edu-ex-row"><b>{l.given}</b><div className="edu-ex-body"><ul className="edu-list">{b.given.map((g, i) => <li key={i}><Rich text={g} /></li>)}</ul></div></div>
      <div className="edu-ex-row"><b>{l.formula}</b><div className="edu-ex-body edu-ex-formula" dir="ltr"><div className="edu-eqscroll"><Tex tex={b.formula} display /></div></div></div>
      <div className="edu-ex-row"><b>{l.steps}</b><div className="edu-ex-body"><ol className="edu-list">{b.steps.map((s, i) => <li key={i}><Rich text={s} /></li>)}</ol></div></div>
      <div className="edu-answer"><b>{l.answer}</b> <Rich text={b.answer} /></div><div className="edu-ex-row"><b>{l.interpretation}</b><div className="edu-ex-body"><Rich text={b.interpretation} /></div></div></section>
    case 'code': return <figure className="edu-code" data-float="note">{b.caption && <figcaption><Rich text={b.caption} /></figcaption>}<pre dir="ltr"><code>{b.code}</code></pre></figure>
    case 'details': return <details className="edu-details"><summary><Rich text={b.summary} /></summary><div><Blocks blocks={b.blocks} Lab={Lab} language={language} /></div></details>
    case 'quiz': return <Quiz items={b.items} language={language} />
    case 'exercises': return <ol className="edu-ex-list">{b.items.map((e, i) => <li key={i}><div className="edu-exh"><span className="edu-lvl" data-l={e.level}>{LEVEL[language][e.level]}</span></div><div><Rich text={e.q} /></div>
      {e.hint && <p className="edu-hint">{l.hint} <Rich text={e.hint} /></p>}<details className="edu-details inline"><summary>{l.reveal}</summary><div><Rich text={e.answer} /></div></details></li>)}</ol>
    case 'lab': return Lab ? <div className="edu-lab" dir="ltr" data-float="application"><Lab /></div> : null
    case 'refs': return <ul className="edu-refs" dir="ltr">{b.items.map((x, i) => <li key={i}>{x}</li>)}</ul>
    case 'image': { const src = safeHttps(b.src); return src ? <figure className="edu-media" data-float="note"><img src={src} alt={b.alt} loading="lazy" decoding="async"/>{b.caption && <figcaption><Rich text={b.caption}/></figcaption>}</figure> : <p className="edu-box" role="note">Image unavailable: use a valid HTTPS image URL.</p> }
    case 'video': { const src = safeVideo(b.src); return src ? <figure className="edu-media" data-float="note"><div className="edu-video"><iframe src={src} title={b.title || 'Lesson video'} loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowFullScreen referrerPolicy="strict-origin-when-cross-origin"/></div>{b.caption && <figcaption><Rich text={b.caption}/></figcaption>}</figure> : <p className="edu-box" role="note">Video unavailable: use a YouTube privacy-enhanced embed or Vimeo player URL.</p> }
    case 'pdf': { const src = safeHttps(b.src); return src ? <section className="edu-pdf" data-float="note"><div className="edu-pdf-head"><b>{b.title || 'PDF resource'}</b><a href={src} target="_blank" rel="noreferrer">Open PDF ↗</a></div><iframe src={src} title={b.title || 'PDF document'} loading="lazy"/></section> : <p className="edu-box" role="note">PDF unavailable: use a valid HTTPS document URL.</p> }
    case 'columns': return <div className="edu-columns">{b.columns.map((col, i) => <section className="edu-column" data-float="note" key={i}>{col.title && <h4>{col.title}</h4>}<Blocks blocks={col.blocks} Lab={Lab} language={language}/></section>)}</div>
    case 'motion': return <div className={reduced ? 'edu-motion' : 'edu-motion edu-motion-' + b.effect}><Blocks blocks={b.blocks} Lab={Lab} language={language}/></div>
  }
}

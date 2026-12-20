import type { ComponentType } from 'react'
import type { Block } from '../../content/types'
import Rich, { Tex } from './Rich'
import Chart from './Chart'
import Quiz from './Quiz'
const LEVEL = { basic: 'بنیادی', intermediate: 'درمیانہ', challenge: 'چیلنج' }
export default function Blocks({ blocks, Lab }: { blocks: Block[]; Lab?: ComponentType }) {
  return <>{blocks.map((b, i) => <One key={i} b={b} Lab={Lab} />)}</>
}
function One({ b, Lab }: { b: Block; Lab?: ComponentType }) {
  switch (b.t) {
    case 'p': return <p className="edu-p"><Rich text={b.text} /></p>
    case 'h3': return <h3 className="edu-h3"><Rich text={b.text} /></h3>
    case 'eq': return <div className="edu-eqwrap">{b.label && <div className="edu-eqlabel"><Rich text={b.label} /></div>}<div dir="ltr" className="edu-eqscroll"><Tex tex={b.tex} display /></div></div>
    case 'def': return <aside className="edu-box" data-k="def"><div className="edu-boxt">تعریف · <Rich text={b.term} /></div><Rich text={b.text} /></aside>
    case 'note': return <aside className="edu-box" data-k={b.kind}><div className="edu-boxt"><Rich text={b.title} /></div><Rich text={b.text} /></aside>
    case 'list': { const L = b.ordered ? 'ol' : 'ul'; return <L className="edu-list">{b.items.map((x, i) => <li key={i}><Rich text={x} /></li>)}</L> }
    case 'table': return (
      <div className="edu-tablewrap"><div className="edu-tcap"><Rich text={b.caption} /></div>
        <div className="edu-scroll"><table className="edu-table"><thead><tr>{b.head.map((h, i) => <th key={i}><Rich text={h} /></th>)}</tr></thead>
          <tbody>{b.rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j}><Rich text={c} /></td>)}</tr>)}</tbody></table></div></div>)
    case 'chart': return <Chart spec={b.chart} />
    case 'example': return (
      <section className="edu-example"><h4><span>مثال</span> <Rich text={b.title} /></h4>
        <div className="edu-ex-row"><b>مسئلہ:</b> <Rich text={b.problem} /></div>
        <div className="edu-ex-row"><b>دیا گیا:</b><ul className="edu-list">{b.given.map((g, i) => <li key={i}><Rich text={g} /></li>)}</ul></div>
        <div className="edu-ex-row"><b>کلیہ / اصول:</b><div dir="ltr" className="edu-eqscroll"><Tex tex={b.formula} display /></div></div>
        <div className="edu-ex-row"><b>حل (مرحلہ وار):</b><ol className="edu-list">{b.steps.map((s, i) => <li key={i}><Rich text={s} /></li>)}</ol></div>
        <div className="edu-answer"><b>حتمی جواب:</b> <Rich text={b.answer} /></div>
        <div className="edu-ex-row"><b>تشریح:</b> <Rich text={b.interpretation} /></div></section>)
    case 'code': return <figure className="edu-code">{b.caption && <figcaption><Rich text={b.caption} /></figcaption>}<pre dir="ltr"><code>{b.code}</code></pre></figure>
    case 'details': return <details className="edu-details"><summary><Rich text={b.summary} /></summary><div><Blocks blocks={b.blocks} Lab={Lab} /></div></details>
    case 'quiz': return <Quiz items={b.items} />
    case 'exercises': return (
      <ol className="edu-ex-list">{b.items.map((e, i) => (
        <li key={i}><div className="edu-exh"><span className="edu-lvl" data-l={e.level}>{LEVEL[e.level]}</span></div><div><Rich text={e.q} /></div>
          {e.hint && <p className="edu-hint">اشارہ: <Rich text={e.hint} /></p>}
          <details className="edu-details inline"><summary>جواب دیکھیں</summary><div><Rich text={e.answer} /></div></details></li>))}</ol>)
    case 'lab': return Lab ? <div className="edu-lab" dir="ltr"><Lab /></div> : null
    case 'refs': return <ul className="edu-refs" dir="ltr">{b.items.map((x, i) => <li key={i}>{x}</li>)}</ul>
  }
}

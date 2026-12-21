import { useState } from 'react'
import type { QuizItem } from '../../content/types'
import Rich from './Rich'
export default function Quiz({ items }: { items: QuizItem[] }) {
  const [ans, setAns] = useState<Record<number, number>>({})
  const done = Object.keys(ans).length, score = items.filter((q, i) => ans[i] === q.correct).length
  return (
    <div className="edu-quiz">
      <div className="edu-score" role="status" aria-live="polite">جوابات: {done} / {items.length} · درست: <b dir="ltr">{score}</b>{done === items.length && <> — نتیجہ: <b dir="ltr">{Math.round(score / items.length * 100)}%</b></>}
        {done > 0 && <button className="edu-btn" onClick={() => setAns({})}>دوبارہ شروع کریں</button>}</div>
      {items.map((q, i) => { const a = ans[i], answered = a !== undefined
        return (
          <fieldset key={i} className="edu-q"><legend><span className="edu-qn">{i + 1}</span><Rich text={q.q} /></legend>
            {q.options.map((o, j) => { const state = !answered ? '' : j === q.correct ? 'ok' : j === a ? 'bad' : ''
              return <button key={j} type="button" disabled={answered} data-state={state} aria-pressed={a === j} onClick={() => setAns({ ...ans, [i]: j })} className="edu-opt"><Rich text={o} /></button> })}
            {answered && <p className="edu-why" data-ok={a === q.correct}><b>{a === q.correct ? 'درست! ' : 'درست جواب اور وضاحت: '}</b><Rich text={q.why} /></p>}
          </fieldset>) })}
    </div>)
}

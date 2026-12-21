import { useState } from 'react'
import type { QuizItem, ContentLanguage } from '../../content/types'
import Rich from './Rich'
const UI = {
  en: { answered: 'Answered', correct: 'Correct', result: 'Result', restart: 'Restart quiz', right: 'Correct!', explain: 'Correct answer and explanation:' },
  ur: { answered: 'جوابات', correct: 'درست', result: 'نتیجہ', restart: 'دوبارہ شروع کریں', right: 'درست! ', explain: 'درست جواب اور وضاحت: ' },
}
export default function Quiz({ items, language = 'en' }: { items: QuizItem[]; language?: ContentLanguage }) {
  const [ans, setAns] = useState<Record<number, number>>({})
  const done = Object.keys(ans).length, score = items.filter((q, i) => ans[i] === q.correct).length, ui = UI[language]
  return <div className="edu-quiz">
    <div className="edu-score" role="status" aria-live="polite">{ui.answered}: {done} / {items.length} · {ui.correct}: <b dir="ltr">{score}</b>{done === items.length && <> — {ui.result}: <b dir="ltr">{Math.round(score / items.length * 100)}%</b></>}
      {done > 0 && <button className="edu-btn" onClick={() => setAns({})}>{ui.restart}</button>}</div>
    {items.map((q, i) => { const a = ans[i], answered = a !== undefined
      return <fieldset key={i} className="edu-q"><legend><span className="edu-qn">{i + 1}</span><Rich text={q.q} /></legend>
        {q.options.map((o, j) => { const state = !answered ? '' : j === q.correct ? 'ok' : j === a ? 'bad' : ''
          return <button key={j} type="button" disabled={answered} data-state={state} aria-pressed={a === j} onClick={() => setAns({ ...ans, [i]: j })} className="edu-opt"><Rich text={o} /></button> })}
        {answered && <p className="edu-why" data-ok={a === q.correct}><b>{a === q.correct ? ui.right : ui.explain}</b><Rich text={q.why} /></p>}
      </fieldset> })}
  </div>
}

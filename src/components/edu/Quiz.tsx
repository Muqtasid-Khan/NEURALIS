import { useState } from 'react'
import type { QuizItem, ContentLanguage } from '../../content/types'
import Rich from './Rich'
import { audio } from '../../audio'

const UI = {
  en: { answered: 'Answered', correct: 'Correct', result: 'Result', restart: 'Restart quiz', right: 'Correct', review: 'Review the reasoning', explain: 'Correct answer and explanation', progress: 'Checkpoint progress' },
  ur: { answered: 'جوابات', correct: 'درست', result: 'نتیجہ', restart: 'دوبارہ شروع کریں', right: 'درست', review: 'وضاحت دیکھیں', explain: 'درست جواب اور وضاحت', progress: 'پیش رفت' },
}

export default function Quiz({ items, language = 'en' }: { items: QuizItem[]; language?: ContentLanguage }) {
  const [ans, setAns] = useState<Record<number, number>>({})
  const done = Object.keys(ans).length
  const score = items.filter((q, i) => ans[i] === q.correct).length
  const complete = done === items.length
  const ui = UI[language]
  // A correct choice earns a soft chime; finishing the whole checkpoint resolves into a warmer arpeggio.
  const answer = (i: number, j: number, q: QuizItem) => {
    setAns(prev => ({ ...prev, [i]: j }))
    if (done === items.length - 1) audio.playSfx('complete')
    else if (j === q.correct) audio.playSfx('correct')
  }
  return <div className="edu-quiz ns-quiz">
    <div className="ns-quiz-head">
      <div>
        <span className="ns-bar-label">{ui.progress}</span>
        <b>{done}<i> / </i>{items.length}</b>
      </div>
      <div className="ns-quiz-meter" role="progressbar" aria-valuemin={0} aria-valuemax={items.length} aria-valuenow={done} aria-label={ui.answered}>
        <i style={{ width: `${items.length ? done / items.length * 100 : 0}%` }} />
      </div>
      <div className="ns-quiz-score" role="status" aria-live="polite">
        <span>{ui.correct}: <b dir="ltr">{score}</b></span>
        {complete && <em>{ui.result}: <b dir="ltr">{Math.round(score / items.length * 100)}%</b></em>}
        {done > 0 && <button type="button" className="ns-btn ns-btn-quiet" onClick={() => setAns({})}>{ui.restart}</button>}
      </div>
    </div>
    <ol className="ns-quiz-list">
      {items.map((q, i) => {
        const a = ans[i], answered = a !== undefined, ok = a === q.correct
        return <li key={i}><fieldset className="ns-qcard ns-quiz-q" data-answered={answered || undefined} data-revealed={answered || undefined}>
          <legend className="ns-quiz-legend"><span className="ns-qnum" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span><span className="ns-qtext"><Rich text={q.q} /></span></legend>
          <div className="ns-options">
            {q.options.map((o, j) => {
              const state = !answered ? undefined : j === q.correct ? 'ok' : j === a ? 'bad' : 'dim'
              return <button key={j} type="button" disabled={answered} data-state={state} aria-pressed={a === j} onClick={() => answer(i, j, q)} className="ns-option ns-option-btn">
                <span className="ns-option-key" aria-hidden="true">{String.fromCharCode(65 + j)}</span>
                <span className="ns-option-text"><Rich text={o} /></span>
                <span className="ns-option-mark" aria-hidden="true" />
              </button>
            })}
          </div>
          {answered && <div className="ns-feedback" data-ok={ok} role="status">
            <div className="ns-feedback-title">{ok ? ui.right : ui.explain}</div>
            {!ok && <p className="ns-feedback-answer"><Rich text={q.options[q.correct]} /></p>}
            <p className="ns-feedback-why"><Rich text={q.why} /></p>
          </div>}
        </fieldset></li>
      })}
    </ol>
    {complete && <div className="ns-quiz-summary" role="status"><span className="ns-overline">CHECKPOINT COMPLETE</span><b>{score} / {items.length}</b><span>{Math.round(score / items.length * 100)}%</span></div>}
  </div>
}

import { useEffect, useMemo, useState } from 'react'
import { isRight, loadResults, saveResult, clearResults, parseNumeric } from '../../content/progress'
import { GUIDES } from '../../content/registry'
import { questionsOf, sheet, type Question } from '../../content/questions'
import Rich from '../edu/Rich'
import { audio } from '../../audio'

const LEVEL_ORDER = ['concept', 'basic', 'intermediate', 'challenge'] as const
const LEVEL_LABEL: Record<string, string> = {
  all: 'All levels', concept: 'Concept', basic: 'Basic', intermediate: 'Intermediate', challenge: 'Challenge',
}
const LEVEL_NOTE: Record<string, string> = {
  all: 'Every question in this planet bank',
  concept: 'Concept checks embedded in the reading',
  basic: 'Foundational calculations and definitions',
  intermediate: 'Multi-step application and interpretation',
  challenge: 'Derivation, design and edge cases',
}
const pretty = (id: string) => id.replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase())

export default function Assessment({ id }: { id: string }) {
  const [data, setData] = useState<{ title: string; qs: Question[] }>()
  const [failed, setFailed] = useState(false)
  const [exam, setExam] = useState(false)
  const [level, setLevel] = useState('all')
  const [pick, setPick] = useState<Record<string, number>>({})
  const [done, setDone] = useState(false)
  const [shown, setShown] = useState<Record<string, boolean>>({})
  const [typed, setTyped] = useState<Record<string, string>>({})
  const [history, setHistory] = useState(loadResults)

  useEffect(() => {
    let live = true
    setData(undefined); setFailed(false); setExam(false); setLevel('all')
    setPick({}); setDone(false); setShown({}); setTyped({})
    GUIDES[id]?.en()
      .then(m => { if (live) setData({ title: m.default.title ?? id, qs: questionsOf(m.default) }) })
      .catch(() => { if (live) setFailed(true) })
    return () => { live = false }
  }, [id])

  const levels = useMemo(() => {
    const present = new Set(data?.qs.map(q => q.level) ?? [])
    const ordered = LEVEL_ORDER.filter(l => present.has(l))
    const extras = [...present].filter(l => !LEVEL_ORDER.includes(l as typeof LEVEL_ORDER[number])).sort()
    return ['all', ...ordered, ...extras]
  }, [data])

  const qs = useMemo(() => data?.qs.filter(q => level === 'all' || q.level === level) ?? [], [data, level])
  const graded = useMemo(() => qs.filter(q => q.type === 'choice' || q.value !== undefined), [qs])
  const right = graded.filter(q => q.type === 'choice'
    ? pick[q.id] === q.correct
    : isRight(typed[q.id] ?? '', q.value!, q.tol, q.relTol)).length
  const answeredGraded = graded.filter(q => q.type === 'choice' ? pick[q.id] !== undefined : (typed[q.id] ?? '').trim() !== '').length
  const showResult = done || (!exam && answeredGraded > 0)
  const percent = graded.length ? Math.round(right / graded.length * 100) : 0

  useEffect(() => {
    if (!data || level !== 'all' || !(done || (!exam && answeredGraded > 0))) return
    saveResult(id, { score: right, total: graded.length, percent, level: 'all', updatedAt: new Date().toISOString() })
    setHistory(loadResults())
  }, [id, data, level, done, exam, answeredGraded, right, graded.length, percent])

  if (failed) return <section id="assessment" className="ns-assess"><p role="alert" className="ns-empty">The questions could not load. Reload the page.</p></section>
  if (!data?.qs.length) return null

  const restart = () => { setPick({}); setDone(false); setShown({}); setTyped({}) }
  const chooseMode = (next: boolean) => { if (next === exam) return; setExam(next); restart() }
  const file = (answers: boolean) => 'data:text/plain;charset=utf-8,' + encodeURIComponent(sheet(data.title, data.qs, answers))
  const breakdown = levels.filter(l => l !== 'all' && l !== 'concept').map(l => {
    const g = data.qs.filter(q => q.level === l && (q.type === 'choice' || q.value !== undefined))
    const r = g.filter(q => q.type === 'choice' ? pick[q.id] === q.correct : isRight(typed[q.id] ?? '', q.value!, q.tol, q.relTol)).length
    return { level: l, right: r, total: g.length }
  }).filter(x => x.total > 0)

  return <section id="assessment" className="ns-assess" aria-labelledby="ns-assess-title">
    <header className="ns-assess-head">
      <div>
        <p className="ns-overline">EXAMINATION HALL</p>
        <h2 id="ns-assess-title">Assessment</h2>
        <p className="ns-assess-lede">A calm, rigorous check of understanding. Choose a level, answer at your own pace, and read the worked reasoning after each response.</p>
      </div>
      <div className="ns-mode" role="radiogroup" aria-label="Assessment mode">
        <label className="ns-mode-opt"><input type="radio" name={`mode-${id}`} checked={!exam} onChange={() => chooseMode(false)} /><span>Practice</span></label>
        <label className="ns-mode-opt"><input type="radio" name={`mode-${id}`} checked={exam} onChange={() => chooseMode(true)} /><span>Examination</span></label>
      </div>
    </header>

    <div className="ns-assess-bar">
      <div className="ns-level-wrap">
        <span className="ns-bar-label">Difficulty</span>
        <div className="ns-level" role="radiogroup" aria-label="Difficulty level">
          {levels.map(l => <label key={l} className="ns-level-opt" title={LEVEL_NOTE[l] ?? 'Authored difficulty band'}>
            <input type="radio" name={`level-${id}`} checked={level === l} onChange={() => { setLevel(l); restart() }} />
            <span>{LEVEL_LABEL[l] ?? pretty(l)}<em>{l === 'all' ? data.qs.length : data.qs.filter(q => q.level === l).length}</em></span>
          </label>)}
        </div>
        <p className="ns-level-note">{LEVEL_NOTE[level] ?? 'Authored difficulty band'}. {exam ? 'Feedback is withheld until you submit.' : 'Answers reveal explanations immediately.'}</p>
      </div>
      <div className="ns-progress" aria-label={`${answeredGraded} of ${graded.length} gradable questions answered`}>
        <div className="ns-progress-top"><span>Progress</span><b>{answeredGraded}<i>/</i>{graded.length}</b></div>
        <div className="ns-progress-track" role="progressbar" aria-valuemin={0} aria-valuemax={graded.length} aria-valuenow={answeredGraded}><i style={{ width: `${graded.length ? answeredGraded / graded.length * 100 : 0}%` }} /></div>
        <span className="ns-progress-note">{graded.length} automatically graded · {qs.length - graded.length} written</span>
      </div>
    </div>

    {id === 'progress' && <div className="ns-history">
      <div className="ns-history-head"><div><span className="ns-bar-label">Saved on this device</span><h3>Assessment record</h3></div>
        {Object.keys(history).length > 0 && <button type="button" className="ns-btn ns-btn-quiet" onClick={() => { clearResults(); setHistory({}) }}>Clear saved results</button>}</div>
      {Object.keys(history).length ? <ul className="ns-history-list">{Object.entries(history).map(([k, v]) => <li key={k}>
        <span>{pretty(k)}</span><b>{v.score} / {v.total}</b><em>{v.percent ?? (v.total ? Math.round(v.score / v.total * 100) : 0)}%</em>
      </li>)}</ul> : <p className="ns-empty">No saved results yet. Answer a question on any planet and your score will appear here.</p>}
    </div>}

    <ol className="ns-qlist">
      {qs.map((q, i) => {
        const choice = q.type === 'choice'
        const selected = pick[q.id]
        const numericValue = q.value !== undefined
        const typedValue = typed[q.id] ?? ''
        const numericCorrect = numericValue && isRight(typedValue, q.value!, q.tol, q.relTol)
        const correct = choice ? selected === q.correct : numericValue ? numericCorrect : false
        const attempted = choice ? selected !== undefined : numericValue ? typedValue.trim() !== '' : false
        const reveal = done || (!exam && (shown[q.id] || (choice && selected !== undefined) || (numericValue && typedValue.trim() !== '')))
        return <li key={q.id} className="ns-qcard" data-answered={attempted || undefined} data-revealed={reveal || undefined}>
          <div className="ns-qhead">
            <span className="ns-qnum" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
            <span className="ns-qmeta">{LEVEL_LABEL[q.level] ?? pretty(q.level)} · {choice ? 'Multiple choice' : numericValue ? 'Numerical answer' : 'Written response'}</span>
            {done && <span className="ns-qmark" data-ok={correct}>{choice || numericValue ? (correct ? 'Correct' : 'Incorrect') : 'Review'}</span>}
          </div>
          <div className="ns-qtext"><Rich text={q.text} /></div>

          {choice && <div className="ns-options" role="radiogroup" aria-label={`Question ${i + 1} options`}>
            {q.options.map((o, k) => {
              const state = !reveal ? undefined : k === q.correct ? 'ok' : k === selected ? 'bad' : 'dim'
              return <label key={k} className="ns-option" data-state={state}>
                <input type="radio" name={`${id}-${q.id}`} checked={selected === k} disabled={done} onChange={() => { setPick(p => ({ ...p, [q.id]: k })); if (!exam && k === q.correct) audio.playSfx('correct') }} />
                <span className="ns-option-key" aria-hidden="true">{String.fromCharCode(65 + k)}</span>
                <span className="ns-option-text"><Rich text={o} /></span>
                <span className="ns-option-mark" aria-hidden="true" />
              </label>
            })}
          </div>}

          {numericValue && <div className="ns-numeric">
            <label htmlFor={`num-${id}-${q.id}`}>Your numerical answer</label>
            <div className="ns-numeric-row">
              <input id={`num-${id}-${q.id}`} className="ns-input" inputMode="decimal" autoComplete="off" spellCheck={false}
                placeholder="e.g. 0.154 or 1.54e-1" value={typedValue} disabled={done}
                aria-invalid={typedValue.trim() !== '' && parseNumeric(typedValue) === null}
                onChange={e => { setTyped(t => ({ ...t, [q.id]: e.target.value })); setShown(s => ({ ...s, [q.id]: false })) }} />
              {!exam && <button type="button" className="ns-btn ns-btn-quiet" onClick={() => { if (!shown[q.id] && numericCorrect) audio.playSfx('correct'); setShown(s => ({ ...s, [q.id]: !s[q.id] })) }}>{shown[q.id] ? 'Hide check' : 'Check answer'}</button>}
            </div>
            <p className="ns-hint">{typedValue.trim() !== '' && parseNumeric(typedValue) === null ? 'Enter a finite decimal or scientific-notation number.' : 'Decimals, negative signs and scientific notation are accepted. Rounding within the stated tolerance earns credit.'}</p>
          </div>}

          {!choice && !numericValue && !exam && <button type="button" className="ns-btn ns-btn-quiet ns-reveal" onClick={() => setShown(s => ({ ...s, [q.id]: !s[q.id] }))}>{shown[q.id] ? 'Hide model answer' : 'Reveal model answer'}</button>}

          {reveal && <div className="ns-feedback" data-ok={attempted ? correct : undefined} role="status">
            <div className="ns-feedback-title">{choice || numericValue ? (attempted ? (correct ? 'Correct' : 'Not yet correct') : 'Worked answer') : 'Model answer'}</div>
            <p className="ns-feedback-answer"><Rich text={q.answer} /></p>
            {q.why && <p className="ns-feedback-why"><Rich text={q.why} /></p>}
          </div>}
        </li>
      })}
    </ol>

    <div className="ns-assess-foot">
      {exam && !done && <button type="button" className="ns-btn ns-btn-primary" onClick={() => { setDone(true); audio.playSfx('complete') }}>Submit examination</button>}
      <button type="button" className="ns-btn" onClick={restart}>{done ? 'Start again' : 'Reset answers'}</button>
      <span className="ns-foot-spacer" />
      <a className="ns-btn ns-btn-quiet" download={`${id}-questions.txt`} href={file(false)}>Question sheet</a>
      <a className="ns-btn ns-btn-quiet" download={`${id}-answers.txt`} href={file(true)}>Answer sheet</a>
    </div>

    {showResult && <div className="ns-result" role="status" aria-live="polite">
      <div className="ns-result-score">
        <span className="ns-overline">ATTEMPT SUMMARY</span>
        <strong>{right}<i>/</i>{graded.length}</strong>
        <span>{percent}% on automatically graded questions</span>
      </div>
      <div className="ns-result-detail">
        <div className="ns-result-track"><i style={{ width: `${percent}%` }} /></div>
        <p>{done ? 'Examination submitted. Written responses are not auto-scored; compare them with the model answers above.' : 'Practice attempt in progress. Explanations appear beneath each attempted question.'}</p>
        {breakdown.length > 0 && <ul className="ns-breakdown">{breakdown.map(b => <li key={b.level}><span>{LEVEL_LABEL[b.level] ?? pretty(b.level)}</span><b>{b.right} / {b.total}</b></li>)}</ul>}
      </div>
    </div>}
  </section>
}

import { useEffect, useState } from 'react'
import { isRight, loadResults, saveResult, clearResults } from '../../content/progress'
import { GUIDES } from '../../content/registry'
import { questionsOf, sheet, type Question } from '../../content/questions'
const btn = { minHeight: 44, padding: '0 14px', border: '1px solid currentColor', borderRadius: 10, margin: '0 8px 8px 0', display: 'inline-flex', alignItems: 'center' }
export default function Assessment({ id }: { id: string }) {
  const [data, setData] = useState<{ title: string; qs: Question[] }>(), [failed, setFailed] = useState(false)
  const [exam, setExam] = useState(false), [level, setLevel] = useState('all'), [pick, setPick] = useState<Record<string, number>>({}), [done, setDone] = useState(false), [shown, setShown] = useState<Record<string, boolean>>({}), [typed, setTyped] = useState<Record<string, string>>({}), [history, setHistory] = useState(loadResults)
  useEffect(() => { let live = true; GUIDES[id]?.en().then(m => { if (live) setData({ title: m.default.title ?? id, qs: questionsOf(m.default) }) }).catch(() => live && setFailed(true)); return () => { live = false } }, [id])
  const graded = data?.qs.filter(q => (level === 'all' || q.level === level) && (q.type === 'choice' || q.value !== undefined)) ?? []
  const right = graded.filter(q => q.type === 'choice' ? pick[q.id] === q.correct : isRight(typed[q.id] ?? '', q.value!, q.tol)).length
  const answered = graded.some(q => pick[q.id] !== undefined || shown[q.id])
  useEffect(() => { if (level === 'all' && (done || (!exam && answered))) saveResult(id, { score: right, total: graded.length }) }, [id, level, done, exam, answered, right, graded.length])
  if (failed) return <p role="alert">The questions could not load. Reload the page.</p>
  if (!data?.qs.length) return null
  const qs = data.qs.filter(q => level === 'all' || q.level === level)
  const restart = () => { setPick({}); setDone(false); setShown({}); setTyped({}) }
  const file = (answers: boolean) => 'data:text/plain;charset=utf-8,' + encodeURIComponent(sheet(data.title, data.qs, answers))
  return <section style={{ maxWidth: 960, margin: '24px auto', padding: '0 16px', overflowWrap: 'anywhere' }}>
    <h2>Assessment</h2>
    <button type="button" style={btn} aria-pressed={exam} onClick={() => { setExam(!exam); restart() }}>{exam ? 'Examination mode' : 'Practice mode'}</button>
    <label style={{ marginRight: 8 }}>Level <select value={level} onChange={e => { setLevel(e.target.value); restart() }} style={{ color: '#000' }}>{['all', ...new Set(data.qs.map(q => q.level))].map(l => <option key={l}>{l}</option>)}</select></label>
    {id === 'progress' && <div><h3>Saved results on this device</h3>
      {Object.keys(history).length ? <ul>{Object.entries(history).map(([k, v]) => <li key={k}>{k}: {v.score} / {v.total}</li>)}</ul> : <p>No saved results yet.</p>}
      <button type="button" style={btn} onClick={() => { clearResults(); setHistory({}) }}>Clear saved results</button></div>}
    <ol>{qs.map(q => { const reveal = done || (!exam && (shown[q.id] || pick[q.id] !== undefined)); return <li key={q.id} style={{ marginBottom: 16 }}>
      <p>{q.text}</p>
      {q.options.map((o, k) => <label key={o} style={{ display: 'block', minHeight: 32 }}><input type="radio" name={q.id} checked={pick[q.id] === k} disabled={done} onChange={() => setPick({ ...pick, [q.id]: k })} /> {o}</label>)}
      {q.value !== undefined && <label>Your number <input inputMode="decimal" value={typed[q.id] ?? ''} disabled={done} onChange={e => { setTyped({ ...typed, [q.id]: e.target.value }); setShown({ ...shown, [q.id]: false }) }} style={{ color: '#000', width: 120, minHeight: 32, marginRight: 8 }} /></label>}
      {q.type === 'written' && !exam && <button type="button" style={btn} onClick={() => setShown({ ...shown, [q.id]: !shown[q.id] })}>{shown[q.id] ? 'Hide answer' : q.value !== undefined ? 'Check answer' : 'Show answer'}</button>}
      {reveal && <p role="status"><strong>{q.type === 'choice' ? (pick[q.id] === q.correct ? 'Correct. ' : 'Answer: ') : q.value !== undefined ? (isRight(typed[q.id] ?? '', q.value, q.tol) ? 'Correct. ' : 'Not correct. ') : 'Model answer: '}</strong>{q.answer}. {q.why}</p>}
    </li> })}</ol>
    {exam && !done && <button type="button" style={btn} onClick={() => setDone(true)}>Submit</button>}
    {(done || (!exam && answered)) && <p><strong>Score: {right} / {graded.length}</strong>{done ? '. Mark written explanations against the model answers.' : ''}</p>}
    <button type="button" style={btn} onClick={restart}>Reset</button>
    <a style={btn} download={`${id}-questions.txt`} href={file(false)}>Question sheet</a>
    <a style={btn} download={`${id}-answers.txt`} href={file(true)}>Answer sheet</a>
  </section>
}

import { useEffect, useState } from 'react'
import { GUIDES } from '../../content/registry'
import { questionsOf, sheet, type Question } from '../../content/questions'
const btn = { minHeight: 44, padding: '0 14px', border: '1px solid currentColor', borderRadius: 10, margin: '0 8px 8px 0', display: 'inline-flex', alignItems: 'center' }
export default function Assessment({ id }: { id: string }) {
  const [data, setData] = useState<{ title: string; qs: Question[] }>(), [failed, setFailed] = useState(false)
  const [exam, setExam] = useState(false), [level, setLevel] = useState('all'), [pick, setPick] = useState<Record<string, number>>({}), [done, setDone] = useState(false), [shown, setShown] = useState<Record<string, boolean>>({})
  useEffect(() => { let live = true; GUIDES[id]?.en().then(m => { if (live) setData({ title: m.default.title ?? id, qs: questionsOf(m.default) }) }).catch(() => live && setFailed(true)); return () => { live = false } }, [id])
  if (failed) return <p role="alert">The questions could not load. Reload the page.</p>
  if (!data?.qs.length) return null
  const qs = data.qs.filter(q => level === 'all' || q.level === level), choice = qs.filter(q => q.type === 'choice')
  const score = choice.filter(q => pick[q.id] === q.correct).length, restart = () => { setPick({}); setDone(false); setShown({}) }
  const file = (answers: boolean) => 'data:text/plain;charset=utf-8,' + encodeURIComponent(sheet(data.title, data.qs, answers))
  return <section style={{ maxWidth: 960, margin: '24px auto', padding: '0 16px', overflowWrap: 'anywhere' }}>
    <h2>Assessment</h2>
    <button type="button" style={btn} aria-pressed={exam} onClick={() => { setExam(!exam); restart() }}>{exam ? 'Examination mode' : 'Practice mode'}</button>
    <label style={{ marginRight: 8 }}>Level <select value={level} onChange={e => { setLevel(e.target.value); restart() }} style={{ color: '#000' }}>{['all', ...new Set(data.qs.map(q => q.level))].map(l => <option key={l}>{l}</option>)}</select></label>
    <ol>{qs.map(q => { const reveal = done || (!exam && (shown[q.id] || pick[q.id] !== undefined)); return <li key={q.id} style={{ marginBottom: 16 }}>
      <p>{q.text}</p>
      {q.options.map((o, k) => <label key={o} style={{ display: 'block', minHeight: 32 }}><input type="radio" name={q.id} checked={pick[q.id] === k} disabled={done} onChange={() => setPick({ ...pick, [q.id]: k })} /> {o}</label>)}
      {q.type === 'written' && !exam && <button type="button" style={btn} onClick={() => setShown({ ...shown, [q.id]: !shown[q.id] })}>{shown[q.id] ? 'Hide answer' : 'Show answer'}</button>}
      {reveal && <p role="status"><strong>{q.type === 'choice' ? (pick[q.id] === q.correct ? 'Correct. ' : 'Answer: ') : 'Model answer: '}</strong>{q.answer}. {q.why}</p>}
    </li> })}</ol>
    {exam && !done && <button type="button" style={btn} onClick={() => setDone(true)}>Submit</button>}
    {(done || (!exam && choice.some(q => pick[q.id] !== undefined))) && <p><strong>Multiple-choice score: {score} / {choice.length}</strong>{done ? '. Mark written answers against the model answers.' : ''}</p>}
    <button type="button" style={btn} onClick={restart}>Reset</button>
    <a style={btn} download={`${id}-questions.txt`} href={file(false)}>Question sheet</a>
    <a style={btn} download={`${id}-answers.txt`} href={file(true)}>Answer sheet</a>
  </section>
}

import { Link } from 'react-router-dom'
import { TOPICS, GROUPS } from '../data/topics'
export default function Home() {
  return (
    <div>
      <header className="grid-bg border-b" style={{borderColor:'var(--line)'}}>
        <div className="max-w-5xl mx-auto px-6 py-20">
          <h1 className="font-display text-5xl md:text-7xl leading-tight max-w-3xl">From Mathematics to Machine Intelligence.</h1>
          <p className="mt-6 max-w-xl text-lg" style={{color:'var(--muted)'}}>
            NOESITARA is an interactive laboratory for the 19 topics of MATH 461. Algorithms are implemented from scratch and every result is computed live.
          </p>
          <Link to="/readiness" className="inline-block mt-8 px-5 py-3 rounded font-semibold bg-teal text-midnight">Check build status</Link>
        </div>
      </header>
      <section className="max-w-5xl mx-auto px-6 py-12 grid md:grid-cols-2 gap-8">
        {Object.entries(GROUPS).map(([g,label]) => (
          <div key={g}><h2 className="font-display text-2xl mb-3">{label}</h2>
            <ul className="space-y-1" style={{color:'var(--muted)'}}>{TOPICS.filter(t=>t[0]===g).map(t=><li key={t[1]}>{t[1]}</li>)}</ul></div>
        ))}
      </section>
      <footer className="max-w-5xl mx-auto px-6 pb-10 text-sm" style={{color:'var(--muted)'}}>
        MATH 461, CASPAM, Bahauddin Zakariya University, Multan. Developer: Muqtasid Khan (BS-M-23-27). Instructor: Prof. Dr. Imran Javaid.
      </footer>
    </div>
  )
}

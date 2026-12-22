import { useState } from 'react'
import { Link } from 'react-router-dom'
import ParticleField from '../components/ParticleField'
import { GALAXIES, planetPath } from '../data/universe'
import { DETAILS } from '../data/details'
import { useReducedMotion } from '../state/prefs'

const ABOUT: Record<string, string> = {
  algorithms: 'Study how machines classify, predict and group, from nearest neighbours to principal components.',
  artifacts: 'Practical tools that turn a method into something you can use on a real question.',
  mathematics: 'Linear algebra, probability, calculus and optimisation: the language every model is written in.',
  'data-science': 'Follow data from its source through cleaning and exploration to a form a model can learn from.',
  visualization: 'Read patterns by eye, and watch how models change as they learn.',
  simulation: 'Change one condition at a time and observe what it does to the outcome.',
  'what-if': 'Place models and settings side by side and judge the trade-offs.',
  applications: 'See where the course meets real problems and the semester project.',
  python: 'The computing toolkit used to express, test and share the ideas.',
  assessment: 'Check your understanding and revisit what needs another look.',
}
const round = 'rounded-full w-9 h-9 border border-white/15 hover:bg-white/10'

export default function Library() {
  const reduced = useReducedMotion(), [shape, setShape] = useState(0), [play, setPlay] = useState(true)
  return (
    <main style={{ background: '#08080f', color: '#f5f2ee', minHeight: '100vh' }}>
      <header className="max-w-6xl mx-auto px-5 py-5 flex justify-between items-center">
        <span className="font-semibold tracking-[.3em]">NOESITARA</span>
        <Link to="/universe" className="text-sm underline underline-offset-4">Universe</Link>
      </header>
      <section className="max-w-6xl mx-auto px-5 grid md:grid-cols-2 items-center gap-4 pb-12">
        <div>
          <h1 className="font-display text-5xl lg:text-7xl leading-[1.02]">Machine learning <em style={{ color: '#b9a8ff' }}>in orbit.</em></h1>
          <p className="mt-6 max-w-md" style={{ color: '#a7a5b8' }}>A library of ten galaxies, from the mathematical foundations to working models.</p>
          <Link to="/universe" className="inline-block mt-8 rounded-full px-7 py-3.5 font-semibold" style={{ background: '#e4dcff', color: '#12101f' }}>Enter the universe</Link>
        </div>
        <div>
          <div className="h-[20rem] md:h-[32rem]"><ParticleField shape={shape} moving={play && !reduced} /></div>
          <div className="flex justify-center gap-3">
            <button className={round} aria-label="Previous figure" onClick={() => setShape(s => (s + 2) % 3)}>←</button>
            <button className={round} aria-label={play ? 'Pause' : 'Play'} onClick={() => setPlay(p => !p)}>{play ? 'Ⅱ' : '▶'}</button>
            <button className={round} aria-label="Next figure" onClick={() => setShape(s => (s + 1) % 3)}>→</button>
          </div>
        </div>
      </section>
      <section className="max-w-6xl mx-auto px-5 pb-16" aria-label="The library">
        {GALAXIES.map(g => (
          <article key={g.id} className="border-t border-white/10 py-8 grid md:grid-cols-[1fr_2fr] gap-4">
            <div><h2 className="font-display text-2xl" style={{ color: g.color }}>{g.title}</h2>
              <p className="mt-2 text-sm" style={{ color: '#a7a5b8' }}>{ABOUT[g.id]}</p>
              <Link to={`/galaxy/${g.id}`} className="inline-block mt-3 text-sm underline underline-offset-4">Visit this galaxy</Link></div>
            <details>
              <summary className="cursor-pointer text-sm">Browse {g.planets.length} planets</summary>
              <ul className="grid sm:grid-cols-2 gap-x-6 gap-y-4 mt-4">{g.planets.map(p => (
                <li key={p.id}><Link to={planetPath(g.id, p.id)} className="font-semibold hover:underline">{p.title}</Link>
                  <p className="text-sm mt-1" style={{ color: '#a7a5b8' }}>{DETAILS[p.id]?.idea ?? p.blurb}</p></li>))}</ul>
            </details>
          </article>))}
        <footer className="border-t border-white/10 pt-6 text-sm" style={{ color: '#a7a5b8' }}>MATH 461 · CASPAM, BZU Multan · Muqtasid Khan</footer>
      </section>
    </main>
  )
}

import type { ComponentType, ReactNode, CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import type { Galaxy, Planet } from '../../data/universe'
import type { PlanetKnowledge } from '../../data/planetKnowledge'
import type { PlanetUnit } from '../../data/planetCurriculum'
import PlanetHero from './PlanetHero'
import './planet.css'

type Props = {
  galaxy: Galaxy
  planet: Planet
  knowledge: PlanetKnowledge
  units: PlanetUnit[]
  sources: Record<string, { label: string; publisher: string; url: string }>
  Study?: ReactNode
  Lab?: ComponentType
  studyAvailable: boolean
}

const SECTIONS = [
  ['overview', 'Overview'],
  ['visual', 'Visual laboratory'],
  ['foundations', 'Mathematical foundations'],
  ['investigation', 'Worked investigation'],
  ['pathway', 'Learning pathway'],
  ['practice', 'Practical laboratory'],
  ['resources', 'Research & resources'],
  ['assessment', 'Assessment'],
] as const

function searchUrl(base: string, query: string) {
  return base + encodeURIComponent(query)
}

function PlanetVisual({ id, color }: { id: string; color: string }) {
  // Every planet receives a stable, distinct synthetic sketch keyed by its own ID.
  // This is explicitly illustrative, never presented as measured or real-world data.
  let seed = [...id].reduce((h, ch) => Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0, 2166136261)
  const mode = seed % 3
  const random = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296 }
  const samples = Array.from({ length: 11 }, (_, i) => {
    const x = 68 + i * 25
    const slope = (mode === 0 ? -1 : mode === 1 ? 1 : -0.25) * (22 + (seed % 18))
    const y = Math.max(48, Math.min(208, 132 + (i - 5) * slope / 5 + (random() - .5) * 76))
    return [x, y] as [number, number]
  })
  const common = { fill: 'none', stroke: color, strokeWidth: 2.4, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const }
  const dots = (pts: [number, number, string][]) => pts.map(([x, y, c], i) => <circle key={i} cx={x} cy={y} r="5.5" fill={c} stroke="#071522" strokeWidth="1.5" />)
  const plot = (() => {
    if (id === 'knn') return <>{[0,1,2,3,4,5,6,7].map((n) => <circle key={n} cx={90 + (n * 47) % 250} cy={70 + (n * 61) % 145} r="5" fill={n % 2 ? '#e7b45b' : color} />)}<circle cx="190" cy="132" r="11" fill="none" stroke="#f5f3ec" strokeDasharray="3 3" /><circle cx="190" cy="132" r="48" fill="none" stroke={color} strokeDasharray="5 5" opacity=".8" />{dots([[190,132,'#fff']])}</>
    if (id === 'linear-regression') return <>{dots([[80,190,'#e7b45b'],[115,160,'#e7b45b'],[145,170,'#e7b45b'],[185,118,'#e7b45b'],[220,130,'#e7b45b'],[255,83,'#e7b45b'],[290,72,'#e7b45b']])}<path d="M65 210 L310 52" {...common} /><path d="M80 190 L80 201 M115 160 L115 179 M145 170 L145 160 M185 118 L185 125 M220 130 L220 103 M255 83 L255 82" stroke="#e7b45b" strokeDasharray="3 4" /></>
    if (id === 'logistic-regression') return <><path d="M65 205 C125 205 135 198 160 175 S190 82 220 65 S275 58 310 58" {...common} /><path d="M65 132 H310" stroke="#8da3b5" strokeDasharray="4 5" opacity=".5" /><path d="M190 60 V210" stroke="#8da3b5" strokeDasharray="4 5" opacity=".5" /></>
    if (id === 'k-means') return <>{dots([[80,82,'#e7b45b'],[110,105,'#e7b45b'],[125,65,'#e7b45b'],[95,145,'#e7b45b'],[240,145,'#7aa7ff'],[275,165,'#7aa7ff'],[250,105,'#7aa7ff'],[295,115,'#7aa7ff']])}<path d="M104 99 L275 132" stroke="#9eb1c2" strokeDasharray="4 5" opacity=".4" /><path d="M105 102 l-10 -10 m10 10 l10 -10 M265 132 l-10 -10 m10 10 l10 -10" stroke="#fff" strokeWidth="2.5" /></>
    if (id === 'pca') return <><ellipse cx="190" cy="130" rx="118" ry="47" transform="rotate(-26 190 130)" stroke="#7aa7ff" strokeDasharray="5 5" fill="none" /><path d="M70 190 L300 70" {...common} /><path d="M190 130 L190 52" stroke="#e7b45b" strokeWidth="2" /><path d="M190 52 l-6 10 m6 -10 l6 10" stroke="#e7b45b" strokeWidth="2" />{dots([[110,164,'#7aa7ff'],[145,145,'#7aa7ff'],[180,119,'#7aa7ff'],[225,105,'#7aa7ff'],[260,82,'#7aa7ff']])}</>
    if (id === 'svm') return <><path d="M72 210 L300 62" {...common} /><path d="M60 182 L288 34 M84 238 L320 90" stroke="#e7b45b" strokeDasharray="5 5" opacity=".7" /><path d="M178 142 L190 160" stroke="#fff" strokeWidth="2" />{dots([[90,70,'#e7b45b'],[125,110,'#e7b45b'],[150,75,'#e7b45b'],[235,195,'#7aa7ff'],[270,165,'#7aa7ff'],[295,205,'#7aa7ff']])}</>
    if (id === 'naive-bayes') return <><path d="M60 210 C100 210 105 80 150 80 S205 210 240 210" stroke="#e7b45b" strokeWidth="2.5" fill="none" /><path d="M130 210 C170 210 175 80 220 80 S275 210 310 210" {...common} /><path d="M190 45 V215" stroke="#fff" strokeDasharray="4 5" opacity=".6" /></>
    if (id === 'decision-trees' || id === 'random-forests') return <><path d="M190 54 V92 M190 92 L105 145 M190 92 L275 145 M105 145 L65 205 M105 145 L145 205 M275 145 L235 205 M275 145 L315 205" {...common} /><rect x="169" y="34" width="42" height="24" rx="6" stroke={color} fill="#0c2335" /><rect x="84" y="132" width="42" height="24" rx="6" stroke="#e7b45b" fill="#0c2335" /><rect x="254" y="132" width="42" height="24" rx="6" stroke="#7aa7ff" fill="#0c2335" />{dots([[65,205,'#e7b45b'],[145,205,'#e7b45b'],[235,205,'#7aa7ff'],[315,205,'#7aa7ff']])}</>
    if (mode === 2) return <>{samples.slice(0, 9).map(([x, y], i) => <rect key={i} x={x - 7} y={y} width="14" height={210 - y} rx="2" fill={i % 2 ? '#e7b45b' : color} opacity=".82" />)}<path d="M55 210 H330" stroke="#91a4b5" opacity=".55" /></>
    return <>{samples.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="5.5" fill={i % 3 === 0 ? '#e7b45b' : color} />)}<polyline points={samples.map(([x, y]) => `${x},${y}`).join(' ')} fill="none" stroke="#e7b45b" strokeWidth="1.8" strokeDasharray={mode === 1 ? '4 4' : undefined} opacity=".72" /></>
  })()
  const seededFallback = !['knn', 'linear-regression', 'logistic-regression', 'k-means', 'pca', 'svm', 'naive-bayes', 'decision-trees', 'random-forests'].includes(id)
  const label = id === 'knn' ? 'Neighbour geometry' : id === 'pca' ? 'Principal directions' : id.includes('regression') ? 'Model response curve' : id === 'k-means' ? 'Centroid assignment' : id === 'svm' ? 'Maximum-margin separation' : id.includes('tree') || id === 'random-forests' ? 'Decision structure' : 'Planet-specific illustrative pattern'
  return <div className="pw-visual-frame">
    <div className="pw-visual-top"><span>{seededFallback ? "PLANET-SPECIFIC VISUAL" : "TOPIC-SPECIFIC SCHEMATIC"}</span><span>{seededFallback ? "SEEDED SYNTHETIC EXAMPLE" : "ILLUSTRATIVE · NOT A DATASET"}</span></div>
    <svg viewBox="0 0 380 260" role="img" aria-label={label} className="pw-plot">
      <defs><pattern id="pw-grid" width="24" height="24" patternUnits="userSpaceOnUse"><path d="M24 0H0V24" fill="none" stroke="rgba(160,184,205,.12)" strokeWidth="1" /></pattern></defs>
      <rect x="0" y="0" width="380" height="260" fill="url(#pw-grid)" rx="12" />
      <path d="M42 18 V224 H348" stroke="rgba(190,207,220,.55)" strokeWidth="1.2" fill="none" />
      {plot}
      <text x="196" y="250" textAnchor="middle" fill="#91a4b5" fontSize="9" letterSpacing="2">FEATURE SPACE / MODEL DOMAIN</text>
    </svg>
    <p className="pw-visual-note">{seededFallback ? "This illustrative sample is generated from this planet’s unique ID, so its plotted values differ from other planets. It is synthetic teaching data, not a measured dataset or a validated model result. Use the practical laboratory for topic-specific computed experiments where available." : "This is a topic-specific conceptual schematic, not a measured dataset or a validated model result. Use the practical laboratory for computed experiments and real data-driven outputs where available."}</p>
  </div>
}

function scrollToSection(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

export default function PlanetExperience({ galaxy, planet, knowledge, units, sources, Study, Lab, studyAvailable }: Props) {
  const color = galaxy.color
  const q = planet.title
  const github = searchUrl('https://github.com/search?q=', q + ' machine learning')
  const scholar = searchUrl('https://scholar.google.com/scholar?q=', q + ' machine learning')
  const arxiv = searchUrl('https://arxiv.org/search/?query=', q + '&searchtype=all')
  const kaggle = searchUrl('https://www.kaggle.com/search?q=', q + ' dataset')
  const sourceList = knowledge.sourceKeys.map(key => sources[key]).filter(Boolean)
  return <main className="pw-shell" style={{ '--pw-accent': color } as CSSProperties}>
    <div className="pw-crumb"><Link to="/universe">Universe</Link><span>／</span><Link to={'/galaxy/' + galaxy.id}>{galaxy.title}</Link><span>／</span><b>{planet.title}</b></div>
    <section className="pw-hero">
      <div className="pw-hero-copy">
        <div className="pw-kicker"><span /> {galaxy.short.toUpperCase()} <i>·</i> PLANET KNOWLEDGE SYSTEM</div>
        <h1>{planet.title}</h1>
        <p className="pw-subtitle">{planet.blurb}</p>
        <p className="pw-promise">A dedicated learning world: theory, mathematical structure, visual intuition, experiments, applications and a curated research trail.</p>
        <div className="pw-hero-meta"><span>97 knowledge worlds</span><span>{units.length} learning stages</span><span>{sourceList.length} curated references</span></div>
        <div className="pw-hero-actions"><button type="button" className="pw-primary" onClick={() => scrollToSection('overview')}>Explore this planet <span>↘</span></button><button type="button" className="pw-secondary" onClick={() => scrollToSection('resources')}>Research library ↗</button></div>
      </div>
      <PlanetHero galaxy={galaxy} planet={planet} />
      <div className="pw-hero-index"><img src="/noesitara-logo.svg?v=3" alt="NOESITARA" className="inline-block h-[18px] w-auto align-middle" /> / {String(galaxy.n).padStart(2, '0')} : {String(galaxy.planets.findIndex(p => p.id === planet.id) + 1).padStart(2, '0')}</div>
    </section>

    <div className="pw-layout">
      <aside className="pw-sidebar"><div className="pw-sidebar-sticky">
        <div className="pw-sidebar-label">PLANET NAVIGATION</div>
        {SECTIONS.map(([id, label], i) => <button type="button" key={id} className="pw-section-link" onClick={() => scrollToSection(id)}><span>{String(i + 1).padStart(2, '0')}</span>{label}</button>)}
        <div className="pw-sidebar-foot">A knowledge world is explored, not skimmed.</div>
      </div></aside>

      <div className="pw-content">
        <section id="overview" className="pw-section">
          <div className="pw-section-head"><div><span className="pw-overline">01 / ORIENTATION</span><h2>Enter the subject</h2></div><span className="pw-section-tag">THE BIG PICTURE</span></div>
          <div className="pw-overview-grid">
            <article className="pw-feature-card pw-feature-main"><span className="pw-card-label">THE QUESTION</span><h3>{knowledge.question}</h3><p>{knowledge.concept}</p></article>
            <article className="pw-feature-card"><span className="pw-card-label">WHY IT MATTERS</span><p>{planet.blurb} The goal is to understand not only what the method does, but why it works, when it is useful and where it can fail.</p></article>
          </div>
          <div id="visual" className="pw-visual-grid">
            <div>
              <div className="pw-section-head compact"><div><span className="pw-overline">LIVE VISUAL LABORATORY</span><h3>Change inputs. See the model respond.</h3></div></div>
              {Lab ? <div className="pw-live-visual"><Lab /></div> : <><PlanetVisual id={planet.id} color={color} /><p className="pw-visual-development">This is an explanatory schematic, not a computed model. The topic-specific interactive experiment is being developed; it will be connected to real calculations and live graph updates before this planet is marked complete.</p></>}
            </div>
            <aside className="pw-side-note"><span className="pw-card-label">EXPERIMENT METHOD</span><ol><li><b>Set parameters</b><span>Change the model's inputs, data or hyperparameters.</span></li><li><b>Observe the graph</b><span>Watch the plotted points, boundaries, curves or clusters update.</span></li><li><b>Inspect metrics</b><span>Compare computed outputs and evaluation measures.</span></li><li><b>Explain the result</b><span>Connect what changed to the underlying mathematics.</span></li></ol></aside>
          </div>
        </section>

        <section id="foundations" className="pw-section">
          <div className="pw-section-head"><div><span className="pw-overline">02 / THEORY</span><h2>Mathematical foundations</h2></div><span className="pw-section-tag">FORMAL STRUCTURE</span></div>
          <div className="pw-math-card"><span className="pw-card-label">CORE MATHEMATICS</span><p>{knowledge.mathematics}</p><small>Notation is topic-specific. Read each symbol alongside the assumptions and definitions in the study chapters.</small></div>
          <div className="pw-deep-grid">
            <article><span className="pw-card-label">WORKED INVESTIGATION</span><p>{knowledge.workedExample}</p></article>
            <article><span className="pw-card-label">VALIDATION & DIAGNOSTICS</span><p>{knowledge.validation}</p></article>
            <article><span className="pw-card-label">LIMITATIONS & RESPONSIBLE USE</span><p>{knowledge.limitation}</p></article>
          </div>
        </section>

        <section id="investigation" className="pw-section">
          <div className="pw-section-head"><div><span className="pw-overline">03 / KNOWLEDGE PATH</span><h2>Study this planet in depth</h2></div><span className="pw-section-tag">{studyAvailable ? 'AUTHORED GUIDE' : 'STRUCTURED CURRICULUM'}</span></div>
          {studyAvailable && Study ? <div className="pw-study-wrap">{Study}</div> : <div className="pw-study-placeholder"><div className="pw-placeholder-mark">✳</div><div><h3>The full textbook chapter set is being authored</h3><p>This planet already has its topic dossier and learning framework. Detailed derivations, verified numerical examples, research notes, exercises and source-specific study material must be completed before it is labelled as a finished study guide.</p></div></div>}
        </section>

        <section id="pathway" className="pw-section">
          <div className="pw-section-head"><div><span className="pw-overline">04 / LEARNING ARCHITECTURE</span><h2>The learning pathway</h2></div><span className="pw-section-tag">{units.length} STAGES</span></div>
          <div className="pw-path-grid">{units.map((unit, i) => <article className="pw-path-card" key={unit.id}>
            <div className="pw-path-top"><span>{String(i + 1).padStart(2, '0')}</span><i>{unit.focus}</i></div>
            <h3>{unit.title.replace(planet.title + ': ', '')}</h3><p>{unit.explanation}</p>
            <div className="pw-path-formula"><span>RELATIONSHIP</span><code>{unit.formula}</code></div>
            <div className="pw-path-bottom"><div><b>TRY IT</b><p>{unit.activity}</p></div><div><b>CHECKPOINT</b><p>{unit.checkpoint}</p></div></div>
          </article>)}</div>
        </section>

        <section id="practice" className="pw-section">
          <div className="pw-section-head"><div><span className="pw-overline">05 / APPLICATION</span><h2>Practical laboratory</h2></div><span className="pw-section-tag">LEARN BY DOING</span></div>
          <div className="pw-practical-card"><div><span className="pw-card-label">BUILD / REPRODUCE</span><h3>Turn the concept into a working artifact</h3><p>{knowledge.practicalArtifact}</p><p className="pw-practical-hint">A proper practical should expose its inputs, parameters, outputs, evaluation and failure cases—not just display a result.</p></div>
            {Lab ? <div className="pw-lab-empty"><span>LIVE EXPERIMENT</span><b>Open the visual laboratory above</b><small>The interactive controls, computed graph and live metrics are shown in the Visual Laboratory section. Use them to test the model, then return here to connect your observations to the practical artifact.</small></div> : <div className="pw-lab-empty"><span>LAB MODULE</span><b>Interactive experiment planned</b><small>The planet's practical artifact specification is available above. A working lab will be added when its calculations, controls and outputs can be tested.</small></div>}
          </div>
        </section>

        <section id="resources" className="pw-section">
          <div className="pw-section-head"><div><span className="pw-overline">06 / RESEARCH ECOSYSTEM</span><h2>References, repositories & open resources</h2></div><span className="pw-section-tag">SOURCE TRAIL</span></div>
          <p className="pw-resource-intro">Start with the topic-specific references curated for this planet. The discovery links search public indexes; individual results should be evaluated for quality, reproducibility, licence and relevance.</p>
          <div className="pw-resource-grid">{sourceList.map(source => <a className="pw-resource-card" href={source.url} target="_blank" rel="noreferrer" key={source.url}><span>{source.publisher}</span><b>{source.label}</b><i>Open source ↗</i></a>)}</div>
          <div className="pw-open-grid">
            <a href={github} target="_blank" rel="noreferrer"><span>01 / CODE</span><b>Public GitHub repositories</b><i>Find implementations and notebooks ↗</i></a>
            <a href={scholar} target="_blank" rel="noreferrer"><span>02 / PAPERS</span><b>Google Scholar literature</b><i>Find papers, citations and surveys ↗</i></a>
            <a href={arxiv} target="_blank" rel="noreferrer"><span>03 / PREPRINTS</span><b>arXiv research archive</b><i>Explore open research ↗</i></a>
            <a href={kaggle} target="_blank" rel="noreferrer"><span>04 / DATA</span><b>Kaggle datasets & notebooks</b><i>Explore public artifacts ↗</i></a>
          </div>
          <p className="pw-source-note">Discovery links are search entry points, not endorsements of every result. NOESITARA will distinguish verified, topic-specific papers, repositories, datasets and teaching notes from general search results as each planet's research library is curated.</p>
        </section>
      </div>
    </div>
    <footer className="pw-footer"><span className="inline-flex items-center gap-2"><img src="/noesitara-logo.svg?v=3" alt="NOESITARA" className="inline-block h-[18px] w-auto" /> · KNOWLEDGE WORLDS</span><span>{galaxy.title} / {planet.title}</span><Link to={'/galaxy/' + galaxy.id}>Return to galaxy ↑</Link></footer>
  </main>
}

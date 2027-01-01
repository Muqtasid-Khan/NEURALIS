import type { ComponentType, ReactNode, CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import { GALAXIES, PLANET_COUNT, type Galaxy, type Planet } from '../../data/universe'
import type { PlanetKnowledge } from '../../data/planetKnowledge'
import type { PlanetUnit } from '../../data/planetCurriculum'
import { environmentFor } from '../../three/environments'
import { probeFor } from '../../data/conceptProbes'
import PlanetHero from './PlanetHero'
import ConceptProbe from './ConceptProbe'
import WorldSection from './WorldSection'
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

function searchUrl(base: string, query: string) {
  return base + encodeURIComponent(query)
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
  const gi = Math.max(0, GALAXIES.findIndex(g => g.id === galaxy.id)), pi = Math.max(0, galaxy.planets.findIndex(p => p.id === planet.id))
  const env = environmentFor(planet.id, gi, pi)
  const probe = Lab ? null : probeFor(planet.id)
  return <main className="pw-shell" style={{ '--pw-accent': color } as CSSProperties}>
    <div className="pw-crumb"><Link to="/universe">Universe</Link><span>／</span><Link to={'/galaxy/' + galaxy.id}>{galaxy.title}</Link><span>／</span><b>{planet.title}</b></div>
    <section className="pw-hero">
      <div className="pw-hero-copy">
        <div className="pw-kicker"><span /> {galaxy.short.toUpperCase()} <i>·</i> PLANET KNOWLEDGE SYSTEM</div>
        <h1>{planet.title}</h1>
        <p className="pw-subtitle">{planet.blurb}</p>
        <p className="pw-promise">A dedicated learning world: theory, mathematical structure, visual intuition, experiments, applications and a curated research trail.</p>
        <div className="pw-hero-meta"><span>{PLANET_COUNT} knowledge worlds</span><span>{units.length} learning stages</span><span>{sourceList.length} curated references</span></div>
        <div className="pw-hero-actions"><button type="button" className="pw-primary" onClick={() => scrollToSection('overview')}>Explore this planet <span>↘</span></button><button type="button" className="pw-secondary" onClick={() => scrollToSection('resources')}>Research library ↗</button></div>
      </div>
      <PlanetHero galaxy={galaxy} planet={planet} />
      <div className="pw-hero-index"><span className="pw-hero-brand"><img src="/noesitara-logo.png" alt="" /><span>NOESITARA</span></span><span className="pw-hero-index-number">/ {String(galaxy.n).padStart(2, '0')} : {String(galaxy.planets.findIndex(p => p.id === planet.id) + 1).padStart(2, '0')}</span></div>
    </section>

    <div className="pw-layout">
      <div className="pw-content">
        <section id="overview" className="pw-section">
          <div className="pw-section-head"><div><span className="pw-overline">01 / ORIENTATION</span><h2>Enter the subject</h2></div><span className="pw-section-tag">THE BIG PICTURE</span></div>
          <div className="pw-overview-grid">
            <article className="pw-feature-card pw-feature-main" data-float="knowledge"><span className="pw-card-label">THE QUESTION</span><h3>{knowledge.question}</h3><p>{knowledge.concept}</p></article>
            <article className="pw-feature-card" data-float="knowledge"><span className="pw-card-label">WHY IT MATTERS</span><p>{planet.blurb} The goal is to understand not only what the method does, but why it works, when it is useful and where it can fail.</p></article>
          </div>
          <div id="visual" className="pw-visual-grid">
            <div>
              <div className="pw-section-head compact"><div><span className="pw-overline">LIVE VISUAL LABORATORY</span><h3>Change inputs. See the model respond.</h3></div></div>
              {Lab ? <div className="pw-live-visual"><Lab /></div> : probe ? <div className="pw-live-visual"><ConceptProbe planetId={planet.id} def={probe} accent={color} /></div> : <div className="pw-visual-frame" data-float="chart"><p className="pw-visual-note">A computed workbench for this planet is being authored.</p></div>}
            </div>
            <aside className="pw-side-note" data-float="knowledge"><span className="pw-card-label">EXPERIMENT METHOD</span><ol><li><b>Set parameters</b><span>Change the model's inputs, data or hyperparameters.</span></li><li><b>Observe the graph</b><span>Watch the plotted points, boundaries, curves or clusters update.</span></li><li><b>Inspect metrics</b><span>Compare computed outputs and evaluation measures.</span></li><li><b>Explain the result</b><span>Connect what changed to the underlying mathematics.</span></li></ol></aside>
          </div>
        </section>

        <WorldSection biomeId={env.biome} kind={env.kind} weatherLabel={env.weatherLabel} family={env.weather} accent={color} />

        <section id="foundations" className="pw-section">
          <div className="pw-section-head"><div><span className="pw-overline">03 / THEORY</span><h2>Mathematical foundations</h2></div><span className="pw-section-tag">FORMAL STRUCTURE</span></div>
          <div className="pw-math-card" data-float="formula"><span className="pw-card-label">CORE MATHEMATICS</span><p>{knowledge.mathematics}</p><small>Notation is topic-specific. Read each symbol alongside the assumptions and definitions in the study chapters.</small></div>
          <div className="pw-deep-grid">
            <article data-float="note"><span className="pw-card-label">WORKED INVESTIGATION</span><p>{knowledge.workedExample}</p></article>
            <article data-float="note"><span className="pw-card-label">VALIDATION & DIAGNOSTICS</span><p>{knowledge.validation}</p></article>
            <article data-float="note"><span className="pw-card-label">LIMITATIONS & RESPONSIBLE USE</span><p>{knowledge.limitation}</p></article>
          </div>
        </section>

        <section id="investigation" className="pw-section">
          <div className="pw-section-head"><div><span className="pw-overline">04 / KNOWLEDGE PATH</span><h2>Study this planet in depth</h2></div><span className="pw-section-tag">{studyAvailable ? 'AUTHORED GUIDE' : 'STRUCTURED CURRICULUM'}</span></div>
          {studyAvailable && Study ? <div className="pw-study-wrap">{Study}</div> : <div className="pw-study-placeholder"><div className="pw-placeholder-mark">✳</div><div><h3>The full textbook chapter set is being authored</h3><p>This planet already has its topic dossier and learning framework. Detailed derivations, verified numerical examples, research notes, exercises and source-specific study material must be completed before it is labelled as a finished study guide.</p></div></div>}
        </section>

        <section id="pathway" className="pw-section">
          <div className="pw-section-head"><div><span className="pw-overline">05 / LEARNING ARCHITECTURE</span><h2>The learning pathway</h2></div><span className="pw-section-tag">{units.length} STAGES</span></div>
          <div className="pw-path-grid">{units.map((unit, i) => <article className="pw-path-card" data-float="path" key={unit.id}>
            <div className="pw-path-top"><span>{String(i + 1).padStart(2, '0')}</span><i>{unit.focus}</i></div>
            <h3>{unit.title.replace(planet.title + ': ', '')}</h3><p>{unit.explanation}</p>
            <div className="pw-path-formula"><span>RELATIONSHIP</span><code>{unit.formula}</code></div>
            <div className="pw-path-bottom"><div><b>TRY IT</b><p>{unit.activity}</p></div><div><b>CHECKPOINT</b><p>{unit.checkpoint}</p></div></div>
          </article>)}</div>
        </section>

        <section id="practice" className="pw-section">
          <div className="pw-section-head"><div><span className="pw-overline">06 / APPLICATION</span><h2>Practical laboratory</h2></div><span className="pw-section-tag">LEARN BY DOING</span></div>
          <div className="pw-practical-card" data-float="application"><div><span className="pw-card-label">BUILD / REPRODUCE</span><h3>Turn the concept into a working artifact</h3><p>{knowledge.practicalArtifact}</p><p className="pw-practical-hint">A proper practical should expose its inputs, parameters, outputs, evaluation and failure cases—not just display a result.</p></div>
            {Lab ? <div className="pw-lab-empty"><span>LIVE EXPERIMENT</span><b>Open the visual laboratory above</b><small>The interactive controls, computed graph and live metrics are shown in the Visual Laboratory section. Use them to test the model, then return here to connect your observations to the practical artifact.</small></div> : <div className="pw-lab-empty pw-protocol"><span>PRACTICAL PROTOCOL</span><b>Build, test and stress the artifact</b><ol><li><b>Build</b><span>{knowledge.practicalArtifact}</span></li><li><b>Check</b><span>{knowledge.validation}</span></li><li><b>Stress</b><span>{knowledge.limitation}</span></li></ol><button type="button" className="pw-probe-reset" onClick={() => scrollToSection('visual')}>Open the concept workbench ↑</button></div>}
          </div>
        </section>

        <section id="resources" className="pw-section">
          <div className="pw-section-head"><div><span className="pw-overline">07 / RESEARCH ECOSYSTEM</span><h2>References, repositories & open resources</h2></div><span className="pw-section-tag">SOURCE TRAIL</span></div>
          <p className="pw-resource-intro">Start with the topic-specific references curated for this planet. The discovery links search public indexes; individual results should be evaluated for quality, reproducibility, licence and relevance.</p>
          <div className="pw-resource-grid">{sourceList.map(source => <a className="pw-resource-card" data-float="resource" href={source.url} target="_blank" rel="noreferrer" key={source.url}><span>{source.publisher}</span><b>{source.label}</b><i>Open source ↗</i></a>)}</div>
          <div className="pw-open-grid">
            <a data-float="resource" href={github} target="_blank" rel="noreferrer"><span>01 / CODE</span><b>Public GitHub repositories</b><i>Find implementations and notebooks ↗</i></a>
            <a data-float="resource" href={scholar} target="_blank" rel="noreferrer"><span>02 / PAPERS</span><b>Google Scholar literature</b><i>Find papers, citations and surveys ↗</i></a>
            <a data-float="resource" href={arxiv} target="_blank" rel="noreferrer"><span>03 / PREPRINTS</span><b>arXiv research archive</b><i>Explore open research ↗</i></a>
            <a data-float="resource" href={kaggle} target="_blank" rel="noreferrer"><span>04 / DATA</span><b>Kaggle datasets & notebooks</b><i>Explore public artifacts ↗</i></a>
          </div>
          <p className="pw-source-note">Discovery links are search entry points, not endorsements of every result. NOESITARA will distinguish verified, topic-specific papers, repositories, datasets and teaching notes from general search results as each planet's research library is curated.</p>
        </section>
      </div>
    </div>
  </main>
}

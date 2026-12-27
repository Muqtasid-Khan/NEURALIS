import { Link } from 'react-router-dom'
import { useContent } from '../cms/useContent'
import './siteFooter.css'

const REPO = 'https://github.com/Muqtasid-Khan/NEURALIS'
const COLUMNS = [
  { title: 'Explore', links: [['Mathematics Galaxy', '/galaxy/mathematics'], ['Algorithm Galaxy', '/galaxy/algorithms'], ['Interactive Labs', '/galaxy/simulation'], ['Universe', '/universe']] },
  { title: 'Resources', links: [['Mathematical Foundations', '/galaxy/mathematics/linear-algebra'], ['Python Galaxy', '/galaxy/python'], ['Assessments', '/galaxy/assessment']] },
]

export default function SiteFooter() {
  const c = useContent()
  return (
    <footer className="site-footer nf" aria-label="Site footer">
      <div className="nf-grid">
        <div className="nf-brand">
          <div className="nf-lockup">
            <span className="nf-emblem" aria-hidden="true"><span><img src="/noesitara-logo.svg?v=3" alt="" /></span></span>
            <span>
              <strong className="nf-name">NOESITARA</strong>
              <span className="nf-sub">Mathematics · Machine Learning</span>
              <span className="nf-accent">97 planets | 10 galaxies</span>
            </span>
          </div>
          <p className="nf-tag">Explore the Mathematics Behind Intelligence.</p>
          <p>An interactive universe where definitions, derivations and experiments meet.</p>
          <a className="nf-social" href={REPO} target="_blank" rel="noopener noreferrer" aria-label="NOESITARA source code on GitHub">
            <svg viewBox="0 0 16 16" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="M8 .2a8 8 0 0 0-2.5 15.6c.4.1.5-.2.5-.4v-1.4c-2.2.5-2.7-1-2.7-1-.4-.9-.9-1.2-.9-1.2-.7-.5.1-.5.1-.5.8.1 1.2.8 1.2.8.7 1.2 1.9.9 2.3.7.1-.5.3-.9.5-1.1-1.8-.2-3.6-.9-3.6-4 0-.9.3-1.6.8-2.1-.1-.2-.4-1 .1-2.1 0 0 .7-.2 2.2.8a7.500 7.5 0 0 1 4 0c1.500-1 2.200-.8 2.200-.8.4 1.1.2 1.9.1 2.100.5.6.8 1.300.8 2.100 0 3.1-1.900 3.700-3.600 3.900.3.200.5.700.5 1.500v2.200c0 .200.200.500.6.400A8 8 0 0 0 8 .2Z" /></svg>
          </a>
        </div>
        {COLUMNS.map(col => <nav key={col.title} aria-label={col.title}>
          <h2>{col.title}</h2>
          <ul>{col.links.map(([label, to]) => <li key={to}><Link to={to}>{label}</Link></li>)}</ul>
        </nav>)}
        <nav aria-label="Connect">
          <h2>Connect</h2>
          <ul><li><a href={REPO} target="_blank" rel="noopener noreferrer">Source code on GitHub</a></li></ul>
        </nav>
      </div>
      <div className="nf-bottom">
        <span>© {new Date().getFullYear()} NOESITARA</span>
        <span>{c['footer.credit']}</span>
        <span>{c['footer.tagline']}</span>
      </div>
    </footer>
  )
}

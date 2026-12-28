import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import type { Galaxy } from '../../data/universe'
import { useContent } from '../../cms/useContent'

const REPO = 'https://github.com/Muqtasid-Khan/NEURALIS'

/**
 * End-of-planet navigation and the four-column NOESITARA footer.
 * Rendered only by PlanetPage, after every planet section, so galaxy and immersive views never include it.
 */
export default function PlanetFooter({ galaxy }: { galaxy: Galaxy }) {
  const c = useContent()
  const ref = useRef<HTMLElement>(null)
  // While the footer is on screen, the floating buttons turn see-through so the links stay readable.
  useEffect(() => {
    const el = ref.current, root = document.documentElement
    if (!el || typeof IntersectionObserver === 'undefined') return
    const io = new IntersectionObserver(([e]) => root.toggleAttribute('data-footer-visible', e.isIntersecting))
    io.observe(el)
    return () => { io.disconnect(); root.removeAttribute('data-footer-visible') }
  }, [])
  return <div className="pw-tail">
    <div className="pw-endnav" aria-label="Planet navigation">
      <Link to={'/galaxy/' + galaxy.id}>← Back to {galaxy.short}</Link>
      <Link to="/universe">Universe ↑</Link>
    </div>
    <footer ref={ref} className="pw-footer" aria-label="NOESITARA footer">
      <div className="pw-footer-grid">
        <div className="pw-footer-brand">
          <img src="/noesitara-logo.svg?v=3" alt="NOESITARA" className="pw-footer-logo" />
          <p>Mathematics · Machine Learning</p>
          <p className="pw-footer-motto">Explore the Mathematics Behind Intelligence.</p>
          <p className="pw-footer-about">A learning universe where each planet connects theory, worked examples and practice.</p>
        </div>
        <nav aria-labelledby="pwf-explore">
          <h2 id="pwf-explore">Explore</h2>
          <ul>
            <li><Link to="/galaxy/mathematics">Mathematics Galaxy</Link></li>
            <li><Link to="/galaxy/algorithms">Algorithm Galaxy</Link></li>
            <li><Link to="/knn">Interactive Labs</Link></li>
            <li><Link to="/universe">Learning Library</Link></li>
          </ul>
        </nav>
        <nav aria-labelledby="pwf-resources">
          <h2 id="pwf-resources">Resources</h2>
          <ul>
            <li><a href="#foundations">Mathematical Foundations</a></li>
            <li><a href="#resources">Research References</a></li>
            <li><a href={REPO + '#readme'} target="_blank" rel="noopener noreferrer">Documentation</a></li>
            <li><a href="#investigation">Chapters and Guides</a></li>
          </ul>
        </nav>
        <nav aria-labelledby="pwf-connect">
          <h2 id="pwf-connect">Connect</h2>
          <ul>
            <li><a href={REPO} target="_blank" rel="noopener noreferrer">GitHub repository</a></li>
          </ul>
        </nav>
      </div>
      <div className="pw-footer-strip">
        <p className="pw-footer-line">© {new Date().getFullYear()} NOESITARA</p>
        <p className="pw-footer-line">{c['footer.credit']}</p>
        <p className="pw-footer-line">{c['footer.tagline']}</p>
      </div>
    </footer>
  </div>
}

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
  // The footer is the bottom of the page, so the floating buttons ride up above it as it scrolls into view.
  useEffect(() => {
    const el = ref.current, root = document.documentElement
    if (!el) return
    const lift = () => {
      const visible = window.innerHeight - el.getBoundingClientRect().top
      root.style.setProperty('--footer-lift', Math.round(Math.max(0, Math.min(visible, window.innerHeight - 160))) + 'px')
    }
    lift()
    window.addEventListener('scroll', lift, { passive: true })
    window.addEventListener('resize', lift)
    const ro = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(lift)
    ro?.observe(document.body)
    // Also react when the footer itself enters or leaves the viewport, so layout shifts and
    // restored scroll positions keep the floating controls clear of it without a scroll event.
    const io = typeof IntersectionObserver === 'undefined' ? undefined : new IntersectionObserver(lift, { threshold: [0, 0.2, 0.4, 0.6, 0.8, 1] })
    io?.observe(el)
    return () => {
      window.removeEventListener('scroll', lift)
      window.removeEventListener('resize', lift)
      ro?.disconnect()
      io?.disconnect()
      root.style.removeProperty('--footer-lift')
    }
  }, [])
  return <>
    <div className="pw-tail">
    <div className="pw-endnav" aria-label="Planet navigation">
      <Link to={'/galaxy/' + galaxy.id}>← Back to {galaxy.short}</Link>
      <Link to="/universe">Universe ↑</Link>
    </div>
    </div>
    <footer ref={ref} className="pw-footer" aria-label="NOESITARA footer">
      <div className="pw-footer-grid">
        <div className="pw-footer-brand">
          <div className="pw-footer-lockup">
            <img src="/noesitara-logo.png" alt="" className="pw-footer-logo" />
            <div>
              <p className="pw-footer-title">NOESITARA</p>
              <p>Mathematics · Machine Learning</p>
            </div>
          </div>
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
            <li><a href="https://github.com/Muqtasid-Khan" target="_blank" rel="noopener noreferrer">GitHub profile</a></li>
          </ul>
        </nav>
      </div>
      <div className="pw-footer-strip">
        <p className="pw-footer-line">© {new Date().getFullYear()} NOESITARA</p>
        <p className="pw-footer-line">{c['footer.credit']}</p>
        <p className="pw-footer-line">{c['footer.tagline']}</p>
      </div>
    </footer>
  </>
}

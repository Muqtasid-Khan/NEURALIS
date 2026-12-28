import { Link } from 'react-router-dom'
import type { Galaxy } from '../../data/universe'

/**
 * End-of-planet navigation and the centered brand footer.
 * Rendered by PlanetPage after every planet section (including the assessment) so the footer
 * is always the final element of the page, not something that appears mid-page.
 */
export default function PlanetFooter({ galaxy }: { galaxy: Galaxy }) {
  return <div className="pw-tail">
    <div className="pw-endnav" aria-label="Planet navigation">
      <Link to={'/galaxy/' + galaxy.id}>← Back to {galaxy.short}</Link>
      <Link to="/universe">Universe ↑</Link>
    </div>
    <footer className="pw-footer">
      <img src="/noesitara-logo.svg?v=3" alt="NOESITARA" className="pw-footer-logo" />
      <p className="pw-footer-line">Designed &amp; developed by Muqtasid Khan</p>
      <p className="pw-footer-line pw-footer-sub">Powered by mathematics and curiosity</p>
    </footer>
  </div>
}

import { Link } from 'react-router-dom'
import type { Galaxy } from '../../data/universe'

/** End-of-planet navigation. The global SiteFooter follows it. */
export default function PlanetFooter({ galaxy }: { galaxy: Galaxy }) {
  return <div className="pw-tail">
    <div className="pw-endnav" aria-label="Planet navigation">
      <Link to={'/galaxy/' + galaxy.id}>← Back to {galaxy.short}</Link>
      <Link to="/universe">Universe ↑</Link>
    </div>
  </div>
}

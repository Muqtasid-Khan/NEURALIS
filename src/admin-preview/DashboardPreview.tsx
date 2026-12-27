
import { Link, useParams } from 'react-router-dom'
import { GALAXIES, galaxyById, planetPath } from '../data/universe'
import './dashboard.css'

export default function DashboardPreview() {
  const { gid } = useParams()
  const galaxy = gid ? galaxyById(gid) : undefined

  if (gid && !galaxy) {
    return <main className="ad-shell">
      <h1>Galaxy not found</h1>
      <Link to="/admin-preview">Return to dashboard</Link>
    </main>
  }

  const totalPlanets = GALAXIES.reduce(
    (sum, g) => sum + g.planets.length, 0
  )

  return (
    <main className="ad-shell">
      <div className="ad-wrap">
        <header className="ad-header">
          <Link to="/" className="ad-brand">
            <img src="/noesitara-logo.svg?v=3" alt="NOESITARA" />
          </Link>
          <span className="ad-badge">Dashboard Preview</span>
        </header>

        <nav className="ad-nav">
          <Link to="/">Public website</Link>
          <Link to="/admin-preview">Global dashboard</Link>
          <Link to="/admin">Existing CMS</Link>
        </nav>

        <section className="ad-hero">
          <p className="ad-eyebrow">
            {galaxy ? 'Galaxy workspace' : 'Universe workspace'}
          </p>
          <h1>{galaxy ? galaxy.title : 'NOESITARA Admin'}</h1>
          <p>{galaxy ? galaxy.purpose :
            'Manage the structure of your mathematical universe.'}</p>
        </section>

        {!galaxy ? <>
          <div className="ad-stats">
            <div><strong>{GALAXIES.length}</strong><span>Galaxies</span></div>
            <div><strong>{totalPlanets}</strong><span>Planets</span></div>
            <div><strong>Global</strong><span>Workspace</span></div>
          </div>

          <h2>Galaxy management</h2>
          <div className="ad-grid">
            {GALAXIES.map(g => (
              <Link key={g.id}
                to={'/admin-preview/galaxy/' + g.id}
                className="ad-card"
                style={{borderTopColor: g.color}}>
                <div className="ad-star"
                  style={{background:g.color,
                    boxShadow:'0 0 24px ' + g.color}} />
                <h3>{g.title}</h3>
                <p>{g.planets.length} planets</p>
                <span className="ad-action">Open workspace →</span>
              </Link>
            ))}
          </div>

          <section className="ad-panel">
            <h2>User & authority management</h2>
            <p>Account creation, galaxy assignments and role permissions.</p>
            <button disabled>Authentication not connected</button>
          </section>
        </> : <>
          <Link className="ad-back" to="/admin-preview">
            ← Global dashboard
          </Link>
          <h2>Planet management</h2>
          <div className="ad-grid">
            {galaxy.planets.map(p => (
              <article className="ad-card" key={p.id}
                style={{borderTopColor:galaxy.color}}>
                <p className="ad-eyebrow">Planet · {p.status}</p>
                <h3>{p.title}</h3>
                <p>{p.blurb}</p>
                <Link className="ad-action"
                  to={planetPath(galaxy.id,p.id)}>
                  View learning planet →
                </Link>
              </article>
            ))}
          </div>

          <section className="ad-panel">
            <h2>Content controls</h2>
            <p>Chapter editing, mathematical guides, labs and publishing.</p>
            <button disabled>Editing not connected</button>
          </section>
        </>}
      </div>
    </main>
  )
}

import { useContent } from './cms/useContent'
import { lazy, Suspense, useEffect, useState } from 'react'
import { NavLink, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import LandingPage from './pages/LandingPage'
import CustomCursor from './components/CustomCursor'
import { GALAXIES, galaxyById } from './data/universe'
import { setReducedMotion, useReducedMotion } from './state/prefs'
import { useObservatoryMotion } from './ui/observatoryMotion'
// Older section addresses open the planet or galaxy that now holds that material.
const MOVED: Record<string, string> = {
  foundations: '/galaxy/mathematics', 'data-lab': '/galaxy/data-science/preprocessing', gallery: '/galaxy/visualization/plot-gallery',
  animations: '/galaxy/visualization/animation-lab', simulations: '/galaxy/simulation', 'what-if': '/galaxy/what-if/playground',
  compare: '/galaxy/what-if/model-comparison', python: '/galaxy/python', datasets: '/galaxy/data-science/dataset-repository',
  artifacts: '/galaxy/artifacts', project: '/galaxy/applications/semester-project', face: '/galaxy/algorithms/face-detection', assessment: '/galaxy/assessment',
}
import SiteFooter from './components/SiteFooter'
import AdminPage from './pages/AdminPage'
import AudioControl from './audio/AudioControl'
import AudioDirector from './audio/AudioDirector'

// Route-level code splitting keeps 3D laboratories, planet readers and assessments out of the first paint.
const PcaLab = lazy(() => import('./components/labs/PcaLab3D'))
const UniverseHome = lazy(() => import('./pages/UniverseHome'))
const GalaxyPage = lazy(() => import('./pages/GalaxyPage'))
const PlanetPage = lazy(() => import('./pages/PlanetPage'))
const Readiness = lazy(() => import('./pages/Readiness'))
const KnnLab = lazy(() => import('./pages/KnnLab'))
const KMeansLab = lazy(() => import('./pages/KMeansLab'))
const ForestLab = lazy(() => import('./pages/ForestLab'))
const SvmLab = lazy(() => import('./pages/SvmLab'))
const NaiveBayesLab = lazy(() => import('./pages/Labs2').then(m => ({ default: m.NaiveBayesLab })))
const LinRegLab = lazy(() => import('./pages/Labs2').then(m => ({ default: m.LinRegLab })))
const LogRegLab = lazy(() => import('./pages/Labs2').then(m => ({ default: m.LogRegLab })))
const TreeLab = lazy(() => import('./pages/Labs2').then(m => ({ default: m.TreeLab })))

function RouteLoader() {
  return <div className="ns-route-loader" role="status" aria-live="polite"><span /><span /><span /><em>Preparing the observatory…</em></div>
}

export default function App() {
  const c = useContent()
  const reduced = useReducedMotion(), { pathname } = useLocation()
  useObservatoryMotion(reduced)
  useEffect(() => {
    const [, area, gid, pid] = pathname.split('/')
    const g = area === 'galaxy' ? galaxyById(gid ?? '') : undefined
    const pl = g?.planets.find(x => x.id === pid)
    const name = pl ? pl.title + ' · ' + g!.short : g ? g.title : area ? area.replace(/-/g, ' ').replace(/^./, c => c.toUpperCase()) : 'A Universe of Knowledge'
    const title = pathname === '/' ? c['seo.title'] : 'NOESITARA — ' + name
    const description = pl
      ? pl.blurb + ' Explore its mathematics, worked examples, validation guidance and interactive learning material on NOESITARA.'
      : g
        ? g.purpose + ' Explore the learning planets and machine-learning topics in this galaxy.'
        : pathname === '/universe'
          ? 'Explore ten interconnected galaxies covering machine-learning algorithms, mathematical foundations, data science and interactive experiments.'
          : c['seo.description']

    document.title = title
    let descriptionTag = document.querySelector<HTMLMetaElement>('meta[name="description"]')
    if (!descriptionTag) {
      descriptionTag = document.createElement('meta')
      descriptionTag.name = 'description'
      document.head.appendChild(descriptionTag)
    }
    descriptionTag.content = description

    let canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]')
    if (!canonical) {
      canonical = document.createElement('link')
      canonical.rel = 'canonical'
      document.head.appendChild(canonical)
    }
    canonical.href = 'https://noesitara.vercel.app' + pathname

    let ogTitle = document.querySelector<HTMLMetaElement>('meta[property="og:title"]')
    if (ogTitle) ogTitle.content = title
    let ogDescription = document.querySelector<HTMLMetaElement>('meta[property="og:description"]')
    if (ogDescription) ogDescription.content = description
  }, [pathname, c])
  const immersive = pathname === '/' || pathname === '/universe' || /^\/galaxy\/[^/]+\/?$/.test(pathname)
  // A planet page ends with PlanetFooter, so the global SiteFooter is skipped there to avoid two credit footers.
  const hasPlanetFooter = /^\/galaxy\/[^/]+\/[^/]+\/?$/.test(pathname)
  const [theme, setTheme] = useState<'dark'|'light'>('dark')
  useEffect(() => { document.documentElement.dataset.theme = theme }, [theme])
  // Render the private admin surface directly, outside the public site shell and router fallback.
  if (pathname.startsWith('/admin')) return <AdminPage />
  return <>
    <AudioDirector />
    <CustomCursor />
    {!immersive && <nav className="ns-nav" aria-label="Primary navigation">
      <div className="ns-nav-inner">
        <NavLink to="/" end className="ns-brand brand-lockup" aria-label="NOESITARA home"><img src="/noesitara-logo.png" alt="" className="brand-mark" /><span className="brand-wordmark">NOESITARA</span></NavLink>
        <div className="ns-links" aria-label="Galaxies">
          {GALAXIES.map(g => <NavLink key={g.id} to={'/galaxy/' + g.id} className={({ isActive }) => 'ns-link' + (isActive ? ' is-active' : '')}>{g.short}</NavLink>)}
        </div>
        <div className="ns-tools">
          <AudioControl variant="nav" />
          <button type="button" className="ns-tool" aria-pressed={reduced} aria-label={reduced ? 'Enable motion' : 'Reduce motion'} onClick={() => setReducedMotion(!reduced)}>
            {reduced ? <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden="true"><path d="M2 8h2.2l2-5 3.2 10 2-5H14" strokeLinecap="round" strokeLinejoin="round"/></svg> : <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden="true"><path d="M2 8h3l2-4 2 8 2-4h3" strokeLinecap="round" strokeLinejoin="round"/></svg>}
            <span>{reduced ? 'Motion off' : 'Motion on'}</span>
          </button>
          <button type="button" className="ns-tool" aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'} onClick={() => setTheme(t => t === 'dark' ? 'light' : 'dark')}>
            {theme === 'dark' ? <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden="true"><circle cx="8" cy="8" r="3.1"/><path d="M8 1.2v1.4M8 13.4v1.4M1.2 8h1.4M13.4 8h1.4M3.2 3.2l1 1M11.8 11.8l1 1M12.8 3.2l-1 1M4.2 11.8l-1 1" strokeLinecap="round"/></svg> : <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden="true"><path d="M13.2 10.2A5.7 5.7 0 0 1 5.8 2.8a5.7 5.7 0 1 0 7.4 7.4Z" strokeLinejoin="round"/></svg>}
            <span>{theme === 'dark' ? 'Light' : 'Dark'}</span>
          </button>
        </div>
      </div>
    </nav>}
    <Suspense fallback={<RouteLoader />}>
      <Routes>
        <Route path="/" element={<LandingPage />} /><Route path="/universe" element={<UniverseHome />} />
        <Route path="/galaxy/:gid" element={<GalaxyPage />} /><Route path="/galaxy/:gid/:pid" element={<PlanetPage />} />
        <Route path="/readiness" element={<Readiness />} />
        <Route path="/knn" element={<KnnLab />} /><Route path="/naive-bayes" element={<NaiveBayesLab />} /><Route path="/linear-regression" element={<LinRegLab />} /><Route path="/logistic-regression" element={<LogRegLab />} /><Route path="/decision-tree" element={<TreeLab />} /><Route path="/kmeans" element={<KMeansLab />} /><Route path="/random-forest" element={<ForestLab />} /><Route path="/svm" element={<SvmLab />} /><Route path="/pca" element={<PcaLab />} />
        {Object.entries(MOVED).map(([from, to]) => <Route key={from} path={'/' + from} element={<Navigate to={to} replace />} />)}
      </Routes>
    </Suspense>
    {/* Planet pages render their own centred brand footer (PlanetFooter); every other learning page uses SiteFooter. */}
    {!immersive && !hasPlanetFooter && <SiteFooter />}
  </>
}

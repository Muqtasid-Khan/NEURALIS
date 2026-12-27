import PcaLab from './components/labs/PcaLab3D'
import { useEffect, useState } from 'react'
import { NavLink, Route, Routes, useLocation } from 'react-router-dom'
import UniverseHome from './pages/UniverseHome'
import LandingPage from './pages/LandingPage'
import GalaxyPage from './pages/GalaxyPage'
import PlanetPage from './pages/PlanetPage'
import CustomCursor from './components/CustomCursor'
import { GALAXIES, galaxyById } from './data/universe'
import { setReducedMotion, useReducedMotion } from './state/prefs'
import Readiness from './pages/Readiness'
import Planned from './components/Planned'
import KnnLab from './pages/KnnLab'
import KMeansLab from './pages/KMeansLab'
import ForestLab from './pages/ForestLab'
import SvmLab from './pages/SvmLab'
import { NaiveBayesLab, LinRegLab, LogRegLab, TreeLab } from './pages/Labs2'
import { SECTIONS } from './data/sections'
import SiteFooter from './components/SiteFooter'
export default function App() {
  const reduced = useReducedMotion(), { pathname } = useLocation()
  useEffect(() => {
    const [, area, gid, pid] = pathname.split('/')
    const g = area === 'galaxy' ? galaxyById(gid ?? '') : undefined
    const pl = g?.planets.find(x => x.id === pid)
    const name = pl ? pl.title + ' · ' + g!.short : g ? g.title : area ? area.replace(/-/g, ' ').replace(/^./, c => c.toUpperCase()) : 'A Universe of Knowledge'
    const title = 'NOESITARA — ' + name
    const description = pl
      ? pl.blurb + ' Explore its mathematics, worked examples, validation guidance and interactive learning material on NOESITARA.'
      : g
        ? g.purpose + ' Explore the learning planets and machine-learning topics in this galaxy.'
        : pathname === '/universe'
          ? 'Explore ten interconnected galaxies covering machine-learning algorithms, mathematical foundations, data science and interactive experiments.'
          : 'Explore machine learning through mathematical foundations, learning planets and interactive laboratories.'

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
  }, [pathname])
  const immersive = pathname === '/' || pathname === '/universe' || /^\/galaxy\/[^/]+\/?$/.test(pathname)
  const [theme, setTheme] = useState<'dark'|'light'>('dark')
  useEffect(() => { document.documentElement.dataset.theme = theme }, [theme])
  const link = ({isActive}:{isActive:boolean}) => 'px-2 py-1 rounded text-sm whitespace-nowrap ' + (isActive ? 'bg-teal text-midnight' : '')
  return <>
    <CustomCursor />
    {!immersive && <nav className="sticky top-0 z-10 border-b backdrop-blur" style={{background:'var(--bg)',borderColor:'var(--line)'}}>
      <div className="flex flex-wrap items-center gap-2 px-4 py-2">
        <NavLink to="/" end className="mr-3 inline-flex items-center" aria-label="NOESITARA home"><img src="/noesitara-logo.svg?v=3" alt="NOESITARA" className="h-7 w-auto" /></NavLink>
        {GALAXIES.map(g => <NavLink key={g.id} to={'/galaxy/'+g.id} className={link}>{g.short}</NavLink>)}
        <button className="ml-auto px-2 py-1 border rounded text-sm whitespace-nowrap" style={{borderColor:'var(--line)'}} aria-pressed={reduced} onClick={() => setReducedMotion(!reduced)}>{reduced?'Motion off':'Motion on'}</button>
        <button className="px-2 py-1 border rounded text-sm whitespace-nowrap" style={{borderColor:'var(--line)'}} onClick={() => setTheme(t => t==='dark'?'light':'dark')}>{theme==='dark'?'Light':'Dark'} theme</button>
      </div>
    </nav>}
    <Routes>
      <Route path="/" element={<LandingPage />} /><Route path="/universe" element={<UniverseHome />} />
      <Route path="/galaxy/:gid" element={<GalaxyPage />} /><Route path="/galaxy/:gid/:pid" element={<PlanetPage />} />
      <Route path="/readiness" element={<Readiness />} />
      <Route path="/knn" element={<KnnLab />} /><Route path="/naive-bayes" element={<NaiveBayesLab />} /><Route path="/linear-regression" element={<LinRegLab />} /><Route path="/logistic-regression" element={<LogRegLab />} /><Route path="/decision-tree" element={<TreeLab />} /><Route path="/kmeans" element={<KMeansLab />} /><Route path="/random-forest" element={<ForestLab />} /><Route path="/svm" element={<SvmLab />} /><Route path="/pca" element={<PcaLab />} />
      {SECTIONS.filter(s => s.phase > 0).map(s => <Route key={s.path} path={'/'+s.path} element={<Planned path={s.path} />} />)}
    </Routes>
    {!immersive && <SiteFooter />}
  </>
}

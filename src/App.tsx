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
import { NaiveBayesLab, LinRegLab, LogRegLab, TreeLab, PcaLab } from './pages/Labs2'
import AtlasPage from './pages/AtlasPage'
import { SECTIONS } from './data/sections'
export default function App() {
  const reduced = useReducedMotion(), { pathname } = useLocation()
  useEffect(() => {                                                       // every page gets a meaningful tab title
    const [, area, gid, pid] = pathname.split('/'), g = area === 'galaxy' ? galaxyById(gid ?? '') : undefined, pl = g?.planets.find(x => x.id === pid)
    const name = pl ? `${pl.title} · ${g!.short}` : g ? `${g.title}` : area ? area.replace(/-/g, ' ').replace(/^./, c => c.toUpperCase()) : 'From Mathematics to Machine Intelligence'
    document.title = `NEURALIS — ${name}`
  }, [pathname])
  // The universe and galaxy views are full-screen stages with their own minimal HUD; every other page keeps the standard bar.
  const immersive = pathname === '/' || pathname === '/universe' || /^\/galaxy\/[^/]+\/?$/.test(pathname)
  const [theme, setTheme] = useState<'dark'|'light'>('dark')
  useEffect(() => { document.documentElement.dataset.theme = theme }, [theme])
  const link = ({isActive}:{isActive:boolean}) => 'px-2 py-1 rounded text-sm whitespace-nowrap ' + (isActive ? 'bg-teal text-midnight' : '')
  return (
    <>
      <CustomCursor />
      {!immersive && <nav className="sticky top-0 z-10 border-b backdrop-blur" style={{background:'var(--bg)',borderColor:'var(--line)'}}>
        <div className="flex items-center gap-2 px-4 py-2 overflow-x-auto">
          <NavLink to="/" end className="font-display text-xl mr-3">NEURALIS</NavLink>
          {GALAXIES.map(g => <NavLink key={g.id} to={'/galaxy/'+g.id} className={link}>{g.short}</NavLink>)}
          <NavLink to="/readiness" className={link}>Readiness</NavLink>
          <button className="ml-auto px-2 py-1 border rounded text-sm whitespace-nowrap" style={{borderColor:'var(--line)'}} aria-pressed={reduced}
            onClick={() => setReducedMotion(!reduced)}>{reduced?'Motion off':'Motion on'}</button>
          <button className="px-2 py-1 border rounded text-sm whitespace-nowrap" style={{borderColor:'var(--line)'}}
            onClick={() => setTheme(t => t==='dark'?'light':'dark')}>{theme==='dark'?'Light':'Dark'} theme</button>
        </div>
      </nav>}
      <Routes>
        <Route path="/" element={<LandingPage />} /><Route path="/universe" element={<UniverseHome />} />
        <Route path="/galaxy/:gid" element={<GalaxyPage />} /><Route path="/galaxy/:gid/:pid" element={<PlanetPage />} />
        <Route path="/readiness" element={<Readiness />} /><Route path="/atlas/algorithms/naive-bayes" element={<AtlasPage />} />
        <Route path="/knn" element={<KnnLab />} /><Route path="/naive-bayes" element={<NaiveBayesLab />} /><Route path="/linear-regression" element={<LinRegLab />} /><Route path="/logistic-regression" element={<LogRegLab />} /><Route path="/decision-tree" element={<TreeLab />} /><Route path="/kmeans" element={<KMeansLab />} /><Route path="/pca" element={<PcaLab />} />
        {SECTIONS.filter(s => s.phase > 0).map(s => <Route key={s.path} path={'/'+s.path} element={<Planned path={s.path} />} />)}
      </Routes>
    </>
  )
}

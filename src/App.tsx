import { useEffect, useState } from 'react'
import { NavLink, Route, Routes } from 'react-router-dom'
import Home from './pages/Home'
import Readiness from './pages/Readiness'
import Planned from './components/Planned'
import KnnLab from './pages/KnnLab'
import KMeansLab from './pages/KMeansLab'
import { NaiveBayesLab, LinRegLab, LogRegLab, TreeLab, PcaLab } from './pages/Labs2'
import { SECTIONS } from './data/sections'
export default function App() {
  const [theme, setTheme] = useState<'dark'|'light'>('dark')
  useEffect(() => { document.documentElement.dataset.theme = theme }, [theme])
  const link = ({isActive}:{isActive:boolean}) => 'px-2 py-1 rounded text-sm whitespace-nowrap ' + (isActive ? 'bg-teal text-midnight' : '')
  return (
    <>
      <nav className="sticky top-0 z-10 border-b backdrop-blur" style={{background:'var(--bg)',borderColor:'var(--line)'}}>
        <div className="flex items-center gap-2 px-4 py-2 overflow-x-auto">
          <NavLink to="/" end className="font-display text-xl mr-3">NEURALIS</NavLink>
          {SECTIONS.map(s => <NavLink key={s.path} to={'/'+s.path} className={link}>{s.title}</NavLink>)}
          <NavLink to="/readiness" className={link}>Readiness</NavLink>
          <button className="ml-auto px-2 py-1 border rounded text-sm" style={{borderColor:'var(--line)'}}
            onClick={() => setTheme(t => t==='dark'?'light':'dark')}>{theme==='dark'?'Light':'Dark'} theme</button>
        </div>
      </nav>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/readiness" element={<Readiness />} />
        <Route path="/knn" element={<KnnLab />} /><Route path="/naive-bayes" element={<NaiveBayesLab />} /><Route path="/linear-regression" element={<LinRegLab />} /><Route path="/logistic-regression" element={<LogRegLab />} /><Route path="/decision-tree" element={<TreeLab />} /><Route path="/kmeans" element={<KMeansLab />} /><Route path="/pca" element={<PcaLab />} />
        {SECTIONS.filter(s => s.phase > 0).map(s => <Route key={s.path} path={'/'+s.path} element={<Planned path={s.path} />} />)}
      </Routes>
    </>
  )
}

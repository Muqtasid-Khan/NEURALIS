import { lazy } from 'react'
import { Link } from 'react-router-dom'
import SceneHost from '../components/SceneHost'
import { useReducedMotion, hasWebGL } from '../state/prefs'
import { useQuality } from '../state/quality'

const UniverseScene = lazy(() => import('../three/UniverseScene'))
const noop = () => {}

export default function LandingPage() {
  const reduced = useReducedMotion()
  const { tier, failed } = useQuality()
  const showScene = hasWebGL() && !failed

  return (
    <main className="landing-hero relative min-h-[100svh] overflow-hidden bg-[#02060d] text-[#f5f2ee]">
      {showScene ? (
        <div className="absolute inset-0 z-0" aria-hidden="true">
          <SceneHost>
            <UniverseScene selected={null} onSelect={noop} onHover={noop} onEnter={noop} reduced={reduced} entering={false} tier={tier} />
          </SceneHost>
        </div>
      ) : (
        <div className="landing-orbit-fallback absolute inset-0 z-0" aria-hidden="true">
          <span /><span /><span /><i />
        </div>
      )}

      <div className="landing-vignette absolute inset-0 z-[1] pointer-events-none" aria-hidden="true" />

      <header className="relative z-20 flex items-center px-6 sm:px-10 lg:px-14 pt-7 sm:pt-9">
        <img src="/neuralis-logo.svg" alt="NEURALIS" className="h-8 sm:h-9 w-auto" />
      </header>

      <section className="relative z-10 flex min-h-[calc(100svh-5rem)] items-center px-6 sm:px-10 lg:px-14 pb-16">
        <div className="landing-copy max-w-2xl">
          <p className="landing-eyebrow mb-5 text-[10px] sm:text-xs uppercase tracking-[.34em] text-[#7fd8d0]">
            A universe of machine learning
          </p>
          <h1 className="font-display text-[clamp(3.6rem,8vw,7.8rem)] leading-[.94] tracking-[-.055em]">
            Machine learning
            <span className="block landing-title-accent italic font-normal">in orbit.</span>
          </h1>
          <p className="mt-7 max-w-lg text-base sm:text-lg leading-relaxed text-[#b5c0ce]">
            A library of ten galaxies — from mathematical foundations to working models.
          </p>
          <Link to="/universe" className="landing-enter mt-9 inline-flex min-h-14 items-center gap-5 px-7 sm:px-8 text-sm sm:text-base font-semibold">
            <span>Enter the universe</span>
            <span aria-hidden="true" className="text-lg transition-transform duration-300">↗</span>
          </Link>
        </div>
      </section>

      <div className="pointer-events-none absolute bottom-6 right-6 z-10 hidden sm:block text-[9px] tracking-[.22em] uppercase text-white/35">
        MATH 461 · CASPAM · BZU
      </div>
    </main>
  )
}

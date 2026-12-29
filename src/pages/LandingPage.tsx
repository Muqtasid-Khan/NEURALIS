import { lazy, Suspense } from 'react'
import { Link } from 'react-router-dom'
import SceneHost from '../components/SceneHost'
import { hasWebGL, useReducedMotion } from '../state/prefs'
import { useQuality } from '../state/quality'
import SplashScreen from '../components/SplashScreen'
import AudioControl from '../audio/AudioControl'
import { GALAXIES } from '../data/universe'

const UniverseScene = lazy(() => import('../three/UniverseScene'))
const noLandingNavigation = () => {}

export default function LandingPage() {
  const reduced = useReducedMotion()
  const { tier, failed } = useQuality()
  const canRenderScene = hasWebGL() && !failed
  const planetCount = GALAXIES.reduce((total, galaxy) => total + galaxy.planets.length, 0)

  return (
    <>
    <SplashScreen />
    <main className="landing-hero stage relative isolate h-[100svh] min-h-[100svh] overflow-hidden bg-[#02060d] text-[#f5f2ee]" aria-label="NOESITARA landing page">
      <div className="absolute inset-0 z-0" aria-hidden="true">
        {canRenderScene ? (
          <SceneHost>
            <Suspense fallback={null}>
              <UniverseScene selected={null} onSelect={noLandingNavigation} onHover={noLandingNavigation} onEnter={noLandingNavigation} reduced={reduced} entering={false} tier={tier} />
            </Suspense>
          </SceneHost>
        ) : (
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_72%_48%,rgba(49,91,157,.32),transparent_48%),radial-gradient(ellipse_at_55%_78%,rgba(105,47,125,.2),transparent_52%),#02060d]" />
        )}
      </div>

      <div className="landing-vignette pointer-events-none absolute inset-0 z-[1]" aria-hidden="true" />

      <header className="landing-header pointer-events-none absolute inset-x-0 top-0 z-20 flex items-center justify-between gap-3 px-6 pt-6 sm:px-10 sm:pt-8 lg:px-14">
        <div className="landing-brand-lockup brand-lockup"><img src="/noesitara-logo.png" alt="" className="landing-brand-mark brand-mark" /><span className="landing-wordmark brand-wordmark">NOESITARA</span></div>
        <div className="landing-actions pointer-events-auto flex shrink-0 items-center gap-2 sm:gap-3">
          <AudioControl variant="landing" />
          <Link to="/admin" className="landing-admin-link pointer-events-auto inline-flex min-h-9 shrink-0 items-center justify-center whitespace-nowrap rounded-full border border-[#c6a875]/45 bg-[#0b1420]/65 px-4 py-2 text-[11px] font-semibold tracking-[.12em] text-[#e8d5b2] backdrop-blur-md transition hover:border-[#c6a875] hover:bg-[#172536]">ADMIN LOGIN</Link>
        </div>
      </header>

      <section className="pointer-events-none absolute inset-x-0 bottom-0 top-24 z-10 flex items-center px-6 pb-8 sm:top-28 sm:px-10 sm:pb-10 lg:px-14">
        <div className="landing-copy pointer-events-auto w-full max-w-3xl">
          <p className="landing-eyebrow mb-5 text-[10px] font-semibold uppercase tracking-[.28em] text-[#a9c9c1] sm:mb-6 sm:text-xs sm:tracking-[.32em]">
            A universe of machine learning
          </p>
          <p className="mb-3 font-mono text-[10px] tracking-[.22em] text-[#c6a875] sm:text-[11px]">10 GALAXIES · {planetCount} PLANETS</p>
          <h1 className="landing-heading max-w-[13ch] font-display text-[clamp(3rem,6.4vw,6.1rem)] font-medium leading-[.99] tracking-[-.052em]">
            <span className="block">Machine learning</span>
            <span className="landing-title-accent mt-1 block font-normal italic">in orbit.</span>
          </h1>
          <p className="mt-6 max-w-xl text-sm leading-7 text-[#c0cbd2] sm:mt-7 sm:text-base sm:leading-8">
            Explore ten galaxies of machine learning, from mathematical foundations to intelligent models and interactive experiments.
          </p>
          <Link to="/universe" className="landing-enter mt-7 inline-flex min-h-13 items-center gap-5 px-7 py-3 text-sm font-semibold sm:mt-8 sm:px-8 sm:text-base">
            <span>Enter the universe</span>
            <span aria-hidden="true" className="text-lg">↗</span>
          </Link>
        </div>
      </section>

      <p className="pointer-events-none absolute bottom-5 right-6 z-10 hidden text-[10px] tracking-[.16em] text-white/50 sm:block lg:right-10">
        DRAG TO ROTATE · SCROLL TO EXPLORE
      </p>
    </main>
    </>
  )
}

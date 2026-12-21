import { lazy, Suspense, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import SceneHost from '../components/SceneHost'
import { hasWebGL, useReducedMotion } from '../state/prefs'
import { useQuality } from '../state/quality'

const UniverseScene = lazy(() => import('../three/UniverseScene'))

export default function LandingPage() {
  const reduced = useReducedMotion()
  const navigate = useNavigate()
  const { tier, failed } = useQuality()
  const [selected, setSelected] = useState<string | null>(null)
  const [hovered, setHovered] = useState<string | null>(null)
  // The landing scene is preview-only: pointer interaction may rotate/select,
  // but galaxy entry is reserved for the Enter the universe button.
  const canRenderScene = hasWebGL() && !failed

  return (
    <main className="landing-hero stage relative isolate h-[100svh] min-h-[100svh] overflow-hidden bg-[#02060d] text-[#f5f2ee]" aria-label="NEURALIS landing page">
      <div className="absolute inset-0 z-0" aria-hidden="true">
        {canRenderScene ? (
          <SceneHost>
            <Suspense fallback={null}>
              <UniverseScene
                selected={selected}
                onSelect={setSelected}
                onHover={setHovered}
                onEnter={() => {}}
                reduced={reduced}
                entering={false}
                tier={tier}
              />
            </Suspense>
          </SceneHost>
        ) : (
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_72%_48%,rgba(49,91,157,.32),transparent_48%),radial-gradient(ellipse_at_55%_78%,rgba(105,47,125,.2),transparent_52%),#02060d]" />
        )}
      </div>

      <div className="landing-vignette pointer-events-none absolute inset-0 z-[1]" aria-hidden="true" />

      <header className="pointer-events-none absolute inset-x-0 top-0 z-10 flex items-center px-6 pt-7 sm:px-10 sm:pt-9 lg:px-14">
        <img src="/neuralis-logo.svg" alt="NEURALIS" className="h-8 w-auto sm:h-9" />
      </header>

      <section className="pointer-events-none absolute inset-0 z-10 flex items-center px-6 pb-12 pt-20 sm:px-10 lg:px-14">
        <div className="landing-copy pointer-events-auto max-w-2xl">
          <p className="landing-eyebrow mb-5 text-[10px] uppercase tracking-[.34em] text-[#7fd8d0] sm:text-xs">
            A universe of machine learning
          </p>
          <h1 className="font-display text-[clamp(3.1rem,8vw,7.8rem)] leading-[.94] tracking-[-.055em]">
            Machine learning
            <span className="landing-title-accent block font-normal italic">in orbit.</span>
          </h1>
          <p className="mt-6 max-w-lg text-base leading-relaxed text-[#b5c0ce] sm:mt-7 sm:text-lg">
            A library of ten galaxies — from mathematical foundations to working models.
          </p>
          <Link to="/universe" className="landing-enter mt-8 inline-flex min-h-14 items-center gap-5 px-7 text-sm font-semibold sm:mt-9 sm:px-8 sm:text-base">
            <span>Enter the universe</span>
            <span aria-hidden="true" className="text-lg">↗</span>
          </Link>
        </div>
      </section>

      <p className="pointer-events-none absolute bottom-5 right-6 z-10 hidden text-[10px] tracking-[.16em] text-white/50 sm:block lg:right-10">
        DRAG TO ROTATE · SELECT TO PREVIEW
      </p>
    </main>
  )
}

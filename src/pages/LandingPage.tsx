import { Link } from 'react-router-dom'
import ParticleField from '../components/ParticleField'

export default function LandingPage() {
  return (
    <main className="landing-hero relative isolate min-h-[100svh] h-[100svh] overflow-hidden bg-[#02060d] text-[#f5f2ee]">
      <div className="landing-visual pointer-events-none absolute inset-0 z-0" aria-hidden="true">
        <ParticleField shape={0} moving={false} />
      </div>
      <div className="landing-vignette pointer-events-none absolute inset-0 z-[1]" aria-hidden="true" />
      <header className="relative z-10 flex items-center px-6 sm:px-10 lg:px-14 pt-7 sm:pt-9">
        <img src="/neuralis-logo.svg" alt="NEURALIS" className="h-8 sm:h-9 w-auto" />
      </header>
      <section className="relative z-10 flex h-[calc(100%-5rem)] items-center px-6 sm:px-10 lg:px-14 pb-12">
        <div className="landing-copy max-w-2xl">
          <p className="landing-eyebrow mb-5 text-[10px] sm:text-xs uppercase tracking-[.34em] text-[#7fd8d0]">
            A universe of machine learning
          </p>
          <h1 className="font-display text-[clamp(3.1rem,8vw,7.8rem)] leading-[.94] tracking-[-.055em]">
            Machine learning
            <span className="block landing-title-accent italic font-normal">in orbit.</span>
          </h1>
          <p className="mt-6 sm:mt-7 max-w-lg text-base sm:text-lg leading-relaxed text-[#b5c0ce]">
            A library of ten galaxies — from mathematical foundations to working models.
          </p>
          <Link to="/universe" className="landing-enter mt-8 sm:mt-9 inline-flex min-h-14 items-center gap-5 px-7 sm:px-8 text-sm sm:text-base font-semibold">
            <span>Enter the universe</span>
            <span aria-hidden="true" className="text-lg">↗</span>
          </Link>
        </div>
      </section>
    </main>
  )
}

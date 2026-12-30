import { clamp01, loadPrefs, savePrefs, type AudioPrefs, type PrefsStorage } from './preferences'
import type { AudioContextLike, AudioSnapshot, AudioStatus, EngineLike, EngineModule, SfxName } from './types'

export interface ManagerDeps {
  storage?: PrefsStorage | null
  createContext?: () => AudioContextLike | null
  loadEngine?: () => Promise<EngineModule>
  now?: () => number
  document?: Document | null
  window?: Window | null
}

/** Minimum spacing between two instances of the same effect, in milliseconds. */
export const SFX_MIN_GAP: Record<SfxName, number> = { galaxy: 250, planet: 350, hover: 180, result: 1200, correct: 200, complete: 400 }

function safeStorage(): PrefsStorage | null {
  try {
    if (typeof window === 'undefined') return null
    return window.localStorage
  } catch { return null }
}

function defaultCreateContext(): AudioContextLike | null {
  if (typeof window === 'undefined') return null
  const w = window as typeof window & { webkitAudioContext?: typeof AudioContext }
  const Ctor = window.AudioContext ?? w.webkitAudioContext
  if (!Ctor) return null
  try {
    return new Ctor({ latencyHint: 'playback' }) as unknown as AudioContextLike
  } catch {
    try { return new Ctor() as unknown as AudioContextLike } catch { return null }
  }
}

/**
 * Centralised audio manager for NOESITARA.
 *
 * One instance owns at most one AudioContext and one soundscape engine, so navigating
 * between routes never starts a second soundtrack. The soundscape starts automatically on
 * a visit when the saved preferences allow it; the engine fades it in slowly at a low level.
 * The manager retries on automatic page lifecycle events and resumes on the visitor's first
 * page-wide pointer, touch or keyboard gesture when autoplay is blocked. Visitors who muted
 * the sound stay muted. Browser autoplay policy still governs first-visit audible playback.
 */
export class AudioManager {
  private prefs: AudioPrefs
  private readonly deps: ManagerDeps
  private readonly storage: PrefsStorage | null
  private ctx: AudioContextLike | null = null
  private engine: EngineLike | null = null
  private status: AudioStatus = 'idle'
  private musicPlaying = false
  private loading: Promise<void> | null = null
  private readonly subs = new Set<() => void>()
  private snapshot: AudioSnapshot
  private route: { galaxyId: string | null; planetId: string | null; seen: boolean } = { galaxyId: null, planetId: null, seen: false }
  private environment: string | null = null
  private environmentPlanetId: string | null = null
  private planet: string | null = null
  private attached = false
  private hidden = false
  private readonly lastSfx = new Map<SfxName, number>()
  private cleanups: (() => void)[] = []
  private sfxPlayed = 0
  private hoveredGalaxy: string | null = null
  private transitionActive = false

  constructor(deps: ManagerDeps = {}) {
    this.deps = deps
    this.storage = deps.storage !== undefined ? deps.storage : safeStorage()
    this.prefs = loadPrefs(this.storage)
    this.snapshot = this.makeSnapshot()
  }

  subscribe = (fn: () => void): (() => void) => {
    this.subs.add(fn)
    return () => { this.subs.delete(fn) }
  }

  getSnapshot = (): AudioSnapshot => this.snapshot

  /** The current route, exposed for diagnostics and tests. */
  getRoute() { return { ...this.route } }

  /** Lightweight counters for verification scripts. */
  getStats() { return { sfxPlayed: this.sfxPlayed } }

  private makeSnapshot(): AudioSnapshot {
    const p = this.prefs
    return { enabled: p.enabled, muted: p.muted, music: p.music, sfx: p.sfx, musicVolume: p.musicVolume, sfxVolume: p.sfxVolume, status: this.status }
  }

  private emit() {
    this.snapshot = this.makeSnapshot()
    this.subs.forEach(fn => fn())
  }

  private setStatus(next: AudioStatus) {
    if (this.status === next) return
    this.status = next
    this.emit()
  }

  private setPrefs(patch: Partial<AudioPrefs>) {
    this.prefs = { ...this.prefs, ...patch }
    savePrefs(this.storage, this.prefs)
    this.emit()
  }

  private doc(): Document | null {
    if (this.deps.document !== undefined) return this.deps.document
    return typeof document !== 'undefined' ? document : null
  }

  private win(): Window | null {
    if (this.deps.window !== undefined) return this.deps.window
    return typeof window !== 'undefined' ? window : null
  }

  private musicEffective() {
    return this.prefs.enabled && !this.prefs.muted && this.prefs.music && this.prefs.musicVolume > 0
  }

  private sfxEffective() {
    return this.prefs.enabled && !this.prefs.muted && this.prefs.sfx && this.prefs.sfxVolume > 0
  }

  private canPlaySfx() {
    return this.sfxEffective() && this.status === 'running' && this.engine !== null
  }

  /** Explicit activation: switches sound on (and unmutes) and starts the engine inside the gesture. */
  async enable(): Promise<boolean> {
    if (this.status === 'unavailable') return false
    if (!this.prefs.enabled || this.prefs.muted) this.setPrefs({ enabled: true, muted: false })
    return this.start()
  }

  /**
   * Starts the soundscape automatically on a visit when the saved preferences allow it.
   * The engine fades in gently; lifecycle events retry when browser policy permits playback.
   */
  async autoStart(): Promise<boolean> {
    if (this.status === 'unavailable' || !this.prefs.enabled || this.prefs.muted) return false
    return this.start()
  }

  /**
   * Boots the AudioContext and engine once. Safe to call repeatedly: later calls only
   * resume a suspended context or retry after a blocked resume.
   */
  async start(): Promise<boolean> {
    if (this.status === 'unavailable') return false

    // Attempt to resume the existing context whenever automatic startup is retried.
    // Whether audible playback is permitted is decided by the browser's autoplay policy.
    if (this.ctx) {
      const resume = this.resumeContext()
      if (this.engine) {
        await resume
        this.sync()
        return this.status === 'running' || this.status === 'starting'
      }
      if (this.loading) {
        const loading = this.loading
        await resume
        await loading
        this.sync()
        return this.status === 'running' || this.status === 'starting'
      }
    }

    if (!this.loading) this.loading = this.boot()
    await this.loading
    return this.status === 'running' || this.status === 'starting'
  }

  private async boot(): Promise<void> {
    this.setStatus('starting')
    let ctx: AudioContextLike | null = null
    try { ctx = this.deps.createContext ? this.deps.createContext() : defaultCreateContext() } catch { ctx = null }
    if (!ctx) {
      this.loading = null
      this.setStatus('unavailable')
      return
    }
    this.ctx = ctx
    ctx.onstatechange = () => this.sync()
    // Attempt playback immediately during page-load startup. Browsers may reject this
    // until user activation; ctx.onstatechange / sync() reconcile the resulting state.
    let resumed: Promise<void>
    try { resumed = Promise.resolve(ctx.resume()) } catch { resumed = Promise.resolve() }
    resumed.catch(() => { /* handled through ctx.state */ })
    try {
      const mod: EngineModule = await (this.deps.loadEngine ? this.deps.loadEngine() : import('./engine'))
      if (this.ctx !== ctx) return
      const engine = mod.createEngine(ctx)
      this.engine = engine
      engine.setMusicVolume(this.prefs.musicVolume)
      engine.setSfxVolume(this.prefs.sfxVolume)
      if (this.route.galaxyId) engine.setGalaxy(this.route.galaxyId)
      engine.setEnvironment?.(this.environment, this.environmentPlanetId)
      engine.setPlanet?.(this.planet ?? this.route.planetId)
    } catch {
      this.ctx = null
      this.engine = null
      this.loading = null
      try { await ctx.close() } catch { /* ignore */ }
      this.setStatus('unavailable')
      return
    }
    this.loading = null
    this.sync()
    // If the browser lifts the autoplay block on its own, the state change starts the music.
    Promise.resolve(resumed).then(() => this.sync(), () => this.sync())
  }

  private async resumeContext(): Promise<void> {
    if (!this.ctx || this.ctx.state === 'running') return
    try { await this.ctx.resume() } catch { /* stays blocked until the next gesture */ }
  }

  private applyMusic() {
    if (!this.engine || this.status !== 'running') return
    if (this.musicEffective()) {
      this.engine.setMusicVolume(this.prefs.musicVolume)
      if (!this.musicPlaying) { this.musicPlaying = true; this.engine.startMusic() }
    } else if (this.musicPlaying) {
      this.musicPlaying = false
      this.engine.stopMusic(1.2)
    }
  }

  /** Reconciles the engine with the preferences and the AudioContext state. */
  private sync() {
    if (!this.ctx || !this.engine) return
    if (this.ctx.state !== 'running') {
      this.setStatus(this.hidden ? 'suspended' : this.prefs.enabled && !this.prefs.muted ? 'blocked' : 'idle')
      return
    }
    this.engine.setSfxVolume(this.prefs.sfxVolume)
    this.setStatus('running')
    this.applyMusic()
  }

  /** Master toggle: enables sound on first use, otherwise mutes / unmutes. */
  async toggle(): Promise<void> {
    if (this.status === 'unavailable') return
    if (!this.prefs.enabled) { await this.enable(); return }
    if (this.prefs.muted) {
      this.setPrefs({ muted: false })
      await this.start()
      return
    }
    // Persisted-on visitors, or a context that was blocked: the first click starts playback.
    if (!this.ctx || this.status === 'idle' || this.status === 'blocked' || this.status === 'starting') {
      await this.start()
      return
    }
    this.setPrefs({ muted: true })
    this.sync()
  }

  async setMusic(on: boolean): Promise<void> {
    if (this.status === 'unavailable') return
    if (!on) {
      this.setPrefs({ music: false })
      this.applyMusic()
      return
    }
    const wake = !(this.prefs.enabled && !this.prefs.muted)
    this.setPrefs(wake ? { music: true, enabled: true, muted: false } : { music: true })
    await this.start()
  }

  async setSfx(on: boolean): Promise<void> {
    if (this.status === 'unavailable') return
    if (!on) {
      this.setPrefs({ sfx: false })
      return
    }
    const wake = !(this.prefs.enabled && !this.prefs.muted)
    this.setPrefs(wake ? { sfx: true, enabled: true, muted: false } : { sfx: true })
    await this.start()
  }

  setMusicVolume(value: number): void {
    this.setPrefs({ musicVolume: clamp01(value) })
    this.applyMusic()
  }

  setSfxVolume(value: number): void {
    this.setPrefs({ sfxVolume: clamp01(value) })
    if (this.engine && this.status === 'running') this.engine.setSfxVolume(this.prefs.sfxVolume)
  }

  /** Plays a short effect when sound is active; silently ignored otherwise. */
  playSfx(name: SfxName, delaySeconds = 0): boolean {
    if (!this.canPlaySfx() || !this.engine) return false
    const now = this.deps.now ? this.deps.now() : Date.now()
    const last = this.lastSfx.get(name)
    if (last !== undefined && now - last < SFX_MIN_GAP[name]) return false
    this.lastSfx.set(name, now)
    this.sfxPlayed++
    this.engine.sfx(name, delaySeconds)
    return true
  }

  /** Play one quiet discovery tick when entering a different galaxy's hit area. */
  hoverGalaxy(galaxyId: string | null): void {
    if (!galaxyId) { this.hoveredGalaxy = null; return }
    if (this.hoveredGalaxy === galaxyId) return
    this.hoveredGalaxy = galaxyId
    this.playSfx('hover')
  }

  /** Travel layer is held for the camera's actual approach and stopped on arrival. */
  startTransition(kind: 'galaxy' | 'planet'): void {
    if (this.transitionActive) this.engine?.stopTransition?.()
    this.transitionActive = true
    if (this.canPlaySfx()) this.engine?.startTransition?.(kind)
  }

  stopTransition(): void {
    if (!this.transitionActive) return
    this.transitionActive = false
    this.engine?.stopTransition?.()
  }

  /** Selects a planet's own musical identity, or null for the open-space score. */
  setPlanet(planetId: string | null): void {
    if (this.planet === planetId) return
    this.planet = planetId
    this.engine?.setPlanet?.(planetId)
  }

  /** Selects the weather layer (atmosphere family) for the soundtrack; null returns to open space. */
  setEnvironment(family: string | null, planetId: string | null = null): void {
    if (this.environment === family && this.environmentPlanetId === planetId) return
    this.environment = family
    this.environmentPlanetId = planetId
    this.engine?.setEnvironment?.(family, planetId)
  }

  /**
   * Updates the current galaxy / planet context from the route. Moving to a different
   * galaxy triggers the spatial whoosh and retunes the harmony; entering a planet adds a
   * soft arrival bloom. The initial route never plays an effect.
   */
  setRoute(pathname: string): void {
    const parts = pathname.split('/').filter(Boolean)
    const isGalaxy = parts[0] === 'galaxy'
    const galaxyId = isGalaxy ? (parts[1] ?? null) : null
    const planetId = isGalaxy ? (parts[2] ?? null) : null
    const prev = this.route
    const first = !prev.seen
    this.route = { galaxyId, planetId, seen: true }
    if (galaxyId && galaxyId !== prev.galaxyId) this.engine?.setGalaxy(galaxyId)
    if (first) return
    // Travel cues are driven by the camera transition, never by route changes.
  }

  /** Installs page-wide gesture, automatic lifecycle and laboratory-result listeners once. */
  attach(): void {
    if (this.attached) return
    const doc = this.doc(), win = this.win()
    if (!doc || !win) return
    this.attached = true

    // A real visitor gesture anywhere on the page is the fallback unlock for browsers
    // that rejected audible autoplay. The explicit sound button is intentionally excluded:
    // its own click handler must perform the first start, otherwise this capture listener can
    // resume the context before the click handler runs and make that same click look like a
    // second toggle (immediately muting the sound on touch devices).
    const gesture = (event: Event) => {
      const target = event.target as Element | null
      if (target?.closest?.('.ns-audio-main')) return
      void this.onGesture()
    }
    for (const ev of ['pointerdown', 'touchstart', 'touchend', 'keydown'] as const) {
      win.addEventListener(ev, gesture, { capture: true, passive: true })
      this.cleanups.push(() => win.removeEventListener(ev, gesture, { capture: true } as EventListenerOptions))
    }

    const onVis = () => this.onVisibility()
    doc.addEventListener('visibilitychange', onVis)
    this.cleanups.push(() => doc.removeEventListener('visibilitychange', onVis))
    // Also retry when the browser restores or focuses the page.
    const onPageShow = () => { if (!doc.hidden) void this.autoStart() }
    const onFocus = () => { if (!doc.hidden) void this.autoStart() }
    win.addEventListener('pageshow', onPageShow)
    win.addEventListener('focus', onFocus)
    this.cleanups.push(() => {
      win.removeEventListener('pageshow', onPageShow)
      win.removeEventListener('focus', onFocus)
    })
    const onUp = (e: Event) => this.onLabInteraction(e, 'pointerup')
    const onKey = (e: Event) => this.onLabInteraction(e, 'keyup')
    const onChange = (e: Event) => this.onLabInteraction(e, 'change')
    doc.addEventListener('pointerup', onUp, true)
    doc.addEventListener('keyup', onKey, true)
    doc.addEventListener('change', onChange, true)
    this.cleanups.push(() => {
      doc.removeEventListener('pointerup', onUp, true)
      doc.removeEventListener('keyup', onKey, true)
      doc.removeEventListener('change', onChange, true)
    })
  }

  detach(): void {
    this.attached = false
    this.cleanups.forEach(fn => fn())
    this.cleanups = []
  }

  /** Resume sound from the first real interaction anywhere on the page. */
  private async onGesture() {
    if (!this.prefs.enabled || this.prefs.muted || this.status === 'unavailable') return
    if (!this.ctx || this.status === 'blocked' || this.status === 'idle' || this.status === 'starting') {
      await this.start()
      // If the engine was still loading when the gesture arrived, make one more
      // resume attempt while the browser's user-activation window is still active.
      if (this.status === 'blocked' || this.status === 'idle') await this.start()
    }
  }

  private onVisibility() {
    const doc = this.doc()
    if (!doc) return
    const hidden = !!doc.hidden
    if (hidden === this.hidden) return
    this.hidden = hidden
    if (!this.ctx) return
    if (hidden) {
      if (this.ctx.state === 'running') {
        try { Promise.resolve(this.ctx.suspend()).catch(() => {}) } catch { /* ignore */ }
      }
      if (this.status === 'running') this.setStatus('suspended')
      return
    }
    if (this.prefs.enabled && !this.prefs.muted && (this.musicEffective() || this.sfxEffective())) {
      try { Promise.resolve(this.ctx.resume()).then(() => this.sync()).catch(() => this.sync()) } catch { this.sync() }
    }
  }

  /** A slider release or select change inside a laboratory is a meaningful result, not a routine tick. */
  private onLabInteraction(e: Event, kind: 'pointerup' | 'keyup' | 'change') {
    if (!this.sfxEffective() || this.status !== 'running') return
    const target = e.target as (Element & { type?: string }) | null
    if (!target || typeof target.closest !== 'function' || typeof target.getBoundingClientRect !== 'function') return
    const lab = target.closest('[data-lab]')
    if (!lab) return
    const tag = target.tagName
    const isRange = tag === 'INPUT' && target.type === 'range'
    let meaningful = false
    if (kind === 'change') meaningful = tag === 'SELECT'
    else if (kind === 'pointerup') meaningful = isRange
    else if (kind === 'keyup') meaningful = isRange && /^Arrow/.test((e as KeyboardEvent).key ?? '')
    if (!meaningful) return
    const win = this.win()
    const rect = lab.getBoundingClientRect()
    if (win && (rect.bottom < 0 || rect.top > win.innerHeight)) return
    this.playSfx('result')
  }

  dispose(): void {
    this.detach()
    try { this.engine?.dispose() } catch { /* ignore */ }
    try { Promise.resolve(this.ctx?.close()).catch(() => {}) } catch { /* ignore */ }
    this.engine = null
    this.ctx = null
    this.loading = null
    this.musicPlaying = false
    this.lastSfx.clear()
    this.transitionActive = false
    this.hoveredGalaxy = null
    this.setStatus('idle')
  }
}

import { describe, expect, it, vi } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { AudioManager } from './manager'
import { AUDIO_STORAGE_KEY, DEFAULT_AUDIO_PREFS, clamp01, loadPrefs, savePrefs } from './preferences'
import { GALAXY_TONES, PROGRESSION, QUIET_WEATHER, WEATHER_TONES, galaxyTone, weatherTone } from './engine'
import AudioControl from './AudioControl'
import type { AudioContextLike, EngineModule } from './types'

function makeStorage(initial: Record<string, string> = {}) {
  const map = new Map(Object.entries(initial))
  return {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => { map.set(k, String(v)) },
    dump: () => Object.fromEntries(map),
  }
}

function makeCtx(initial: 'suspended' | 'running' = 'suspended') {
  const ctx: AudioContextLike & { resume: ReturnType<typeof vi.fn>; suspend: ReturnType<typeof vi.fn>; close: ReturnType<typeof vi.fn> } = {
    state: initial,
    currentTime: 0,
    onstatechange: null,
    resume: vi.fn(async () => { ctx.state = 'running'; ctx.onstatechange?.() }),
    suspend: vi.fn(async () => { ctx.state = 'suspended'; ctx.onstatechange?.() }),
    close: vi.fn(async () => { ctx.state = 'closed' }),
  }
  return ctx
}

function makeEngine() {
  return {
    startMusic: vi.fn(), stopMusic: vi.fn(), setMusicVolume: vi.fn(), setSfxVolume: vi.fn(),
    setGalaxy: vi.fn(), sfx: vi.fn(), startTransition: vi.fn(), stopTransition: vi.fn(), dispose: vi.fn(),
  }
}

function setup(opts: { prefs?: Record<string, string>; initial?: 'suspended' | 'running' } = {}) {
  const ctx = makeCtx(opts.initial)
  const engine = makeEngine()
  const storage = makeStorage(opts.prefs)
  const loadEngine = vi.fn(async (): Promise<EngineModule> => ({ createEngine: () => engine }))
  const createContext = vi.fn(() => ctx as AudioContextLike | null)
  let now = 10_000
  const manager = new AudioManager({ storage, createContext, loadEngine, now: () => now, document: null, window: null })
  return { manager, ctx, engine, storage, loadEngine, createContext, tick: (ms: number) => { now += ms } }
}

class FakeDoc extends EventTarget { hidden = false }
class FakeWin extends EventTarget { innerHeight = 900 }

const flush = () => new Promise(resolve => setTimeout(resolve, 0))

describe('audio preferences', () => {
  it('falls back to defaults when storage is missing, empty or corrupt', () => {
    expect(loadPrefs(null)).toEqual(DEFAULT_AUDIO_PREFS)
    expect(loadPrefs(makeStorage())).toEqual(DEFAULT_AUDIO_PREFS)
    expect(loadPrefs(makeStorage({ [AUDIO_STORAGE_KEY]: '{not json' }))).toEqual(DEFAULT_AUDIO_PREFS)
    expect(loadPrefs(makeStorage({ [AUDIO_STORAGE_KEY]: 'null' }))).toEqual(DEFAULT_AUDIO_PREFS)
  })

  it('round-trips valid values and clamps volumes', () => {
    const storage = makeStorage()
    savePrefs(storage, { enabled: true, muted: false, music: false, sfx: true, musicVolume: 0.35, sfxVolume: 0.8 })
    expect(loadPrefs(storage)).toEqual({ enabled: true, muted: false, music: false, sfx: true, musicVolume: 0.35, sfxVolume: 0.8 })
    const dirty = makeStorage({ [AUDIO_STORAGE_KEY]: JSON.stringify({ enabled: 'yes', musicVolume: 9, sfxVolume: -3 }) })
    const loaded = loadPrefs(dirty)
    expect(loaded.enabled).toBe(true)
    expect(loaded.musicVolume).toBe(1)
    expect(loaded.sfxVolume).toBe(0)
    expect(clamp01(Number.NaN)).toBe(0)
  })

  it('ships with sound on by default at a gentle starting level', () => {
    expect(DEFAULT_AUDIO_PREFS).toMatchObject({ enabled: true, muted: false, music: true, sfx: true })
    expect(DEFAULT_AUDIO_PREFS.musicVolume).toBeGreaterThan(0)
    expect(DEFAULT_AUDIO_PREFS.musicVolume).toBeLessThanOrEqual(0.35)
    expect(DEFAULT_AUDIO_PREFS.sfxVolume).toBeGreaterThan(0)
    expect(DEFAULT_AUDIO_PREFS.sfxVolume).toBeLessThanOrEqual(0.45)
  })
})

describe('soundscape identity', () => {
  it('defines one modal colour for each of the ten galaxies and a coherent progression', () => {
    expect(Object.keys(GALAXY_TONES)).toHaveLength(10)
    for (const tone of Object.values(GALAXY_TONES)) {
      expect(tone.root).toBeGreaterThanOrEqual(-5)
      expect(tone.root).toBeLessThanOrEqual(5)
      expect(tone.start).toBeGreaterThanOrEqual(0)
      expect(tone.start).toBeLessThan(PROGRESSION.length)
      expect(tone.brightness).toBeGreaterThan(0)
      expect(tone.air).toBeGreaterThan(0)
      expect(tone.chime).toBeGreaterThan(0)
      expect(['organ', 'strings', 'glass', 'brass']).toContain(tone.timbre)
      expect(tone.pulse).toBeGreaterThan(0)
      expect(tone.pulse).toBeLessThanOrEqual(1)
    }
    expect(new Set(Object.values(GALAXY_TONES).map(t => t.timbre))).toEqual(new Set(['organ', 'strings', 'glass', 'brass']))
    expect(PROGRESSION).toHaveLength(6)
    for (const chord of PROGRESSION) expect(chord).toHaveLength(5)
    expect(galaxyTone('mathematics').root).toBe(2)
    expect(galaxyTone('unknown-galaxy')).toEqual(galaxyTone(undefined))
  })

  it('keeps the planet atmosphere layer quiet and resonant rather than noisy', () => {
    expect(weatherTone(null)).toBe(QUIET_WEATHER)
    expect(weatherTone('unknown')).toBe(QUIET_WEATHER)
    for (const tone of Object.values(WEATHER_TONES)) {
      expect(tone.gain).toBeGreaterThan(0)
      expect(tone.gain).toBeLessThanOrEqual(0.1)
      expect(tone.toneGain).toBeGreaterThan(0)
      expect(tone.toneGain).toBeLessThanOrEqual(0.06)
      expect(tone.tone).toBeGreaterThan(0)
      expect(tone.freq).toBeGreaterThan(0)
    }
    expect(weatherTone('a').tone).toBeGreaterThan(weatherTone('r').tone)
  })
})

describe('AudioManager', () => {
  it('auto-starts on the first visit without waiting for a click', async () => {
    const { manager, createContext, loadEngine, engine } = setup()
    expect(manager.getSnapshot()).toMatchObject({ enabled: true, muted: false, status: 'idle' })
    expect(await manager.autoStart()).toBe(true)
    expect(createContext).toHaveBeenCalledTimes(1)
    expect(loadEngine).toHaveBeenCalledTimes(1)
    expect(engine.startMusic).toHaveBeenCalledTimes(1)
    expect(manager.getSnapshot()).toMatchObject({ enabled: true, status: 'running' })
  })

  it('starts sound directly from the Enter the universe control gesture', async () => {
    const { manager, ctx, engine } = setup()
    let allow = false
    ctx.resume.mockImplementation(async () => {
      if (!allow) throw new Error('NotAllowedError')
      ctx.state = 'running'
      ctx.onstatechange?.()
    })
    await manager.autoStart()
    expect(manager.getSnapshot().status).toBe('blocked')
    expect(engine.startMusic).not.toHaveBeenCalled()

    // The entry control invokes this synchronously on pointerdown, before route navigation.
    allow = true
    manager.resumeFromGesture()
    await flush(); await flush()
    expect(ctx.resume).toHaveBeenCalledTimes(2)
    expect(manager.getSnapshot().status).toBe('running')
    expect(engine.startMusic).toHaveBeenCalledTimes(1)
    manager.dispose()
  })

  it('stays silent on a visit for visitors who muted or switched sound off', async () => {
    for (const prefs of [{ ...DEFAULT_AUDIO_PREFS, muted: true }, { ...DEFAULT_AUDIO_PREFS, enabled: false }]) {
      const storage = makeStorage()
      savePrefs(storage, prefs)
      const ctx = makeCtx(), engine = makeEngine()
      const createContext = vi.fn(() => ctx as AudioContextLike | null)
      const manager = new AudioManager({ storage, createContext, loadEngine: async () => ({ createEngine: () => engine }), document: null, window: null })
      expect(await manager.autoStart()).toBe(false)
      expect(createContext).not.toHaveBeenCalled()
      expect(engine.startMusic).not.toHaveBeenCalled()
    }
  })

  it('enables once, reuses the single context and starts the soundtrack', async () => {
    const { manager, ctx, engine, createContext, loadEngine, storage } = setup()
    await manager.enable()
    expect(createContext).toHaveBeenCalledTimes(1)
    expect(loadEngine).toHaveBeenCalledTimes(1)
    expect(ctx.resume).toHaveBeenCalled()
    expect(engine.startMusic).toHaveBeenCalledTimes(1)
    expect(manager.getSnapshot()).toMatchObject({ enabled: true, muted: false, status: 'running' })
    expect(engine.setMusicVolume).toHaveBeenCalledWith(DEFAULT_AUDIO_PREFS.musicVolume)

    // Toggling mute/unmute and navigating must never spin up a second context or engine.
    await manager.toggle()
    expect(manager.getSnapshot().muted).toBe(true)
    expect(JSON.parse(storage.dump()[AUDIO_STORAGE_KEY]).muted).toBe(true)
    expect(engine.stopMusic).toHaveBeenCalledWith(1.2)
    await manager.toggle()
    expect(manager.getSnapshot().muted).toBe(false)
    expect(engine.startMusic).toHaveBeenCalledTimes(2)
    await manager.start()
    await manager.enable()
    expect(createContext).toHaveBeenCalledTimes(1)
    expect(loadEngine).toHaveBeenCalledTimes(1)
  })

  it('applies and persists music and effects preferences independently', async () => {
    const { manager, engine, storage } = setup()
    await manager.enable()
    manager.setMusicVolume(0.35)
    manager.setSfxVolume(0.8)
    expect(engine.setMusicVolume).toHaveBeenLastCalledWith(0.35)
    expect(engine.setSfxVolume).toHaveBeenLastCalledWith(0.8)
    await manager.setMusic(false)
    expect(engine.stopMusic).toHaveBeenCalledWith(1.2)
    await manager.setSfx(false)
    expect(manager.playSfx('result')).toBe(false)
    expect(engine.sfx).not.toHaveBeenCalled()
    const saved = JSON.parse(storage.dump()[AUDIO_STORAGE_KEY])
    expect(saved).toMatchObject({ music: false, sfx: false, musicVolume: 0.35, sfxVolume: 0.8 })
  })

  it('restores persisted preferences on a later visit and starts the soundtrack by itself', async () => {
    const storage = makeStorage()
    savePrefs(storage, { enabled: true, muted: false, music: true, sfx: false, musicVolume: 0.4, sfxVolume: 0.5 })
    const ctx = makeCtx()
    const engine = makeEngine()
    const createContext = vi.fn(() => ctx as AudioContextLike | null)
    const manager = new AudioManager({ storage, createContext, loadEngine: async () => ({ createEngine: () => engine }), document: null, window: null })
    expect(manager.getSnapshot()).toMatchObject({ enabled: true, musicVolume: 0.4, sfx: false, status: 'idle' })
    expect(await manager.autoStart()).toBe(true)
    expect(createContext).toHaveBeenCalledTimes(1)
    expect(manager.getSnapshot()).toMatchObject({ muted: false, status: 'running', musicVolume: 0.4, sfx: false })
    expect(engine.startMusic).toHaveBeenCalledTimes(1)
    expect(engine.setMusicVolume).toHaveBeenCalledWith(0.4)
  })

  it('keeps route changes silent and drives travel audio through camera transition lifecycle', async () => {
    const { manager, engine } = setup()
    manager.setRoute('/galaxy/algorithms/knn')
    await manager.enable()
    expect(engine.setGalaxy).toHaveBeenCalledWith('algorithms')
    expect(engine.sfx).not.toHaveBeenCalled()

    // Route changes only update musical context; camera arrival effects must not
    // be inferred from pathname changes (which can happen before the camera moves).
    manager.setRoute('/galaxy/data-science/dataset-repository')
    expect(engine.setGalaxy).toHaveBeenLastCalledWith('data-science')
    expect(engine.sfx).not.toHaveBeenCalled()

    manager.setRoute('/galaxy/data-science/preprocessing')
    manager.setRoute('/universe')
    manager.setRoute('/galaxy/algorithms')
    expect(engine.sfx).not.toHaveBeenCalled()

    // The scene's camera transition callbacks own the start/stop lifecycle.
    manager.startTransition('galaxy')
    expect(engine.startTransition).toHaveBeenCalledWith('galaxy')
    manager.stopTransition()
    expect(engine.stopTransition).toHaveBeenCalledTimes(1)

    manager.startTransition('planet')
    expect(engine.startTransition).toHaveBeenCalledWith('planet')
    manager.stopTransition()
    expect(engine.stopTransition).toHaveBeenCalledTimes(2)
  })

  it('throttles repeated effects and ignores them while muted', async () => {
    const { manager, engine, tick } = setup()
    await manager.enable()
    expect(manager.playSfx('result')).toBe(true)
    expect(manager.playSfx('result')).toBe(false)
    tick(1300)
    expect(manager.playSfx('result')).toBe(true)
    await manager.toggle()
    engine.sfx.mockClear()
    tick(2000)
    expect(manager.playSfx('result')).toBe(false)
    expect(engine.sfx).not.toHaveBeenCalled()
  })

  it('fails gracefully when audio is unavailable or the engine cannot load', async () => {
    const noCtx = setup()
    noCtx.createContext.mockReturnValue(null)
    expect(await noCtx.manager.enable()).toBe(false)
    expect(noCtx.manager.getSnapshot().status).toBe('unavailable')
    await noCtx.manager.toggle()
    expect(noCtx.manager.getSnapshot().status).toBe('unavailable')

    const badEngine = setup()
    badEngine.loadEngine.mockRejectedValueOnce(new Error('chunk failed'))
    expect(await badEngine.manager.enable()).toBe(false)
    expect(badEngine.manager.getSnapshot().status).toBe('unavailable')
    expect(badEngine.ctx.close).toHaveBeenCalled()
  })

  it('stays blocked when the browser rejects resume, then recovers on the next gesture', async () => {
    const { manager, ctx, engine } = setup()
    let allow = false
    ctx.resume.mockImplementation(async () => { if (allow) { ctx.state = 'running'; ctx.onstatechange?.() } else throw new Error('NotAllowedError') })
    await manager.enable()
    expect(manager.getSnapshot().status).toBe('blocked')
    expect(engine.startMusic).not.toHaveBeenCalled()
    allow = true
    await manager.toggle()
    expect(ctx.resume).toHaveBeenCalledTimes(2)
    expect(manager.getSnapshot().status).toBe('running')
    expect(engine.startMusic).toHaveBeenCalledTimes(1)
  })

  it('suspends while the tab is hidden and resumes when it returns', async () => {
    const doc = new FakeDoc(), win = new FakeWin()
    const ctx = makeCtx()
    const engine = makeEngine()
    const manager = new AudioManager({ storage: makeStorage(), createContext: () => ctx, loadEngine: async () => ({ createEngine: () => engine }), document: doc as unknown as Document, window: win as unknown as Window })
    manager.attach()
    await manager.enable()
    doc.hidden = true
    doc.dispatchEvent(new Event('visibilitychange'))
    await flush()
    expect(ctx.suspend).toHaveBeenCalled()
    expect(manager.getSnapshot().status).toBe('suspended')
    doc.hidden = false
    doc.dispatchEvent(new Event('visibilitychange'))
    await flush()
    expect(ctx.resume).toHaveBeenCalledTimes(2)
    expect(manager.getSnapshot().status).toBe('running')
    manager.dispose()
    expect(engine.dispose).toHaveBeenCalled()
  })

  it('waits for the first gesture when the browser blocks autoplay, then starts without another click', async () => {
    const doc = new FakeDoc(), win = new FakeWin()
    const ctx = makeCtx()
    let allow = false
    ctx.resume.mockImplementation(async () => { if (allow) { ctx.state = 'running'; ctx.onstatechange?.() } else throw new Error('NotAllowedError') })
    const engine = makeEngine()
    const createContext = vi.fn(() => ctx)
    const manager = new AudioManager({ storage: makeStorage(), createContext, loadEngine: async () => ({ createEngine: () => engine }), document: doc as unknown as Document, window: win as unknown as Window })
    manager.attach()
    expect(await manager.autoStart()).toBe(false)
    expect(createContext).toHaveBeenCalledTimes(1)
    expect(manager.getSnapshot().status).toBe('blocked')
    expect(engine.startMusic).not.toHaveBeenCalled()
    allow = true
    win.dispatchEvent(new Event('pointerdown'))
    await flush(); await flush(); await flush()
    expect(createContext).toHaveBeenCalledTimes(1)
    expect(engine.startMusic).toHaveBeenCalledTimes(1)
    expect(manager.getSnapshot().status).toBe('running')
    manager.detach()
  })

  it('uses the first navigation gesture to resume autoplay while the engine bundle is still loading', async () => {
    const doc = new FakeDoc(), win = new FakeWin()
    const ctx = makeCtx()
    let allow = false
    ctx.resume.mockImplementation(async () => {
      if (!allow) throw new Error('NotAllowedError')
      ctx.state = 'running'
      ctx.onstatechange?.()
    })
    const engine = makeEngine()
    let resolveEngine!: (module: EngineModule) => void
    const loadEngine = vi.fn(() => new Promise<EngineModule>(resolve => { resolveEngine = resolve }))
    const manager = new AudioManager({
      storage: makeStorage(),
      createContext: () => ctx,
      loadEngine,
      document: doc as unknown as Document,
      window: win as unknown as Window,
    })

    manager.attach()
    const initialBoot = manager.autoStart()
    expect(manager.getSnapshot().status).toBe('starting')
    expect(ctx.resume).toHaveBeenCalledTimes(1)

    // The visitor's first interaction (for example, Enter the universe) must unlock
    // the existing context even though the dynamically imported engine is not ready yet.
    allow = true
    win.dispatchEvent(new Event('pointerdown'))
    expect(ctx.resume).toHaveBeenCalledTimes(2)

    resolveEngine({ createEngine: () => engine })
    await initialBoot
    await flush()
    expect(manager.getSnapshot().status).toBe('running')
    expect(engine.startMusic).toHaveBeenCalledTimes(1)
    manager.dispose()
  })

  it('plays a single soft result tone when a laboratory slider is released, never on every keystroke', async () => {
    const doc = new FakeDoc(), win = new FakeWin()
    const ctx = makeCtx()
    const engine = makeEngine()
    let now = 5000
    const manager = new AudioManager({ storage: makeStorage(), createContext: () => ctx, loadEngine: async () => ({ createEngine: () => engine }), document: doc as unknown as Document, window: win as unknown as Window, now: () => now })
    manager.attach()
    await manager.enable()
    const lab = { getBoundingClientRect: () => ({ top: 100, bottom: 500 }), tagName: 'SECTION' }
    const target = (tagName: string, type = '', closest: unknown = lab) => ({ tagName, type, closest: () => closest, getBoundingClientRect: () => ({ top: 100, bottom: 500 }) })
    const fire = (kind: string, t: unknown, extra: Record<string, unknown> = {}) => {
      const ev = new Event(kind, { bubbles: true })
      Object.defineProperty(ev, 'target', { value: t })
      Object.assign(ev, extra)
      doc.dispatchEvent(ev)
    }
    fire('pointerup', target('INPUT', 'range'))
    expect(engine.sfx).toHaveBeenCalledWith('result', 0)
    engine.sfx.mockClear()
    fire('pointerup', target('INPUT', 'range')) // within the 1.2 s cooldown
    expect(engine.sfx).not.toHaveBeenCalled()
    now += 1500
    fire('keyup', target('INPUT', 'range'), { key: 'Tab' })
    fire('change', target('INPUT', 'range'))
    expect(engine.sfx).not.toHaveBeenCalled()
    fire('keyup', target('INPUT', 'range'), { key: 'ArrowRight' })
    expect(engine.sfx).toHaveBeenCalledWith('result', 0)
    engine.sfx.mockClear(); now += 1500
    fire('pointerup', target('BUTTON', 'button'))
    fire('pointerup', target('INPUT', 'range', null)) // outside a laboratory
    expect(engine.sfx).not.toHaveBeenCalled()
    manager.dispose()
  })
})

describe('AudioControl', () => {
  it('renders the sound pill waiting for the first gesture and a closed mixer by default', () => {
    const html = renderToStaticMarkup(<AudioControl variant="nav" />)
    expect(html).toContain('ns-audio--nav')
    expect(html).toContain('aria-label="Start NOESITARA soundscape"')
    expect(html).toContain('aria-expanded="false"')
    expect(html).toContain('Tap for sound')
    expect(html).not.toContain('ns-audio-panel')
  })
})

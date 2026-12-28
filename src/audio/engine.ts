import type { EngineLike, SfxName } from './types'

/**
 * NOESITARA soundscape engine — an original, fully synthesized generative score.
 *
 * Nothing is downloaded or sampled: the soundtrack is produced live from Web Audio
 * oscillators, filtered noise and a procedurally generated reverb impulse, so the site
 * ships no audio files, has no licensing obligations, and the music never has a loop seam.
 *
 * Layers: a slow modal chord progression (warm saw/triangle pads through a moving low-pass),
 * a sub drone, a band-passed "space air" bed, sparse glass chimes in the current chord,
 * and short effects for galaxy travel, planet arrival and learning milestones.
 */

const midiToHz = (m: number) => 440 * Math.pow(2, (m - 69) / 12)

export interface GalaxyTone {
  /** Transposition in semitones relative to D. */
  root: number
  /** Low-pass brightness of the pad cluster, 0..1. */
  brightness: number
  /** Level of the airy noise bed, 0..1. */
  air: number
  /** Density and level of the chimes, 0..1. */
  chime: number
  /** Index of the chord in the progression the galaxy opens on. */
  start: number
}

export const DEFAULT_TONE: GalaxyTone = { root: 0, brightness: 0.62, air: 0.5, chime: 0.55, start: 0 }

/** Ten modal colours — one per galaxy — that share the same progression and timbre. */
export const GALAXY_TONES: Record<string, GalaxyTone> = {
  algorithms: { root: 0, brightness: 0.58, air: 0.45, chime: 0.55, start: 0 },
  artifacts: { root: -2, brightness: 0.5, air: 0.4, chime: 0.45, start: 2 },
  mathematics: { root: 2, brightness: 0.7, air: 0.55, chime: 0.6, start: 1 },
  'data-science': { root: 5, brightness: 0.6, air: 0.5, chime: 0.5, start: 3 },
  visualization: { root: 3, brightness: 0.78, air: 0.62, chime: 0.75, start: 4 },
  simulation: { root: -3, brightness: 0.55, air: 0.5, chime: 0.45, start: 5 },
  'what-if': { root: 4, brightness: 0.68, air: 0.58, chime: 0.65, start: 2 },
  applications: { root: -5, brightness: 0.48, air: 0.42, chime: 0.42, start: 1 },
  python: { root: 1, brightness: 0.64, air: 0.48, chime: 0.55, start: 3 },
  assessment: { root: -4, brightness: 0.56, air: 0.44, chime: 0.5, start: 4 },
}

export function galaxyTone(id: string | null | undefined): GalaxyTone {
  return (id && GALAXY_TONES[id]) || DEFAULT_TONE
}

/** Weather layers that ride above the score: one filtered-noise voice whose colour follows the planet's atmosphere. */
export interface WeatherTone {
  /** Level relative to the music bus, 0..1. */
  gain: number
  /** Centre / cutoff frequency of the weather voice in Hz. */
  freq: number
  q: number
  /** Speed of the slow gain/filter breathing in Hz. */
  lfo: number
  type: BiquadFilterType
}

export const WEATHER_TONES: Record<string, WeatherTone> = {
  s: { gain: 0.016, freq: 2400, q: 0.7, lfo: 0.1, type: 'bandpass' },   // snow: fine, cold hush
  r: { gain: 0.065, freq: 480, q: 0.45, lfo: 0.32, type: 'bandpass' },  // rain / storm: low wind and rain
  a: { gain: 0.03, freq: 1500, q: 1.1, lfo: 0.16, type: 'bandpass' },   // aurora: high shimmering air
  m: { gain: 0.03, freq: 300, q: 0.5, lfo: 0.07, type: 'lowpass' },     // mist: soft low veil
  d: { gain: 0.04, freq: 240, q: 0.4, lfo: 0.14, type: 'lowpass' },     // dust: dry low wind
  l: { gain: 0.024, freq: 1150, q: 0.6, lfo: 0.18, type: 'bandpass' },  // flora: warm drifting pollen
  o: { gain: 0.02, freq: 760, q: 1.3, lfo: 0.22, type: 'bandpass' },    // orbit: resonant ring
  w: { gain: 0.045, freq: 360, q: 0.38, lfo: 0.26, type: 'bandpass' },  // waves: rolling swell
  b: { gain: 0.026, freq: 1900, q: 0.9, lfo: 0.55, type: 'bandpass' },  // beam: scanning sweep
  p: { gain: 0.028, freq: 2300, q: 1.0, lfo: 0.85, type: 'bandpass' },  // sparks: bright crackle
}
export const QUIET_WEATHER: WeatherTone = { gain: 0.008, freq: 520, q: 0.5, lfo: 0.06, type: 'lowpass' }
export function weatherTone(family: string | null | undefined): WeatherTone {
  return (family && WEATHER_TONES[family]) || QUIET_WEATHER
}

/**
 * Six lush chords in semitone offsets from the key root:
 * Imaj9 → vi11 → IVmaj7(#11) → V6/9 → iii11 → ii9. One full turn lasts 84 seconds.
 */
export const PROGRESSION: readonly number[][] = [
  [0, 4, 7, 11, 14],
  [9, 12, 14, 16, 19],
  [5, 9, 12, 16, 19],
  [7, 11, 14, 16, 21],
  [4, 7, 11, 14, 21],
  [2, 5, 9, 12, 16],
]

const CHORD_PERIOD = 14
const CHORD_ATTACK = 6
const CHORD_RELEASE = 8
const CHORD_LIFE = CHORD_PERIOD + CHORD_RELEASE

type Bus = 'music' | 'sfx'

export class SoundscapeEngine implements EngineLike {
  private readonly ctx: AudioContext
  private readonly master: GainNode
  private readonly musicBus: GainNode
  private readonly sfxBus: GainNode
  private readonly musicRevSend: GainNode
  private readonly sfxRevSend: GainNode
  private readonly noise: AudioBuffer
  private readonly impulse: AudioBuffer

  private musicVolume = 0.6
  private sfxVolume = 0.55
  private current: GalaxyTone = DEFAULT_TONE
  private running = false
  private timer: ReturnType<typeof setInterval> | null = null
  private nextChordAt = 0
  private nextChimeAt = 0
  private chordIdx = 0
  private currentTones: readonly number[] = PROGRESSION[0]
  private stopToken = 0
  private disposed = false

  private sub: OscillatorNode | null = null
  private airFilter: BiquadFilterNode | null = null
  private airGain: GainNode | null = null
  private environment: string | null = null
  private weatherFilter: BiquadFilterNode | null = null
  private weatherGain: GainNode | null = null
  private weatherLfo: OscillatorNode | null = null
  private weatherLfoGain: GainNode | null = null

  private clusters: { gain: GainNode; sources: AudioScheduledSourceNode[] }[] = []
  private readonly liveMusic = new Set<AudioScheduledSourceNode>()
  private readonly liveSfx = new Set<AudioScheduledSourceNode>()
  private readonly musicTails = new Set<AudioNode>()
  private readonly sfxTails = new Set<AudioNode>()
  private readonly timers = new Set<ReturnType<typeof setTimeout>>()

  constructor(ctx: AudioContext) {
    this.ctx = ctx
    const master = ctx.createGain()
    master.gain.value = 1
    const glue = ctx.createDynamicsCompressor()
    glue.threshold.value = -18
    glue.knee.value = 22
    glue.ratio.value = 4
    glue.attack.value = 0.012
    glue.release.value = 0.32
    master.connect(glue)
    glue.connect(ctx.destination)
    this.master = master

    this.musicBus = ctx.createGain()
    this.musicBus.gain.value = 0
    this.musicBus.connect(master)
    this.sfxBus = ctx.createGain()
    this.sfxBus.gain.value = 0.5
    this.sfxBus.connect(master)

    this.noise = this.makeNoise()
    this.impulse = this.makeImpulse(3.1, 2.6)

    this.musicRevSend = ctx.createGain()
    this.musicRevSend.gain.value = 0.9
    const musicConv = ctx.createConvolver()
    musicConv.buffer = this.impulse
    const musicWet = ctx.createGain()
    musicWet.gain.value = 0.62
    this.musicRevSend.connect(musicConv)
    musicConv.connect(musicWet)
    musicWet.connect(this.musicBus)

    this.sfxRevSend = ctx.createGain()
    this.sfxRevSend.gain.value = 0.75
    const sfxConv = ctx.createConvolver()
    sfxConv.buffer = this.impulse
    const sfxWet = ctx.createGain()
    sfxWet.gain.value = 0.4
    this.sfxRevSend.connect(sfxConv)
    sfxConv.connect(sfxWet)
    sfxWet.connect(this.sfxBus)
  }

  // ── buffers ────────────────────────────────────────────────────────────────
  private makeNoise(): AudioBuffer {
    const rate = this.ctx.sampleRate
    const len = Math.floor(rate * 2)
    const buf = this.ctx.createBuffer(1, len, rate)
    const data = buf.getChannelData(0)
    let b0 = 0, b1 = 0, b2 = 0
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1
      b0 = 0.99765 * b0 + white * 0.099046
      b1 = 0.963 * b1 + white * 0.2965164
      b2 = 0.57 * b2 + white * 1.0526913
      data[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + white * 0.1848) * 0.22))
    }
    return buf
  }

  /** Stereo impulse response: darkened noise with an exponential tail, 3.1 s. */
  private makeImpulse(seconds: number, decay: number): AudioBuffer {
    const rate = this.ctx.sampleRate
    const len = Math.floor(rate * seconds)
    const buf = this.ctx.createBuffer(2, len, rate)
    const fadeIn = Math.max(1, Math.floor(rate * 0.014))
    for (let ch = 0; ch < 2; ch++) {
      const data = buf.getChannelData(ch)
      let last = 0
      for (let i = 0; i < len; i++) {
        const t = i / len
        const white = Math.random() * 2 - 1
        last = last * 0.6 + white * 0.4
        const attack = i < fadeIn ? i / fadeIn : 1
        data[i] = last * Math.pow(1 - t, decay) * attack
      }
    }
    return buf
  }

  // ── source bookkeeping ─────────────────────────────────────────────────────
  private keep(bus: Bus, src: AudioScheduledSourceNode, startAt: number, stopAt: number): void {
    const set = bus === 'music' ? this.liveMusic : this.liveSfx
    try { src.start(startAt) } catch { /* already started */ }
    try { src.stop(stopAt) } catch { /* ignore */ }
    set.add(src)
    src.onended = () => { set.delete(src) }
  }

  private later(ms: number, fn: () => void): void {
    const id = setTimeout(() => { this.timers.delete(id); if (!this.disposed) fn() }, Math.max(0, ms))
    this.timers.add(id)
  }

  private tail(bus: Bus, node: AudioNode, releaseAfterMs: number): void {
    const set = bus === 'music' ? this.musicTails : this.sfxTails
    set.add(node)
    this.later(releaseAfterMs, () => {
      set.delete(node)
      try { node.disconnect() } catch { /* ignore */ }
    })
  }

  private panner(pan: number): StereoPannerNode | null {
    if (typeof this.ctx.createStereoPanner !== 'function') return null
    const p = this.ctx.createStereoPanner()
    p.pan.value = Math.max(-1, Math.min(1, pan))
    return p
  }

  /** Connects a voice to the dry bus and its reverb send, optionally through a panner. */
  private route(bus: Bus, node: AudioNode, pan: number, releaseAfterMs: number): void {
    const out = bus === 'music' ? this.musicBus : this.sfxBus
    const rev = bus === 'music' ? this.musicRevSend : this.sfxRevSend
    const p = this.panner(pan)
    if (p) {
      node.connect(p)
      p.connect(out)
      p.connect(rev)
      this.tail(bus, p, releaseAfterMs)
    } else {
      node.connect(out)
      node.connect(rev)
    }
  }

  // ── public controls ────────────────────────────────────────────────────────
  setMusicVolume(volume: number): void {
    this.musicVolume = Math.max(0, Math.min(1, Number.isFinite(volume) ? volume : 0))
    if (this.running && this.ctx.state === 'running') {
      const now = this.ctx.currentTime
      this.musicBus.gain.cancelScheduledValues(now)
      this.musicBus.gain.setTargetAtTime(this.musicVolume * 0.9, now, 0.12)
    }
  }

  setSfxVolume(volume: number): void {
    this.sfxVolume = Math.max(0, Math.min(1, Number.isFinite(volume) ? volume : 0))
    if (this.ctx.state === 'running') {
      this.sfxBus.gain.setTargetAtTime(this.sfxVolume * 0.9, this.ctx.currentTime, 0.08)
    } else {
      this.sfxBus.gain.value = this.sfxVolume * 0.9
    }
  }

  setGalaxy(galaxyId: string): void {
    const next = galaxyTone(galaxyId)
    this.current = next
    const now = this.ctx.currentTime
    if (this.sub) this.sub.frequency.setTargetAtTime(midiToHz(38 + next.root), now, 1.2)
    if (this.airFilter) this.airFilter.frequency.setTargetAtTime(420 + next.air * 520, now, 1.5)
    if (this.airGain) this.airGain.gain.setTargetAtTime(0.035 * (0.4 + next.air), now, 1.5)
    if (!this.running || this.ctx.state !== 'running') return
    // Retune into the new key: release sounding clusters over 2.5 s and open the new chord.
    this.releaseClusters(2.5)
    const at = now + 0.3
    this.chordIdx = next.start % PROGRESSION.length
    this.scheduleChord(at, PROGRESSION[this.chordIdx])
    this.chordIdx = (this.chordIdx + 1) % PROGRESSION.length
    this.nextChordAt = at + CHORD_PERIOD
    this.nextChimeAt = Math.min(this.nextChimeAt, at + 2.5 + Math.random() * 2.5)
  }

  /** Crossfades the weather voice toward the selected planet's atmosphere family (or open-space quiet). */
  setEnvironment(family: string | null): void {
    if (this.environment === family) return
    this.environment = family
    if (this.ctx.state === 'running') this.applyEnvironment(this.ctx.currentTime, false)
  }

  private applyEnvironment(at: number, immediate: boolean): void {
    const tone = weatherTone(this.environment)
    if (this.weatherGain) {
      const g = this.weatherGain.gain
      if (immediate) g.setValueAtTime(tone.gain, at)
      else { try { g.cancelScheduledValues(at); g.setTargetAtTime(tone.gain, at, 1.6) } catch { /* ignore */ } }
    }
    if (this.weatherFilter) {
      this.weatherFilter.type = tone.type
      this.weatherFilter.frequency.setTargetAtTime(tone.freq, at, 1.4)
      this.weatherFilter.Q.setTargetAtTime(tone.q, at, 1.4)
    }
    if (this.weatherLfo) this.weatherLfo.frequency.setTargetAtTime(tone.lfo, at, 1.2)
    if (this.weatherLfoGain) this.weatherLfoGain.gain.setTargetAtTime(tone.gain * 0.35, at, 1.4)
  }

  startMusic(): void {
    if (this.running || this.disposed || this.ctx.state !== 'running') return
    const now = this.ctx.currentTime
    this.running = true
    this.stopToken++
    const bus = this.musicBus.gain
    bus.cancelScheduledValues(now)
    bus.setValueAtTime(Math.max(0, bus.value), now)
    bus.linearRampToValueAtTime(this.musicVolume * 0.9, now + 2.8)
    this.startBed(now + 0.05)
    this.chordIdx = this.current.start % PROGRESSION.length
    this.nextChordAt = now + 0.25
    this.nextChimeAt = now + 3.5 + Math.random() * 3
    this.tick()
    this.timer = setInterval(() => this.tick(), 250)
  }

  stopMusic(fadeSeconds = 1.2): void {
    if (!this.running) return
    this.running = false
    if (this.timer !== null) { clearInterval(this.timer); this.timer = null }
    const now = this.ctx.currentTime
    const fade = Math.max(0.05, fadeSeconds)
    const bus = this.musicBus.gain
    try {
      bus.cancelScheduledValues(now)
      bus.setValueAtTime(Math.max(0, bus.value), now)
      bus.linearRampToValueAtTime(0, now + fade)
    } catch { /* ignore */ }
    const token = ++this.stopToken
    this.later((fade + 0.15) * 1000, () => { if (token === this.stopToken && !this.running) this.stopAllMusic() })
  }

  dispose(): void {
    this.disposed = true
    this.running = false
    if (this.timer !== null) { clearInterval(this.timer); this.timer = null }
    for (const id of this.timers) clearTimeout(id)
    this.timers.clear()
    this.stopAllMusic()
    this.stopAllSfx()
  }

  // ── music internals ────────────────────────────────────────────────────────
  private startBed(at: number): void {
    const { ctx } = this
    const sub = ctx.createOscillator()
    sub.type = 'sine'
    sub.frequency.value = midiToHz(38 + this.current.root)
    const subGain = ctx.createGain()
    subGain.gain.value = 0.075
    sub.connect(subGain)
    subGain.connect(this.musicBus)
    this.keep('music', sub, at, at + 86400)
    this.sub = sub

    const air = ctx.createBufferSource()
    air.buffer = this.noise
    air.loop = true
    const bp = ctx.createBiquadFilter()
    bp.type = 'bandpass'
    bp.Q.value = 0.55
    bp.frequency.value = 420 + this.current.air * 520
    const airGain = ctx.createGain()
    airGain.gain.value = 0.035 * (0.4 + this.current.air)
    air.connect(bp)
    bp.connect(airGain)
    airGain.connect(this.musicBus)
    airGain.connect(this.musicRevSend)
    const lfo = ctx.createOscillator()
    lfo.frequency.value = 0.045
    const lfoGain = ctx.createGain()
    lfoGain.gain.value = 130
    lfo.connect(lfoGain)
    lfoGain.connect(bp.frequency)
    this.keep('music', air, at, at + 86400)
    this.keep('music', lfo, at, at + 86400)
    this.airFilter = bp
    this.airGain = airGain

    // Weather voice: filtered noise whose level, colour and slow breathing follow the planet's atmosphere.
    const wsrc = ctx.createBufferSource()
    wsrc.buffer = this.noise
    wsrc.loop = true
    const wf = ctx.createBiquadFilter()
    wf.type = 'bandpass'
    wf.Q.value = 0.5
    wf.frequency.value = weatherTone(this.environment).freq
    const wg = ctx.createGain()
    wg.gain.value = weatherTone(this.environment).gain
    wsrc.connect(wf)
    wf.connect(wg)
    wg.connect(this.musicBus)
    const wl = ctx.createOscillator()
    wl.frequency.value = weatherTone(this.environment).lfo
    const wlg = ctx.createGain()
    wlg.gain.value = weatherTone(this.environment).gain * 0.35
    wl.connect(wlg)
    wlg.connect(wg.gain)
    this.keep('music', wsrc, at, at + 86400)
    this.keep('music', wl, at, at + 86400)
    this.weatherFilter = wf
    this.weatherGain = wg
    this.weatherLfo = wl
    this.weatherLfoGain = wlg
    this.applyEnvironment(at, true)
  }

  private tick(): void {
    if (!this.running || this.ctx.state !== 'running') return
    const now = this.ctx.currentTime
    if (now > this.nextChordAt - 0.6) {
      const tones = PROGRESSION[this.chordIdx % PROGRESSION.length]
      this.currentTones = tones
      this.scheduleChord(this.nextChordAt, tones)
      this.nextChordAt += CHORD_PERIOD
      this.chordIdx = (this.chordIdx + 1) % PROGRESSION.length
    }
    let guard = 0
    while (this.nextChimeAt < now + 1.2 && guard++ < 4) {
      this.scheduleChime(this.nextChimeAt)
      this.nextChimeAt += this.chimeGap()
    }
  }

  private chimeGap(): number {
    return (3.4 + Math.random() * 5.4) / (0.55 + this.current.chime * 0.85)
  }

  private scheduleChord(at: number, tones: readonly number[]): void {
    const { ctx } = this
    const root = this.current.root
    const cluster = ctx.createGain()
    const filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.Q.value = 0.4
    const cutoff = 640 + this.current.brightness * 900
    filter.frequency.setValueAtTime(cutoff, at)
    filter.frequency.linearRampToValueAtTime(cutoff * 1.18, at + CHORD_PERIOD * 0.5)
    filter.frequency.linearRampToValueAtTime(cutoff * 0.92, at + CHORD_LIFE)
    filter.connect(cluster)
    cluster.connect(this.musicBus)
    cluster.connect(this.musicRevSend)

    const peak = 0.82
    cluster.gain.setValueAtTime(0.0001, at)
    cluster.gain.linearRampToValueAtTime(peak, at + CHORD_ATTACK)
    cluster.gain.setValueAtTime(peak, at + CHORD_PERIOD)
    cluster.gain.linearRampToValueAtTime(0.0001, at + CHORD_LIFE)
    const stopAt = at + CHORD_LIFE + 0.5
    const sources: AudioScheduledSourceNode[] = []

    for (const tone of tones) {
      const hz = midiToHz(50 + root + tone)
      // Warm detuned pair: a soft saw for string-like body and a triangle for roundness.
      for (const [type, detune, gain] of [['sawtooth', -6, 0.03], ['triangle', 5, 0.052]] as [OscillatorType, number, number][]) {
        const osc = ctx.createOscillator()
        osc.type = type
        osc.frequency.value = hz
        osc.detune.value = detune
        const g = ctx.createGain()
        g.gain.value = gain
        osc.connect(g)
        g.connect(filter)
        this.keep('music', osc, at, stopAt)
        sources.push(osc)
      }
    }
    // Glass partials two octaves up on the top chord tones, with a slow shimmer.
    for (const tone of tones.slice(-2)) {
      const osc = ctx.createOscillator()
      osc.type = 'sine'
      osc.frequency.value = midiToHz(62 + root + tone)
      const g = ctx.createGain()
      g.gain.value = 0.016
      const lfo = ctx.createOscillator()
      lfo.frequency.value = 0.06 + Math.random() * 0.05
      const lfoGain = ctx.createGain()
      lfoGain.gain.value = 0.009
      lfo.connect(lfoGain)
      lfoGain.connect(g.gain)
      osc.connect(g)
      g.connect(this.musicBus)
      g.connect(this.musicRevSend)
      this.keep('music', osc, at, stopAt)
      this.keep('music', lfo, at, stopAt)
      sources.push(osc, lfo)
    }
    this.clusters.push({ gain: cluster, sources })
  }

  private releaseClusters(fade: number): void {
    if (!this.clusters.length) return
    const now = this.ctx.currentTime
    for (const c of this.clusters) {
      try {
        c.gain.gain.cancelScheduledValues(now)
        c.gain.gain.setValueAtTime(Math.max(0, c.gain.gain.value), now)
        c.gain.gain.linearRampToValueAtTime(0, now + fade)
      } catch { /* ignore */ }
      for (const s of c.sources) {
        try { s.stop(now + fade + 0.35) } catch { /* ignore */ }
      }
    }
    this.clusters = []
  }

  private scheduleChime(at: number): void {
    const tones = this.currentTones
    const root = this.current.root
    const count = Math.random() < 0.28 ? 2 : 1
    for (let k = 0; k < count; k++) {
      const tone = tones[Math.floor(Math.random() * tones.length)]
      const note = 74 + root + tone
      const vel = (0.03 + Math.random() * 0.028) * (0.55 + this.current.chime * 0.7)
      const decay = 2.8 + Math.random() * 2.2
      this.bell(at + k * (0.16 + Math.random() * 0.24), note, vel, decay, (Math.random() * 2 - 1) * 0.7, 'music')
    }
  }

  private stopAllMusic(): void {
    for (const s of [...this.liveMusic]) {
      try { s.onended = null } catch { /* ignore */ }
      try { s.stop() } catch { /* ignore */ }
    }
    this.liveMusic.clear()
    for (const c of this.clusters) for (const s of c.sources) { try { s.stop() } catch { /* ignore */ } }
    this.clusters = []
    for (const node of this.musicTails) { try { node.disconnect() } catch { /* ignore */ } }
    this.musicTails.clear()
    this.sub = null
    this.airFilter = null
    this.airGain = null
    this.weatherFilter = null
    this.weatherGain = null
    this.weatherLfo = null
    this.weatherLfoGain = null
  }

  private stopAllSfx(): void {
    for (const s of [...this.liveSfx]) {
      try { s.onended = null } catch { /* ignore */ }
      try { s.stop() } catch { /* ignore */ }
    }
    this.liveSfx.clear()
    for (const node of this.sfxTails) { try { node.disconnect() } catch { /* ignore */ } }
    this.sfxTails.clear()
  }

  // ── voices & effects ───────────────────────────────────────────────────────
  /** Bell-like tone: sine fundamental plus inharmonic partials with independent decays. */
  private bell(at: number, note: number, vel: number, decay: number, pan: number, bus: Bus): void {
    const { ctx } = this
    const out = bus === 'music' ? this.musicBus : this.sfxBus
    const rev = bus === 'music' ? this.musicRevSend : this.sfxRevSend
    const p = this.panner(pan)
    const partials: [number, number, number][] = [[1, 1, 1], [2.005, 0.3, 0.62], [3.01, 0.12, 0.42], [4.2, 0.05, 0.3]]
    const hz = midiToHz(note)
    for (const [ratio, amp, dscale] of partials) {
      const osc = ctx.createOscillator()
      osc.type = 'sine'
      osc.frequency.value = hz * ratio
      const g = ctx.createGain()
      const d = Math.max(0.22, decay * dscale)
      g.gain.setValueAtTime(0.0001, at)
      g.gain.linearRampToValueAtTime(Math.max(0.0002, vel * amp), at + 0.014)
      g.gain.exponentialRampToValueAtTime(0.0001, at + d)
      osc.connect(g)
      if (p) g.connect(p)
      else { g.connect(out); g.connect(rev) }
      this.keep(bus, osc, at, at + d + 0.06)
    }
    if (p) {
      p.connect(out)
      p.connect(rev)
      this.tail(bus, p, (at - ctx.currentTime + decay + 0.6) * 1000)
    }
  }

  private softTone(bus: Bus, at: number, note: number, type: OscillatorType, vel: number, attack: number, decay: number, pan: number): void {
    const { ctx } = this
    const osc = ctx.createOscillator()
    osc.type = type
    osc.frequency.value = midiToHz(note)
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, at)
    g.gain.linearRampToValueAtTime(Math.max(0.0002, vel), at + attack)
    g.gain.exponentialRampToValueAtTime(0.0001, at + attack + decay)
    osc.connect(g)
    this.route(bus, g, pan, (at - ctx.currentTime + attack + decay + 0.5) * 1000)
    this.keep(bus, osc, at, at + attack + decay + 0.08)
  }

  private noiseSwell(bus: Bus, at: number, peak: number, attack: number, hold: number, release: number, f0: number, f1: number, pan: number): void {
    const { ctx } = this
    const src = ctx.createBufferSource()
    src.buffer = this.noise
    src.loop = true
    const bp = ctx.createBiquadFilter()
    bp.type = 'bandpass'
    bp.Q.value = 0.8
    bp.frequency.setValueAtTime(f0, at)
    bp.frequency.exponentialRampToValueAtTime(Math.max(40, f1), at + attack + hold + release)
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, at)
    g.gain.linearRampToValueAtTime(peak, at + attack)
    g.gain.setValueAtTime(peak, at + attack + hold)
    g.gain.exponentialRampToValueAtTime(0.0001, at + attack + hold + release)
    src.connect(bp)
    bp.connect(g)
    this.route(bus, g, pan, (at - ctx.currentTime + attack + hold + release + 0.4) * 1000)
    this.keep(bus, src, at, at + attack + hold + release + 0.08)
  }

  sfx(name: SfxName, delaySeconds = 0): void {
    if (this.ctx.state !== 'running' || this.disposed) return
    const at = this.ctx.currentTime + Math.max(0, delaySeconds)
    const root = this.current.root
    if (name === 'galaxy') {
      // A soft spatial whoosh: a band-passed noise sweep crossing the stereo field, with a glass glide.
      const { ctx } = this
      const src = ctx.createBufferSource()
      src.buffer = this.noise
      src.loop = true
      const bp = ctx.createBiquadFilter()
      bp.type = 'bandpass'
      bp.Q.value = 0.85
      bp.frequency.setValueAtTime(250, at)
      bp.frequency.exponentialRampToValueAtTime(1450, at + 0.62)
      bp.frequency.exponentialRampToValueAtTime(320, at + 1.95)
      const g = ctx.createGain()
      g.gain.setValueAtTime(0.0001, at)
      g.gain.linearRampToValueAtTime(0.2, at + 0.5)
      g.gain.exponentialRampToValueAtTime(0.0001, at + 2.15)
      src.connect(bp)
      bp.connect(g)
      const p = this.panner(-0.65)
      if (p) {
        p.pan.setValueAtTime(-0.65, at)
        p.pan.linearRampToValueAtTime(0.65, at + 1.85)
        g.connect(p)
        p.connect(this.sfxBus)
        p.connect(this.sfxRevSend)
        this.tail('sfx', p, 2800)
      } else {
        g.connect(this.sfxBus)
        g.connect(this.sfxRevSend)
      }
      this.keep('sfx', src, at, at + 2.25)

      const glide = ctx.createOscillator()
      glide.type = 'sine'
      glide.frequency.setValueAtTime(midiToHz(74 + root), at)
      glide.frequency.exponentialRampToValueAtTime(midiToHz(81 + root), at + 1.25)
      const gg = ctx.createGain()
      gg.gain.setValueAtTime(0.0001, at)
      gg.gain.linearRampToValueAtTime(0.026, at + 0.55)
      gg.gain.exponentialRampToValueAtTime(0.0001, at + 1.7)
      glide.connect(gg)
      this.route('sfx', gg, 0.15, 2400)
      this.keep('sfx', glide, at, at + 1.8)
      return
    }
    if (name === 'planet') {
      // Arrival bloom: an open fifth in the current key with a breath of air.
      this.softTone('sfx', at, 62 + root + 7, 'sine', 0.06, 0.22, 2.4, -0.18)
      this.softTone('sfx', at + 0.08, 74 + root, 'sine', 0.045, 0.26, 2.8, 0.22)
      this.softTone('sfx', at + 0.04, 69 + root + 7, 'triangle', 0.022, 0.4, 2.2, 0)
      this.noiseSwell('sfx', at, 0.05, 0.5, 0.15, 1.1, 500, 1500, 0)
      return
    }
    if (name === 'result') {
      const tone = this.currentTones[Math.floor(Math.random() * this.currentTones.length)]
      this.bell(at, 74 + root + tone, 0.036, 0.85, (Math.random() * 2 - 1) * 0.35, 'sfx')
      return
    }
    if (name === 'correct') {
      this.bell(at, 74 + root + 7, 0.06, 1.5, -0.15, 'sfx')
      this.bell(at + 0.11, 74 + root + 12, 0.05, 1.8, 0.15, 'sfx')
      return
    }
    if (name === 'complete') {
      // A warm rising arpeggio on the tonic chord.
      const arp = [0, 4, 7, 11, 14]
      arp.forEach((tone, i) => this.bell(at + i * 0.13, 74 + root + tone, 0.055 - i * 0.004, 2.2 + i * 0.15, i % 2 ? 0.28 : -0.28, 'sfx'))
      this.softTone('sfx', at, 50 + root, 'sine', 0.05, 0.35, 3.0, 0)
      this.noiseSwell('sfx', at, 0.03, 0.6, 0.2, 1.2, 600, 1800, 0)
    }
  }
}

export function createEngine(ctx: unknown): EngineLike {
  return new SoundscapeEngine(ctx as AudioContext)
}

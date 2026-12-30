import type { EngineLike, SfxName } from './types'
import { planetScore } from './score'
import { PlanetPlayer, arrival, galaxyEntry, planetEntry } from './cosmic'
import { GALAXIES } from '../data/universe'

/**
 * NOESITARA soundscape engine — an original, fully synthesized cinematic space score.
 *
 * Nothing is downloaded or sampled: the soundtrack is produced live from Web Audio
 * oscillators, filtered noise and a procedurally generated reverb impulse, so the site
 * ships no audio files, has no licensing obligations, and the music never has a loop seam.
 *
 * The score is built like a modern space film rather than a nature ambience:
 *  · a deep sub drone and a low cosmic rumble that give weight without noise;
 *  · a slow pipe-organ chord progression (cathedral organ + strings / glass / brass colours);
 *  · a quiet clock-like ostinato and sparse piano phrases that carry the melody;
 *  · distant "braam" swells on chord changes and a faint high shimmer of starlight;
 *  · a per-planet resonant layer that follows the planet's weather family;
 *  · distinct transition cues: a warp jump when entering a galaxy, an atmospheric bloom when entering a planet.
 *
 * The whole mix enters softly: the master is trimmed, the music bus fades in over several
 * seconds and every voice is voiced low so a first-time visitor is never startled.
 */

const midiToHz = (m: number) => 440 * Math.pow(2, (m - 69) / 12)
const clamp01 = (value: number) => (Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0)

/** Overall mix headroom: keeps the whole score quiet enough for an unexpected first visit. */
const MASTER_TRIM = 0.55
/** Mobile-friendly startup: reach half level quickly, then settle smoothly at the full level. */
const FADE_HALF = 0.06
const FADE_FULL = 0.24
/** Effects bus trim, relative to the master. */
const SFX_TRIM = 1.2

export type GalaxyTimbre = 'organ' | 'strings' | 'glass' | 'brass'

export interface GalaxyTone {
  /** Transposition in semitones relative to D. */
  root: number
  /** Low-pass brightness of the organ / pad cluster, 0..1. */
  brightness: number
  /** Level of the high shimmer and air, 0..1. */
  air: number
  /** Density and level of the ostinato, piano melody and chimes, 0..1. */
  chime: number
  /** Index of the chord in the progression the galaxy opens on. */
  start: number
  /** Lead timbre of the chord cluster. */
  timbre: GalaxyTimbre
  /** Tempo of the ostinato and piano phrasing, 0..1 (≈ 54–78 bpm). */
  pulse: number
}

export const DEFAULT_TONE: GalaxyTone = { root: 0, brightness: 0.62, air: 0.5, chime: 0.55, start: 0, timbre: 'organ', pulse: 0.55 }

/** Ten modal colours — one per galaxy — sharing one progression but each with its own key, timbre and pulse. */
export const GALAXY_TONES: Record<string, GalaxyTone> = {
  algorithms: { root: 0, brightness: 0.58, air: 0.45, chime: 0.55, start: 0, timbre: 'organ', pulse: 0.55 },
  artifacts: { root: -2, brightness: 0.5, air: 0.4, chime: 0.45, start: 2, timbre: 'strings', pulse: 0.42 },
  mathematics: { root: 2, brightness: 0.7, air: 0.55, chime: 0.6, start: 1, timbre: 'organ', pulse: 0.64 },
  'data-science': { root: 5, brightness: 0.6, air: 0.5, chime: 0.5, start: 3, timbre: 'glass', pulse: 0.5 },
  visualization: { root: 3, brightness: 0.78, air: 0.62, chime: 0.75, start: 4, timbre: 'glass', pulse: 0.7 },
  simulation: { root: -3, brightness: 0.55, air: 0.5, chime: 0.45, start: 5, timbre: 'brass', pulse: 0.46 },
  'what-if': { root: 4, brightness: 0.68, air: 0.58, chime: 0.65, start: 2, timbre: 'strings', pulse: 0.6 },
  applications: { root: -5, brightness: 0.48, air: 0.42, chime: 0.42, start: 1, timbre: 'brass', pulse: 0.4 },
  python: { root: 1, brightness: 0.64, air: 0.48, chime: 0.55, start: 3, timbre: 'glass', pulse: 0.55 },
  assessment: { root: -4, brightness: 0.56, air: 0.44, chime: 0.5, start: 4, timbre: 'organ', pulse: 0.5 },
}

export function galaxyTone(id: string | null | undefined): GalaxyTone {
  return (id && GALAXY_TONES[id]) || DEFAULT_TONE
}

/**
 * Per-planet resonant layer: a filtered-noise voice plus a tuned sine that follows the planet's
 * atmosphere family, so storm worlds rumble, ice worlds ring, aurora worlds sing and open space stays quiet.
 */
export interface WeatherTone {
  /** Level of the filtered-noise layer relative to the music bus, 0..1. */
  gain: number
  /** Centre / cutoff frequency of the noise layer in Hz. */
  freq: number
  q: number
  /** Speed of the slow gain/filter breathing in Hz. */
  lfo: number
  type: BiquadFilterType
  /** Resonant tone in Hz (0 = none). */
  tone: number
  /** Level of the resonant tone relative to the music bus. */
  toneGain: number
  wave: OscillatorType
}

export const WEATHER_TONES: Record<string, WeatherTone> = {
  s: { gain: 0.036, freq: 5200, q: 1.2, lfo: 0.08, type: 'bandpass', tone: 1568, toneGain: 0.036, wave: 'sine' },     // snow / ice: crystalline cold ring
  r: { gain: 0.09, freq: 180, q: 0.5, lfo: 0.18, type: 'lowpass', tone: 48, toneGain: 0.05, wave: 'triangle' },       // rain / storm: low planetary rumble
  a: { gain: 0.032, freq: 3200, q: 2.5, lfo: 0.12, type: 'bandpass', tone: 659, toneGain: 0.04, wave: 'sine' },       // aurora: ethereal choir-like tone
  m: { gain: 0.048, freq: 140, q: 0.4, lfo: 0.05, type: 'lowpass', tone: 110, toneGain: 0.032, wave: 'sine' },        // mist: low veil
  d: { gain: 0.06, freq: 160, q: 0.4, lfo: 0.1, type: 'lowpass', tone: 82, toneGain: 0.032, wave: 'sine' },           // dust: dry low resonance
  l: { gain: 0.042, freq: 1200, q: 1.5, lfo: 0.14, type: 'bandpass', tone: 440, toneGain: 0.024, wave: 'triangle' },  // flora: warm pulse
  o: { gain: 0.036, freq: 700, q: 3, lfo: 0.2, type: 'bandpass', tone: 220, toneGain: 0.038, wave: 'sine' },          // orbit: resonant ring
  w: { gain: 0.072, freq: 220, q: 0.4, lfo: 0.16, type: 'bandpass', tone: 73, toneGain: 0.038, wave: 'sine' },        // waves: tidal sub
  b: { gain: 0.042, freq: 1800, q: 1.2, lfo: 0.5, type: 'bandpass', tone: 1318, toneGain: 0.02, wave: 'sine' },       // beam: scanning tone
  p: { gain: 0.048, freq: 2600, q: 1.0, lfo: 0.8, type: 'bandpass', tone: 1760, toneGain: 0.018, wave: 'sine' },      // sparks: bright sparkle
}
export const QUIET_WEATHER: WeatherTone = { gain: 0.012, freq: 300, q: 0.5, lfo: 0.05, type: 'lowpass', tone: 0, toneGain: 0, wave: 'sine' }
export function weatherTone(family: string | null | undefined): WeatherTone {
  return (family && WEATHER_TONES[family]) || QUIET_WEATHER
}

/**
 * Six cinematic chords in semitone offsets from the key root:
 * Imaj9 → vi11 → IVmaj7(#11) → V6/9 → iii11 → ii9. One full turn lasts 96 seconds.
 */
export const PROGRESSION: readonly number[][] = [
  [0, 4, 7, 11, 14],
  [9, 12, 14, 16, 19],
  [5, 9, 12, 16, 19],
  [7, 11, 14, 16, 21],
  [4, 7, 11, 14, 21],
  [2, 5, 9, 12, 16],
]

const CHORD_PERIOD = 16
const CHORD_ATTACK = 7
const CHORD_RELEASE = 9
const CHORD_LIFE = CHORD_PERIOD + CHORD_RELEASE

/** Clock-like ostinato across four bars of eighth notes: 0 rest, 1 soft tick, 2 accent. */
const PULSE_PATTERN: readonly number[] = [
  2, 0, 1, 0, 1, 0, 1, 1, 2, 0, 1, 0, 1, 0, 1, 0,
  2, 0, 1, 0, 1, 0, 1, 1, 2, 0, 1, 0, 0, 0, 0, 0,
]

interface MotifNote {
  /** Position in eighth notes from the start of the phrase. */
  step: number
  /** Index into the current chord tones. */
  idx: number
  /** Octave displacement. */
  oct: number
}

/** Sparse piano phrases: a few rising and falling shapes over the current chord. */
const MOTIFS: readonly (readonly MotifNote[])[] = [
  [{ step: 0, idx: 0, oct: 0 }, { step: 1, idx: 2, oct: 0 }, { step: 2, idx: 4, oct: 0 }, { step: 4, idx: 3, oct: 1 }, { step: 6, idx: 1, oct: 1 }],
  [{ step: 0, idx: 0, oct: 1 }, { step: 1, idx: 2, oct: 1 }, { step: 3, idx: 4, oct: 1 }, { step: 5, idx: 2, oct: 0 }, { step: 6, idx: 0, oct: 0 }],
  [{ step: 0, idx: 4, oct: 0 }, { step: 1.5, idx: 3, oct: 0 }, { step: 3, idx: 2, oct: 0 }, { step: 4.5, idx: 0, oct: 1 }],
  [{ step: 0, idx: 1, oct: 0 }, { step: 2, idx: 3, oct: 0 }, { step: 4, idx: 2, oct: 1 }, { step: 5, idx: 4, oct: 1 }, { step: 7, idx: 3, oct: 1 }],
]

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
  private readonly bassShaper: WaveShaperNode | null
  private readonly organWave: PeriodicWave | null

  private musicVolume = 0.32
  private sfxVolume = 0.4
  private current: GalaxyTone = DEFAULT_TONE
  private running = false
  private timer: ReturnType<typeof setInterval> | null = null
  private nextChordAt = 0
  private chordCount = 0
  private chordIdx = 0
  private currentTones: readonly number[] = PROGRESSION[0]
  private stopToken = 0
  private disposed = false
  private fadeStart = 0
  private fadeUntil = 0
  private stepDur = 0.42
  private nextStepAt = 0
  private step = 0
  private nextPhraseAt = 0
  private planetId: string | null = null
  private player: PlanetPlayer | null = null
  private galaxyIndex = 0
  private arrived = false

  private sub: OscillatorNode | null = null
  private subFifth: OscillatorNode | null = null
  private airGain: GainNode | null = null
  private environment: string | null = null
  private environmentPlanetId: string | null = null
  private weatherFilter: BiquadFilterNode | null = null
  private weatherGain: GainNode | null = null
  private weatherLfo: OscillatorNode | null = null
  private weatherLfoGain: GainNode | null = null
  private weatherToneOsc: OscillatorNode | null = null
  private weatherToneGain: GainNode | null = null
  private transitionGain: GainNode | null = null
  private transitionReverbSend: GainNode | null = null
  private transitionNodes: AudioScheduledSourceNode[] = []

  private clusters: { gain: GainNode; sources: AudioScheduledSourceNode[] }[] = []
  private readonly liveMusic = new Set<AudioScheduledSourceNode>()
  private readonly liveSfx = new Set<AudioScheduledSourceNode>()
  private readonly musicTails = new Set<AudioNode>()
  private readonly sfxTails = new Set<AudioNode>()
  private readonly timers = new Set<ReturnType<typeof setTimeout>>()

  constructor(ctx: AudioContext) {
    this.ctx = ctx
    const master = ctx.createGain()
    master.gain.value = MASTER_TRIM
    const glue = ctx.createDynamicsCompressor()
    glue.threshold.value = -16
    glue.knee.value = 20
    glue.ratio.value = 3.2
    glue.attack.value = 0.015
    glue.release.value = 0.35
    master.connect(glue)
    glue.connect(ctx.destination)
    this.master = master

    this.musicBus = ctx.createGain()
    this.musicBus.gain.value = 0
    this.musicBus.connect(master)
    this.sfxBus = ctx.createGain()
    this.sfxBus.gain.value = this.sfxVolume * SFX_TRIM
    this.sfxBus.connect(master)

    this.noise = this.makeNoise()
    this.impulse = this.makeImpulse(3.4, 2.4)
    this.organWave = this.makeOrganWave()
    this.bassShaper = this.makeBassShaper()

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

  // ── buffers & timbres ──────────────────────────────────────────────────────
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

  /** Stereo impulse response: darkened noise with an exponential tail, 3.4 s. */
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

  /** Cathedral-organ drawbar spectrum (16' 8' 5⅓' 4' 2⅔' 2' …) as a single PeriodicWave. */
  private makeOrganWave(): PeriodicWave | null {
    try {
      const amps = [0, 1, 0.5, 0.26, 0.4, 0.1, 0.18, 0.05, 0.1, 0.03, 0.06, 0.02, 0.035, 0, 0.02, 0, 0.012]
      const real = new Float32Array(amps.length), imag = new Float32Array(amps.length)
      for (let i = 1; i < amps.length; i++) imag[i] = amps[i]
      return this.ctx.createPeriodicWave(real, imag)
    } catch { return null }
  }

  /** Gentle tanh saturation on the bass bus: adds harmonics so sub weight is felt on small speakers. */
  private makeBassShaper(): WaveShaperNode | null {
    try {
      const shaper = this.ctx.createWaveShaper()
      const n = 1024
      const curve = new Float32Array(n)
      const norm = Math.tanh(1.8)
      for (let i = 0; i < n; i++) {
        const x = (i / (n - 1)) * 2 - 1
        curve[i] = Math.tanh(x * 1.8) / norm
      }
      shaper.curve = curve
      shaper.oversample = '2x'
      shaper.connect(this.musicBus)
      return shaper
    } catch { return null }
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
    this.musicVolume = clamp01(volume)
    if (!this.running || this.ctx.state !== 'running') return
    const now = this.ctx.currentTime
    const g = this.musicBus.gain
    const target = this.musicVolume * 0.32
    try {
      g.cancelScheduledValues(now)
      g.setValueAtTime(Math.max(0, g.value), now)
      if (now < this.fadeUntil) {
        // Keep the gentle intro: finish the fade over the remaining time, at the new level.
        const remain = Math.max(0.8, this.fadeUntil - now)
        g.linearRampToValueAtTime(target, now + remain)
        this.fadeUntil = now + remain
        this.fadeStart = now
      } else {
        g.setTargetAtTime(target, now, 0.15)
      }
    } catch { /* ignore */ }
  }

  setSfxVolume(volume: number): void {
    this.sfxVolume = clamp01(volume)
    const target = this.sfxVolume * SFX_TRIM
    if (this.ctx.state === 'running') {
      try { this.sfxBus.gain.setTargetAtTime(target, this.ctx.currentTime, 0.08) } catch { /* ignore */ }
    } else {
      this.sfxBus.gain.value = target
    }
  }

  setPlanet(planetId: string | null): void {
    if (planetId === this.planetId) return
    this.planetId = planetId
    this.player?.stop()
    this.player = null
    if (!this.running || this.ctx.state !== 'running') return
    const now = this.ctx.currentTime
    if (planetId) this.releaseClusters(2)
    else { this.nextChordAt = now + 0.6; this.nextPhraseAt = now + 3; this.nextStepAt = now + 2 }
    this.startPlanet(now + 1.2)
  }

  private startPlanet(at: number): void {
    const score = this.planetId ? planetScore(this.planetId) : null
    if (score && !this.player) this.player = new PlanetPlayer(this.ctx, this.musicBus, score, at)
  }

  setGalaxy(galaxyId: string): void {
    this.galaxyIndex = Math.max(0, GALAXIES.findIndex(g => g.id === galaxyId))
    const next = galaxyTone(galaxyId)
    this.current = next
    const now = this.ctx.currentTime
    if (this.sub) this.sub.frequency.setTargetAtTime(midiToHz(38 + next.root), now, 1.2)
    if (this.subFifth) this.subFifth.frequency.setTargetAtTime(midiToHz(45 + next.root), now, 1.2)
    if (this.airGain) this.airGain.gain.setTargetAtTime(0.022 * (0.35 + next.air), now, 1.5)
    if (!this.running || this.ctx.state !== 'running') return
    // Retune into the new key: release sounding clusters over 2.6 s and open the new chord.
    this.releaseClusters(2.6)
    const at = now + 0.35
    this.chordIdx = next.start % PROGRESSION.length
    this.scheduleChord(at, PROGRESSION[this.chordIdx])
    this.chordCount = 1
    this.chordIdx = (this.chordIdx + 1) % PROGRESSION.length
    this.nextChordAt = at + CHORD_PERIOD
    this.stepDur = 60 / (54 + next.pulse * 24) / 2
    this.nextPhraseAt = Math.min(this.nextPhraseAt, at + 1.8 + Math.random() * 2)
    this.nextStepAt = Math.min(this.nextStepAt, at + 1.6)
  }

  /** Crossfades to a planet-specific sonic fingerprint within its atmosphere family. */
  setEnvironment(family: string | null, planetId: string | null = null): void {
    if (this.environment === family && this.environmentPlanetId === planetId) return
    this.environment = family
    this.environmentPlanetId = planetId
    if (this.ctx.state === 'running') this.applyEnvironment(this.ctx.currentTime, false)
  }

  private applyEnvironment(at: number, immediate: boolean): void {
    const tone = this.planetTone(weatherTone(this.environment), this.environmentPlanetId)
    const ramp = (param: AudioParam, value: number, tc: number) => {
      try {
        if (immediate) param.setValueAtTime(value, at)
        else { param.cancelScheduledValues(at); param.setTargetAtTime(value, at, tc) }
      } catch { /* ignore */ }
    }
    if (this.weatherGain) ramp(this.weatherGain.gain, tone.gain, 1.8)
    if (this.weatherFilter) {
      this.weatherFilter.type = tone.type
      ramp(this.weatherFilter.frequency, tone.freq, 1.5)
      ramp(this.weatherFilter.Q, tone.q, 1.5)
    }
    if (this.weatherLfo) ramp(this.weatherLfo.frequency, tone.lfo, 1.2)
    if (this.weatherLfoGain) ramp(this.weatherLfoGain.gain, tone.gain * 0.35, 1.5)
    if (this.weatherToneOsc) {
      try { this.weatherToneOsc.type = tone.wave } catch { /* ignore */ }
      ramp(this.weatherToneOsc.frequency, tone.tone || 110, 1.4)
    }
    if (this.weatherToneGain) ramp(this.weatherToneGain.gain, tone.toneGain, 1.6)
  }

  /**
   * Give each planet a repeatable sonic fingerprint within its atmosphere family.
   * The family supplies the broad environmental character; the planet ID selects
   * its own resonance, filter colour, tonal interval and modulation rate. This is
   * procedural, so no per-planet audio files are downloaded or kept in memory; scores are generated from the 100-planet registry.
   */
  private planetTone(base: WeatherTone, planetId: string | null): WeatherTone {
    if (!planetId) return base
    let hash = 2166136261
    for (let i = 0; i < planetId.length; i++) {
      hash ^= planetId.charCodeAt(i)
      hash = Math.imul(hash, 16777619)
    }
    const unit = (shift: number) => ((hash >>> shift) & 255) / 255
    const intervals = [-5, -3, -2, 0, 2, 3, 5]
    const semitones = intervals[(hash >>> 0) % intervals.length]
    const scale = Math.pow(2, semitones / 12)
    const frequencyScale = 0.82 + unit(8) * 0.48
    const brightnessScale = 0.78 + unit(16) * 0.44
    const pulseScale = 0.78 + unit(24) * 0.48
    return {
      ...base,
      gain: base.gain * (0.88 + unit(4) * 0.24),
      freq: Math.max(70, Math.min(7000, base.freq * brightnessScale)),
      lfo: base.lfo * pulseScale,
      tone: base.tone ? Math.max(38, Math.min(2200, base.tone * scale * frequencyScale)) : 0,
      toneGain: base.toneGain * (0.86 + unit(12) * 0.28),
      q: Math.max(0.35, Math.min(4, base.q * (0.88 + unit(20) * 0.24))),
    }
  }

  /** Procedural spatial travel layer; its pitch path is smooth, not a repeating siren. */
  startTransition(kind: 'galaxy' | 'planet'): void {
    if (this.ctx.state !== 'running' || this.disposed) return
    this.stopTransition()
    const now = this.ctx.currentTime
    const out = this.ctx.createGain()
    out.gain.setValueAtTime(0.0001, now)
    out.gain.linearRampToValueAtTime(kind === 'galaxy' ? 0.135 : 0.095, now + 0.48)
    out.connect(this.sfxBus)
    // Give the travel layer a little more spacious tail without raising the constant music bed.
    const reverbSend = this.ctx.createGain()
    reverbSend.gain.value = kind === 'galaxy' ? 1.12 : 1.2
    out.connect(reverbSend); reverbSend.connect(this.sfxRevSend)
    this.transitionReverbSend = reverbSend
    this.transitionGain = out
    const low = this.ctx.createOscillator()
    low.type = 'sine'
    low.frequency.setValueAtTime(kind === 'galaxy' ? 43 : 61, now)
    low.frequency.linearRampToValueAtTime(kind === 'galaxy' ? 78 : 38, now + 1.8)
    const lowGain = this.ctx.createGain(); lowGain.gain.value = kind === 'galaxy' ? 0.42 : 0.3
    low.connect(lowGain); lowGain.connect(out)
    const air = this.ctx.createOscillator()
    air.type = 'triangle'
    air.frequency.setValueAtTime(kind === 'galaxy' ? 122 : 171, now)
    air.frequency.linearRampToValueAtTime(kind === 'galaxy' ? 292 : 96, now + 1.65)
    const airGain = this.ctx.createGain(); airGain.gain.value = kind === 'galaxy' ? 0.13 : 0.12
    air.connect(airGain); airGain.connect(out)

    // A richer, glassy resonant halo: layered partials that make the approach feel vast,
    // with different harmonic colours for galaxy travel and planetary atmosphere entry.
    const ringPartials = kind === 'galaxy'
      ? [{ from: 392, to: 784, level: 0.052 }, { from: 587, to: 988, level: 0.032 }, { from: 784, to: 1175, level: 0.018 }]
      : [{ from: 523, to: 330, level: 0.046 }, { from: 659, to: 392, level: 0.028 }, { from: 880, to: 494, level: 0.016 }]
    const ringNodes = ringPartials.map(({ from, to, level }, index) => {
      const ring = this.ctx.createOscillator()
      ring.type = 'sine'
      ring.frequency.setValueAtTime(from, now)
      ring.frequency.exponentialRampToValueAtTime(to, now + (kind === 'galaxy' ? 2.15 : 1.85))
      const ringGain = this.ctx.createGain()
      ringGain.gain.setValueAtTime(0.0001, now)
      ringGain.gain.linearRampToValueAtTime(level, now + 0.58 + index * 0.08)
      ring.connect(ringGain); ringGain.connect(out)
      return ring
    })
    this.transitionNodes = [low, air, ...ringNodes]
    for (const node of this.transitionNodes) { try { node.start(now) } catch { /* ignore */ } }
  }

  stopTransition(): void {
    const gain = this.transitionGain
    if (!gain) return
    const now = this.ctx.currentTime
    try {
      gain.gain.cancelScheduledValues(now)
      gain.gain.setValueAtTime(Math.max(0.0001, gain.gain.value), now)
      gain.gain.linearRampToValueAtTime(0.0001, now + 0.32)
    } catch { /* ignore */ }
    const nodes = this.transitionNodes
    const reverbSend = this.transitionReverbSend
    for (const node of nodes) { try { node.stop(now + 0.38) } catch { /* ignore */ } }
    this.transitionNodes = []; this.transitionGain = null; this.transitionReverbSend = null
    this.later(500, () => { for (const node of nodes) { try { node.disconnect() } catch { /* ignore */ } }; try { gain.disconnect() } catch { /* ignore */ }; try { reverbSend?.disconnect() } catch { /* ignore */ } })
  }

  startMusic(): void {
    if (this.running || this.disposed || this.ctx.state !== 'running') return
    const now = this.ctx.currentTime
    this.running = true
    this.stopToken++
    const g = this.musicBus.gain
    const target = this.musicVolume * 0.32
    try {
      g.cancelScheduledValues(now)
      g.setValueAtTime(Math.max(0, g.value), now)
      g.linearRampToValueAtTime(target * 0.5, now + FADE_HALF)
      g.linearRampToValueAtTime(target, now + FADE_FULL)
    } catch { /* ignore */ }
    this.fadeStart = now
    this.fadeUntil = now + FADE_FULL
    this.startBed(now + 0.05)
    this.chordIdx = this.current.start % PROGRESSION.length
    this.chordCount = 0
    this.nextChordAt = now + 0.35
    this.stepDur = 60 / (54 + this.current.pulse * 24) / 2
    this.step = 0
    // Bring the first musical phrase in early; the bus fade supplies the gentle attack.
    this.nextStepAt = now + 0.08
    this.nextPhraseAt = now + 0.12
    if (this.planetId) this.startPlanet(now + 0.08)
    else if (!this.arrived) arrival(this.ctx, this.musicBus, now + 0.1)
    this.arrived = true
    this.tick()
    // Run the lightweight scheduler twice as often and keep a larger audio look-ahead buffer.
    // Mobile browsers can pause or delay main-thread timers during rendering; scheduling
    // further ahead prevents those delays from becoming audible gaps between notes.
    this.timer = setInterval(() => this.tick(), 100)
  }

  stopMusic(fadeSeconds = 1.2): void {
    if (!this.running) return
    this.running = false
    this.player?.stop(fadeSeconds)
    this.player = null
    if (this.timer !== null) { clearInterval(this.timer); this.timer = null }
    const now = this.ctx.currentTime
    const fade = Math.max(0.05, fadeSeconds)
    const bus = this.musicBus.gain
    try {
      bus.cancelScheduledValues(now)
      bus.setValueAtTime(Math.max(0, bus.value), now)
      bus.linearRampToValueAtTime(0, now + fade)
    } catch { /* ignore */ }
    this.fadeUntil = 0
    const token = ++this.stopToken
    this.later((fade + 0.15) * 1000, () => { if (token === this.stopToken && !this.running) this.stopAllMusic() })
  }

  dispose(): void {
    this.disposed = true
    this.player?.stop(0.1)
    this.player = null
    this.running = false
    if (this.timer !== null) { clearInterval(this.timer); this.timer = null }
    for (const id of this.timers) clearTimeout(id)
    this.timers.clear()
    this.stopAllMusic()
    this.stopAllSfx()
    this.stopTransition()
  }

  // ── music internals ────────────────────────────────────────────────────────
  private startBed(at: number): void {
    const { ctx } = this
    const root = this.current.root

    // Sub drone: root plus a quiet fifth, gently saturating so the weight is audible on small speakers.
    const sub = ctx.createOscillator()
    sub.type = 'sine'
    sub.frequency.value = midiToHz(38 + root)
    const subGain = ctx.createGain()
    subGain.gain.value = 0.1
    sub.connect(subGain)
    if (this.bassShaper) subGain.connect(this.bassShaper); else subGain.connect(this.musicBus)
    const subLfo = ctx.createOscillator()
    subLfo.frequency.value = 0.032
    const subLfoGain = ctx.createGain()
    subLfoGain.gain.value = 0.03
    subLfo.connect(subLfoGain)
    subLfoGain.connect(subGain.gain)
    this.keep('music', sub, at, at + 86400)
    this.keep('music', subLfo, at, at + 86400)
    this.sub = sub

    const fifth = ctx.createOscillator()
    fifth.type = 'sine'
    fifth.frequency.value = midiToHz(45 + root)
    const fifthGain = ctx.createGain()
    fifthGain.gain.value = 0.028
    fifth.connect(fifthGain)
    if (this.bassShaper) fifthGain.connect(this.bassShaper); else fifthGain.connect(this.musicBus)
    this.keep('music', fifth, at, at + 86400)
    this.subFifth = fifth

    // Cosmic rumble: low-passed noise far below the music, felt as weight rather than heard as wind.
    const rum = ctx.createBufferSource()
    rum.buffer = this.noise
    rum.loop = true
    const rumLp = ctx.createBiquadFilter()
    rumLp.type = 'lowpass'
    rumLp.frequency.value = 78
    rumLp.Q.value = 0.6
    const rumGain = ctx.createGain()
    rumGain.gain.value = 0.075
    rum.connect(rumLp)
    rumLp.connect(rumGain)
    rumGain.connect(this.musicBus)
    const rumLfo = ctx.createOscillator()
    rumLfo.frequency.value = 0.047
    const rumLfoGain = ctx.createGain()
    rumLfoGain.gain.value = 0.024
    rumLfo.connect(rumLfoGain)
    rumLfoGain.connect(rumGain.gain)
    this.keep('music', rum, at, at + 86400)
    this.keep('music', rumLfo, at, at + 86400)

    // Stardust: a very faint high sheen above the score.
    const air = ctx.createBufferSource()
    air.buffer = this.noise
    air.loop = true
    const hp = ctx.createBiquadFilter()
    hp.type = 'highpass'
    hp.frequency.value = 5200
    hp.Q.value = 0.4
    const airGain = ctx.createGain()
    airGain.gain.value = 0.022 * (0.35 + this.current.air)
    air.connect(hp)
    hp.connect(airGain)
    airGain.connect(this.musicBus)
    airGain.connect(this.musicRevSend)
    const airLfo = ctx.createOscillator()
    airLfo.frequency.value = 0.07
    const airLfoGain = ctx.createGain()
    airLfoGain.gain.value = 0.011 * (0.35 + this.current.air)
    airLfo.connect(airLfoGain)
    airLfoGain.connect(airGain.gain)
    this.keep('music', air, at, at + 86400)
    this.keep('music', airLfo, at, at + 86400)
    this.airGain = airGain

    // Planet layer: filtered noise plus a tuned resonance following the planet's atmosphere family.
    const wt = weatherTone(this.environment)
    const wsrc = ctx.createBufferSource()
    wsrc.buffer = this.noise
    wsrc.loop = true
    const wf = ctx.createBiquadFilter()
    wf.type = wt.type
    wf.Q.value = wt.q
    wf.frequency.value = wt.freq
    const wg = ctx.createGain()
    wg.gain.value = wt.gain
    wsrc.connect(wf)
    wf.connect(wg)
    wg.connect(this.musicBus)
    const wl = ctx.createOscillator()
    wl.frequency.value = wt.lfo
    const wlg = ctx.createGain()
    wlg.gain.value = wt.gain * 0.35
    wl.connect(wlg)
    wlg.connect(wg.gain)
    const wtOsc = ctx.createOscillator()
    wtOsc.type = wt.wave
    wtOsc.frequency.value = wt.tone || 110
    const wtGain = ctx.createGain()
    wtGain.gain.value = wt.toneGain
    wtOsc.connect(wtGain)
    wtGain.connect(this.musicBus)
    wtGain.connect(this.musicRevSend)
    this.keep('music', wsrc, at, at + 86400)
    this.keep('music', wl, at, at + 86400)
    this.keep('music', wtOsc, at, at + 86400)
    this.weatherFilter = wf
    this.weatherGain = wg
    this.weatherLfo = wl
    this.weatherLfoGain = wlg
    this.weatherToneOsc = wtOsc
    this.weatherToneGain = wtGain
    this.applyEnvironment(at, true)
  }

  private tick(): void {
    if (!this.running || this.ctx.state !== 'running') return
    const now = this.ctx.currentTime
    if (this.planetId) {
      this.startPlanet(now + 0.2)
      this.player?.schedule(now + 0.8)
      return
    }
    // After the tab was hidden the scheduler is behind: re-enter smoothly instead of firing a burst.
    if (this.nextStepAt < now - 0.4) this.nextStepAt = now + 0.05
    if (this.nextPhraseAt < now - 0.6) this.nextPhraseAt = now + 0.8
    if (this.nextChordAt < now - 1) this.nextChordAt = now + 0.4
    if (now > this.nextChordAt - 0.6) {
      const tones = PROGRESSION[this.chordIdx % PROGRESSION.length]
      this.currentTones = tones
      this.scheduleChord(this.nextChordAt, tones)
      if (this.chordCount > 0 && (this.current.timbre === 'brass' ? this.chordCount % 2 === 0 : this.chordCount % 3 === 0)) {
        this.scheduleBraam(this.nextChordAt + 0.5)
      }
      this.chordCount++
      this.nextChordAt += CHORD_PERIOD
      this.chordIdx = (this.chordIdx + 1) % PROGRESSION.length
    }
    let guard = 0
    while (this.nextStepAt < now + 0.75 && guard++ < 8) {
      this.scheduleStep(this.nextStepAt)
      this.nextStepAt += this.stepDur
      this.step = (this.step + 1) % PULSE_PATTERN.length
    }
    if (this.nextPhraseAt < now + 0.9) {
      const dur = this.schedulePhrase(this.nextPhraseAt)
      const gap = (6.5 + Math.random() * 5.5) / (0.55 + this.current.chime * 0.75)
      this.nextPhraseAt += dur + gap
    }
  }

  private scheduleChord(at: number, tones: readonly number[]): void {
    const { ctx } = this
    const root = this.current.root
    const timbre = this.current.timbre
    const cluster = ctx.createGain()
    const filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.Q.value = 0.5
    const cutoff = 420 + this.current.brightness * 1250
    filter.frequency.setValueAtTime(cutoff * 0.72, at)
    filter.frequency.linearRampToValueAtTime(cutoff * 1.15, at + CHORD_PERIOD * 0.55)
    filter.frequency.linearRampToValueAtTime(cutoff * 0.85, at + CHORD_LIFE)
    filter.connect(cluster)
    cluster.connect(this.musicBus)
    cluster.connect(this.musicRevSend)

    const peak = 0.5
    cluster.gain.setValueAtTime(0.0001, at)
    cluster.gain.linearRampToValueAtTime(peak, at + CHORD_ATTACK)
    cluster.gain.setValueAtTime(peak, at + CHORD_PERIOD)
    cluster.gain.linearRampToValueAtTime(0.0001, at + CHORD_LIFE)
    const stopAt = at + CHORD_LIFE + 0.6
    const sources: AudioScheduledSourceNode[] = []

    for (const tone of tones) {
      const hz = midiToHz(48 + root + tone)
      // Main voice: pipe organ (organ / brass), pure glass tone, or soft strings.
      const main = ctx.createOscillator()
      if (timbre === 'organ' || timbre === 'brass') {
        if (this.organWave) { try { main.setPeriodicWave(this.organWave) } catch { main.type = 'sawtooth' } }
        else main.type = 'sawtooth'
      } else if (timbre === 'glass') main.type = 'sine'
      else main.type = 'triangle'
      main.frequency.value = hz
      main.detune.value = -3
      const g = ctx.createGain()
      g.gain.value = timbre === 'glass' ? 0.055 : timbre === 'brass' ? 0.05 : 0.045
      main.connect(g)
      g.connect(filter)
      this.keep('music', main, at, stopAt)
      sources.push(main)

      if (timbre === 'glass') {
        // Glass: airy upper partials instead of a detuned second voice.
        for (const [mult, amp] of [[2, 0.022], [4, 0.01]] as [number, number][]) {
          const part = ctx.createOscillator()
          part.type = 'sine'
          part.frequency.value = hz * mult
          part.detune.value = 3
          const pg = ctx.createGain()
          pg.gain.value = amp
          part.connect(pg)
          pg.connect(filter)
          this.keep('music', part, at, stopAt)
          sources.push(part)
        }
      } else {
        // Second detuned voice: chorus body for organ / brass, saw warmth for strings.
        const second = ctx.createOscillator()
        second.type = timbre === 'strings' ? 'sawtooth' : 'triangle'
        second.frequency.value = hz
        second.detune.value = 4
        const g2 = ctx.createGain()
        g2.gain.value = timbre === 'strings' ? 0.018 : 0.03
        second.connect(g2)
        g2.connect(filter)
        this.keep('music', second, at, stopAt)
        sources.push(second)
      }
    }

    // Shimmer: high octave partials of the top chord tones, slowly breathing.
    for (const tone of tones.slice(-2)) {
      const osc = ctx.createOscillator()
      osc.type = 'sine'
      osc.frequency.value = midiToHz(72 + root + tone)
      const g = ctx.createGain()
      const base = 0.03 * (0.4 + this.current.air)
      g.gain.value = base
      const lfo = ctx.createOscillator()
      lfo.frequency.value = 0.05 + Math.random() * 0.07
      const lfoGain = ctx.createGain()
      lfoGain.gain.value = base * 0.6
      lfo.connect(lfoGain)
      lfoGain.connect(g.gain)
      osc.connect(g)
      g.connect(this.musicRevSend)
      g.connect(this.musicBus)
      this.keep('music', osc, at, stopAt)
      this.keep('music', lfo, at, stopAt)
      sources.push(osc, lfo)
    }

    const entry = { gain: cluster, sources }
    this.clusters.push(entry)
    this.later((CHORD_LIFE + 1.0) * 1000, () => {
      const i = this.clusters.indexOf(entry)
      if (i >= 0) this.clusters.splice(i, 1)
      try { filter.disconnect() } catch { /* ignore */ }
      try { cluster.disconnect() } catch { /* ignore */ }
    })
  }

  /** Low brass/organ swell on a chord change — the slow cinematic "braam" that opens a phrase. */
  private scheduleBraam(at: number): void {
    const { ctx } = this
    const root = this.current.root
    const g = ctx.createGain()
    const lp = ctx.createBiquadFilter()
    lp.type = 'lowpass'
    lp.Q.value = 1.0
    lp.frequency.setValueAtTime(140, at)
    lp.frequency.linearRampToValueAtTime(560, at + 1.7)
    lp.frequency.exponentialRampToValueAtTime(130, at + 5.4)
    g.gain.setValueAtTime(0.0001, at)
    g.gain.linearRampToValueAtTime(0.16, at + 1.8)
    g.gain.setValueAtTime(0.16, at + 2.7)
    g.gain.linearRampToValueAtTime(0.0001, at + 5.8)
    const sources: AudioScheduledSourceNode[] = []
    for (const [semi, amp] of [[24, 0.55], [31, 0.36], [36, 0.3], [43, 0.14]] as [number, number][]) {
      const osc = ctx.createOscillator()
      osc.type = 'sawtooth'
      osc.frequency.value = midiToHz(24 + root + semi)
      osc.detune.value = (Math.random() * 2 - 1) * 7
      const og = ctx.createGain()
      og.gain.value = amp
      osc.connect(og)
      og.connect(lp)
      this.keep('music', osc, at, at + 6.0)
      sources.push(osc)
    }
    lp.connect(g)
    if (this.bassShaper) g.connect(this.bassShaper); else g.connect(this.musicBus)
    g.connect(this.musicRevSend)
    const ms = (at - ctx.currentTime + 6.4) * 1000
    this.tail('music', lp, ms)
    this.tail('music', g, ms)
    const entry = { gain: g, sources }
    this.clusters.push(entry)
    this.later(Math.max(0, ms), () => {
      const i = this.clusters.indexOf(entry)
      if (i >= 0) this.clusters.splice(i, 1)
    })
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

  private scheduleStep(at: number): void {
    const v = PULSE_PATTERN[this.step % PULSE_PATTERN.length]
    if (!v) return
    const accent = v === 2
    const level = 0.5 + this.current.chime * 0.5
    this.click(at, accent, accent ? -0.16 : 0.16, level)
  }

  /** Clock-like tick: a short pitched click plus a tiny high noise transient. */
  private click(at: number, accent: boolean, pan: number, level: number): void {
    const { ctx } = this
    const osc = ctx.createOscillator()
    osc.type = 'triangle'
    osc.frequency.setValueAtTime(accent ? 1280 : 1020, at)
    osc.frequency.exponentialRampToValueAtTime(accent ? 620 : 540, at + 0.028)
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, at)
    g.gain.linearRampToValueAtTime((accent ? 0.11 : 0.06) * level, at + 0.004)
    g.gain.exponentialRampToValueAtTime(0.0001, at + 0.085)
    osc.connect(g)
    this.route('music', g, pan, (at - ctx.currentTime + 0.5) * 1000)
    this.keep('music', osc, at, at + 0.12)

    const src = ctx.createBufferSource()
    src.buffer = this.noise
    src.loop = true
    const hp = ctx.createBiquadFilter()
    hp.type = 'highpass'
    hp.frequency.value = 2800
    const ng = ctx.createGain()
    ng.gain.setValueAtTime(0.0001, at)
    ng.gain.linearRampToValueAtTime((accent ? 0.05 : 0.025) * level, at + 0.002)
    ng.gain.exponentialRampToValueAtTime(0.0001, at + 0.03)
    src.connect(hp)
    hp.connect(ng)
    this.route('music', ng, pan, (at - ctx.currentTime + 0.35) * 1000)
    this.keep('music', src, at, at + 0.06)
  }

  /** Schedules one sparse piano phrase; returns its sounding length in seconds. */
  private schedulePhrase(at: number): number {
    const motif = MOTIFS[Math.floor(Math.random() * MOTIFS.length)]
    const tones = this.currentTones
    const root = this.current.root
    const level = 0.55 + this.current.chime * 0.5
    let last = 0
    for (const n of motif) {
      const tone = tones[Math.min(tones.length - 1, n.idx)]
      const note = 60 + root + tone + n.oct * 12
      const vel = (0.18 + Math.random() * 0.07) * level
      this.piano(at + n.step * this.stepDur, note, vel, 2.4 + Math.random() * 1.4, (Math.random() * 2 - 1) * 0.35, 'music')
      last = Math.max(last, n.step * this.stepDur)
    }
    return last + 1.2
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
    this.subFifth = null
    this.airGain = null
    this.weatherFilter = null
    this.weatherGain = null
    this.weatherLfo = null
    this.weatherLfoGain = null
    this.weatherToneOsc = null
    this.weatherToneGain = null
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
  /** Piano-like tone: sine partials with independent decays through a closing low-pass. */
  private piano(at: number, note: number, vel: number, decay: number, pan: number, bus: Bus): void {
    const { ctx } = this
    const out = bus === 'music' ? this.musicBus : this.sfxBus
    const rev = bus === 'music' ? this.musicRevSend : this.sfxRevSend
    const hz = midiToHz(note)
    const lp = ctx.createBiquadFilter()
    lp.type = 'lowpass'
    lp.Q.value = 0.4
    lp.frequency.setValueAtTime(Math.min(5200, hz * 7 + 900), at)
    lp.frequency.exponentialRampToValueAtTime(Math.max(420, hz * 2.0), at + Math.max(0.4, decay * 0.75))
    const p = this.panner(pan)
    if (p) { lp.connect(p); p.connect(out); p.connect(rev) } else { lp.connect(out); lp.connect(rev) }
    const partials: [number, number, number][] = [[1, 1, 1], [2.002, 0.4, 0.55], [3.004, 0.15, 0.36], [4.01, 0.06, 0.24], [5.02, 0.025, 0.16]]
    for (const [ratio, amp, dscale] of partials) {
      const osc = ctx.createOscillator()
      osc.type = 'sine'
      osc.frequency.value = hz * ratio
      const g = ctx.createGain()
      const d = Math.max(0.28, decay * dscale)
      g.gain.setValueAtTime(0.0001, at)
      g.gain.linearRampToValueAtTime(Math.max(0.0002, vel * amp), at + 0.009)
      g.gain.exponentialRampToValueAtTime(0.0001, at + d)
      osc.connect(g)
      g.connect(lp)
      this.keep(bus, osc, at, at + d + 0.08)
    }
    const ms = (at - ctx.currentTime + decay + 0.9) * 1000
    this.tail(bus, lp, ms)
    if (p) this.tail(bus, p, ms)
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

  /** Frequency glide used for sub drops and harmonic glissandi. */
  private glide(bus: Bus, at: number, f0: number, f1: number, dur: number, peak: number, type: OscillatorType, attack: number, pan: number): void {
    const { ctx } = this
    const osc = ctx.createOscillator()
    osc.type = type
    osc.frequency.setValueAtTime(Math.max(20, f0), at)
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, f1), at + dur)
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, at)
    g.gain.linearRampToValueAtTime(Math.max(0.0002, peak), at + attack)
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur)
    osc.connect(g)
    this.route(bus, g, pan, (at - ctx.currentTime + dur + 0.5) * 1000)
    this.keep(bus, osc, at, at + dur + 0.1)
  }

  /** Filtered-noise sweep with an optional stereo pan move. */
  private sweepNoise(bus: Bus, at: number, peak: number, attack: number, hold: number, release: number, f0: number, f1: number, pan: number, panTo?: number, type: BiquadFilterType = 'bandpass', q = 0.8): void {
    const { ctx } = this
    const out = bus === 'music' ? this.musicBus : this.sfxBus
    const rev = bus === 'music' ? this.musicRevSend : this.sfxRevSend
    const total = attack + hold + release
    const src = ctx.createBufferSource()
    src.buffer = this.noise
    src.loop = true
    const f = ctx.createBiquadFilter()
    f.type = type
    f.Q.value = q
    f.frequency.setValueAtTime(Math.max(20, f0), at)
    f.frequency.exponentialRampToValueAtTime(Math.max(20, f1), at + total)
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, at)
    g.gain.linearRampToValueAtTime(Math.max(0.0002, peak), at + attack)
    if (hold > 0) g.gain.setValueAtTime(Math.max(0.0002, peak), at + attack + hold)
    g.gain.exponentialRampToValueAtTime(0.0001, at + total)
    src.connect(f)
    f.connect(g)
    const p = this.panner(pan)
    if (p) {
      if (panTo !== undefined) {
        p.pan.setValueAtTime(Math.max(-1, Math.min(1, pan)), at)
        p.pan.linearRampToValueAtTime(Math.max(-1, Math.min(1, panTo)), at + total)
      }
      g.connect(p)
      p.connect(out)
      p.connect(rev)
      this.tail(bus, p, (at - ctx.currentTime + total + 0.6) * 1000)
    } else {
      g.connect(out)
      g.connect(rev)
    }
    this.tail(bus, f, (at - ctx.currentTime + total + 0.6) * 1000)
    this.keep(bus, src, at, at + total + 0.1)
  }

  sfx(name: SfxName, delaySeconds = 0): void {
    if (this.ctx.state !== 'running' || this.disposed) return
    const at = this.ctx.currentTime + Math.max(0, delaySeconds)
    const root = this.current.root
    if (name === 'hover') {
      this.softTone('sfx', at, 84 + root, 'sine', 0.026, 0.012, 0.17, 0)
      this.softTone('sfx', at + 0.045, 91 + root, 'sine', 0.013, 0.01, 0.22, 0.12)
      return
    }
    if (name === 'galaxy') { galaxyEntry(this.ctx, this.sfxBus, at, this.galaxyIndex); return }
    if (name === 'planet') {
      const score = this.planetId ? planetScore(this.planetId) : null
      if (score) planetEntry(this.ctx, this.sfxBus, at, score)
      return
    }
    if (name === 'result') {
      const tone = this.currentTones[Math.floor(Math.random() * this.currentTones.length)]
      this.piano(at, 72 + root + tone, 0.065, 1.5, (Math.random() * 2 - 1) * 0.35, 'sfx')
      return
    }
    if (name === 'correct') {
      this.piano(at, 72 + root + 7, 0.095, 2.0, -0.15, 'sfx')
      this.piano(at + 0.12, 72 + root + 12, 0.085, 2.3, 0.15, 'sfx')
      return
    }
    if (name === 'complete') {
      // A rising piano arpeggio over a low organ swell.
      const arp = [0, 4, 7, 11, 14]
      arp.forEach((tone, i) => this.piano(at + i * 0.13, 72 + root + tone, 0.085 - i * 0.008, 2.4 + i * 0.18, i % 2 ? 0.28 : -0.28, 'sfx'))
      this.softTone('sfx', at, 48 + root, 'triangle', 0.09, 0.35, 3.2, 0)
      this.sweepNoise('sfx', at, 0.06, 0.6, 0.15, 1.1, 260, 900, 0, undefined, 'lowpass', 0.6)
    }
  }
}

export function createEngine(ctx: unknown): EngineLike {
  return new SoundscapeEngine(ctx as AudioContext)
}

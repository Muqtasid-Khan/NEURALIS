import type { Lead, Score } from './score'
const hz = (m: number) => 440 * 2 ** ((m - 69) / 12)
const VOICES: Record<Lead, [OscillatorType, number, number, number, number, number]> = {
  piano: ['triangle', 2, 0.25, 0.012, 1.8, 0.1], bell: ['sine', 2.76, 0.3, 0.008, 2.6, 0.075], harp: ['triangle', 3, 0.12, 0.006, 1.2, 0.095], flute: ['sine', 2, 0.1, 0.18, 0.7, 0.09],
  strings: ['sawtooth', 1.005, 0.8, 0.5, 1.6, 0.035], glass: ['sine', 4, 0.14, 0.03, 2.2, 0.075], mallet: ['sine', 3.93, 0.22, 0.004, 0.8, 0.11], horn: ['sawtooth', 0.5, 0.5, 0.22, 1.1, 0.035],
}
function voice(ctx: BaseAudioContext, out: AudioNode, at: number, midi: number, wave: OscillatorType, ratio: number, partial: number, attack: number, release: number, level: number, cutoff: number, pan = 0, hold = 0, track?: Set<AudioScheduledSourceNode>) {
  const env = ctx.createGain(), filter = ctx.createBiquadFilter(), stereo = ctx.createStereoPanner(), end = at + attack + hold + release
  filter.type = 'lowpass'; filter.frequency.value = cutoff; stereo.pan.value = pan
  env.gain.setValueAtTime(0.0001, at); env.gain.exponentialRampToValueAtTime(level, at + attack); env.gain.setValueAtTime(level, at + attack + hold); env.gain.exponentialRampToValueAtTime(0.0001, end)
  env.connect(filter).connect(stereo).connect(out)
  for (const [mult, amount] of [[1, 1], [ratio, partial]]) {
    const osc = ctx.createOscillator(), g = ctx.createGain()
    osc.type = wave; osc.frequency.value = hz(midi) * mult; g.gain.value = amount
    osc.connect(g).connect(env); osc.start(at); osc.stop(end + 0.05)
    track?.add(osc)
    osc.onended = () => { track?.delete(osc); osc.disconnect(); g.disconnect(); if (mult !== 1) { env.disconnect(); filter.disconnect(); stereo.disconnect() } }
  }
}
function noise(ctx: BaseAudioContext, out: AudioNode, at: number, seconds: number, from: number, to: number, level: number, q = 0.8) {
  const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * seconds), ctx.sampleRate), data = buffer.getChannelData(0)
  let last = 0; for (let i = 0; i < data.length; i++) { last = (last + 0.04 * (Math.random() * 2 - 1)) / 1.04; data[i] = last * 3.5 }
  const src = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), env = ctx.createGain()
  src.buffer = buffer; filter.type = 'bandpass'; filter.Q.value = q
  filter.frequency.setValueAtTime(from, at); filter.frequency.exponentialRampToValueAtTime(to, at + seconds)
  env.gain.setValueAtTime(0.0001, at); env.gain.exponentialRampToValueAtTime(level, at + seconds * 0.55); env.gain.exponentialRampToValueAtTime(0.0001, at + seconds)
  src.connect(filter).connect(env).connect(out); src.start(at); src.onended = () => { src.disconnect(); filter.disconnect(); env.disconnect() }
}
function lift(ctx: BaseAudioContext, out: AudioNode) { const g = ctx.createGain(); g.gain.value = 2.2; g.connect(out); return g }
export function arrival(ctx: BaseAudioContext, out: AudioNode, at: number) {
  out = lift(ctx, out)
  voice(ctx, out, at, 28, 'sawtooth', 1.01, 0.8, 1.6, 2.6, 0.07, 240)
  noise(ctx, out, at + 0.4, 3.4, 90, 2400, 0.2)
  ;[45, 52, 57, 64, 71, 76].forEach((m, i) => voice(ctx, out, at + 2.2 + i * 0.28, m, 'triangle', 2, 0.18, 1.4, 3.2, 0.05, 1600, (i - 2.5) / 4, 0.8))
}
export function galaxyEntry(ctx: BaseAudioContext, out: AudioNode, at: number, galaxy: number) {
  out = lift(ctx, out)
  const up = galaxy % 2 === 0, low = 110 + galaxy * 23, chord = [[0, 7, 14], [0, 4, 11], [0, 5, 10], [0, 3, 7], [0, 7, 9], [0, 2, 7], [0, 6, 11], [0, 4, 7], [0, 5, 12], [0, 3, 10]][galaxy % 10]
  noise(ctx, out, at, 1.6 + (galaxy % 4) * 0.25, up ? low : low * 14, up ? low * 14 : low, 0.16, 0.7 + (galaxy % 5) * 0.5)
  voice(ctx, out, at, 30 + galaxy, 'sine', 1.5, 0.35, 0.5, 1.5, 0.14, 300)
  for (let k = 0; k <= galaxy % 3; k++) chord.forEach((n, i) => voice(ctx, out, at + 0.8 + k * 0.32 + i * 0.09, 57 + ((galaxy * 5) % 12) + n + k * 12, galaxy % 2 ? 'triangle' : 'sine', 2 + (galaxy % 3), 0.15, 0.05, 1.8, 0.04 / (k + 1), 3000, (i - 1) / 2))
}
export function planetEntry(ctx: BaseAudioContext, out: AudioNode, at: number, s: Score) {
  out = lift(ctx, out)
  voice(ctx, out, at, s.root - 12, 'sawtooth', 1.007, 0.7, 0.7, 0.9, 0.05, 260 + (s.index % 6) * 60)
  noise(ctx, out, at + 0.25, 1.3 + (s.index % 5) * 0.12, 2400 - (s.index % 7) * 180, 180 + (s.index % 4) * 70, 0.15, 0.5 + (s.index % 3) * 0.4)
  voice(ctx, out, at + 1.45, s.root - 24, 'sine', 2, 0.2, 0.02, 0.9, 0.16, 200)
  s.chords[0].forEach((m, i) => { const [w, r, p, a, rel, level] = VOICES[s.lead]; voice(ctx, out, at + 1.55 + i * 0.11, m + 12, w, r, p, a, rel, level * 0.8, s.cutoff + 900, (i - 1.5) / 3) })
}
export class PlanetPlayer {
  private readonly ctx: BaseAudioContext
  private readonly score: Score
  private readonly gain: GainNode
  private readonly input: GainNode
  private readonly echo: DelayNode
  private readonly feedback: GainNode
  private next: number
  private bar = 0
  private stopped = false
  private readonly sources = new Set<AudioScheduledSourceNode>()
  constructor(ctx: BaseAudioContext, out: AudioNode, score: Score, at: number, fade = 2.5) {
    this.ctx = ctx; this.score = score; this.next = at
    this.gain = ctx.createGain(); this.input = ctx.createGain(); this.echo = ctx.createDelay(2); this.feedback = ctx.createGain()
    this.echo.delayTime.value = (60 / score.bpm) * 0.75; this.feedback.gain.value = Math.min(0.42, score.echo)
    this.input.connect(this.gain); this.input.connect(this.echo); this.echo.connect(this.feedback).connect(this.echo); this.echo.connect(this.gain); this.gain.connect(out)
    this.gain.gain.setValueAtTime(0.0001, at); this.gain.gain.exponentialRampToValueAtTime(1, at + fade)
  }
  schedule(until: number) {
    if (this.stopped) return
    const s = this.score, step = 60 / s.bpm / 4, [wave, ratio, partial, attack, release, level] = VOICES[s.lead]
    if (this.next < this.ctx.currentTime - 1) this.next = this.ctx.currentTime + 0.1
    while (this.next < until) {
      const i = this.bar % 4, cycle = Math.floor(this.bar / 4), chord = s.chords[i], length = step * 16
      chord.forEach((m, k) => voice(this.ctx, this.input, this.next, m, s.pad, 1.004, 0.7, length * 0.35, length * 0.5, s.pad === 'sawtooth' ? 0.012 : 0.028, s.cutoff, (k - 1.5) / 2.5, length * 0.3, this.sources))
      voice(this.ctx, this.input, this.next, chord[0] - 12, 'sine', 2, 0.12, 0.3, length * 0.5, 0.06, 500, 0, length * 0.4, this.sources)
      s.arp.forEach((p, k) => voice(this.ctx, this.input, this.next + p * step, chord[(k + cycle) % chord.length] + 12, 'sine', 3, 0.08, 0.01, 0.7, 0.028, 2600, k % 2 ? 0.45 : -0.45, 0, this.sources))
      if (cycle % 3 !== 2) s.melody[i].forEach(n => voice(this.ctx, this.input, this.next + n.step * step, n.midi + (cycle % 2 ? 12 : 0) - (n.midi > 84 ? 12 : 0), wave, ratio, partial, attack, release, level, 4200, 0.12, Math.max(0, n.length * step * 0.5 - attack), this.sources))
      this.next += length; this.bar++
    }
  }
  stop(fade = 2) {
    if (this.stopped) return
    this.stopped = true
    const now = this.ctx.currentTime, g = this.gain.gain
    g.cancelScheduledValues(now); g.setValueAtTime(Math.max(0.0001, g.value), now); g.exponentialRampToValueAtTime(0.0001, now + fade)
    // Scheduled notes can extend a whole bar (several seconds) past this moment. Release the
    // oscillators with the fade so a muted or switched-away planet leaves no sources running.
    const release = now + fade + 0.05
    for (const src of this.sources) { try { src.stop(release) } catch { /* already stopped */ } }
    setTimeout(() => {
      for (const src of this.sources) { try { src.stop() } catch { /* already stopped */ } }
      this.sources.clear()
      this.feedback.gain.value = 0; this.gain.disconnect(); this.echo.disconnect(); this.feedback.disconnect(); this.input.disconnect()
    }, (fade + 0.3) * 1000)
  }
}

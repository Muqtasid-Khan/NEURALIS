import { useEffect, useId, useRef, useState } from 'react'
import { audio, useAudio } from './index'
import './audio.css'

export type AudioControlVariant = 'nav' | 'landing' | 'hud' | 'splash'

function SpeakerIcon({ on }: { on: boolean }) {
  return on
    ? <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden="true"><path d="M2.2 6h2.3L8 3.2v9.6L4.5 10H2.2z" strokeLinejoin="round" /><path d="M10.4 5.6a3.4 3.4 0 0 1 0 4.8M12.2 3.8a6 6 0 0 1 0 8.4" strokeLinecap="round" /></svg>
    : <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden="true"><path d="M2.2 6h2.3L8 3.2v9.6L4.5 10H2.2z" strokeLinejoin="round" /><path d="M10.4 6.2l3.4 3.6M13.8 6.2l-3.4 3.6" strokeLinecap="round" /></svg>
}

function MixerIcon() {
  return <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden="true"><path d="M2.5 4.5h6.2M12.3 4.5h1.2M2.5 8h1.3M6.4 8h7.1M2.5 11.5h4.6M10.4 11.5h3.1" strokeLinecap="round" /><circle cx="10.6" cy="4.5" r="1.4" /><circle cx="4.7" cy="8" r="1.4" /><circle cx="8.7" cy="11.5" r="1.4" /></svg>
}

/**
 * Minimal, theme-aware sound control: one pill that enables / mutes the soundscape and
 * opens a small mixer for music, effects and their volumes. It appears in the global
 * navigation, on the landing header, in the universe / galaxy HUD and on the intro screen.
 */
export default function AudioControl({ variant = 'nav' }: { variant?: AudioControlVariant }) {
  const s = useAudio()
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const moreRef = useRef<HTMLButtonElement>(null)
  const panelId = useId()
  const musicLabelId = useId()
  const sfxLabelId = useId()

  const unavailable = s.status === 'unavailable'
  const active = s.enabled && !s.muted && (s.music || s.sfx)
  const playing = active && (s.status === 'running' || s.status === 'starting' || s.status === 'suspended')
  // Autoplay is pending until the first gesture (or the browser's own autoplay permission).
  const pending = active && (s.status === 'idle' || s.status === 'blocked')
  const mutedNow = s.enabled && s.muted
  const label = unavailable ? 'Audio unavailable' : playing ? 'Sound on' : mutedNow ? 'Muted' : pending ? 'Tap for sound' : 'Sound off'
  const mainAria = unavailable ? 'Audio is unavailable in this browser' : playing ? 'Mute NOESITARA soundscape' : pending ? 'Start NOESITARA soundscape' : mutedNow ? 'Unmute NOESITARA soundscape' : 'Enable NOESITARA soundscape'

  useEffect(() => {
    if (!open) return
    const onDown = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { setOpen(false); moreRef.current?.focus() }
    }
    document.addEventListener('pointerdown', onDown, true)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onDown, true)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const musicOn = active && s.music
  const sfxOn = active && s.sfx
  const musicPct = Math.round(s.musicVolume * 100)
  const sfxPct = Math.round(s.sfxVolume * 100)

  return <div ref={rootRef} className={`ns-audio ns-audio--${variant}${playing ? ' is-playing' : ''}${open ? ' is-open' : ''}${unavailable ? ' is-unavailable' : ''}`}>
    <button type="button" className="ns-audio-main" aria-pressed={playing} aria-label={mainAria} title={mainAria} disabled={unavailable}
      onClick={() => { if (!unavailable) void audio.toggle() }}>
      <SpeakerIcon on={playing} />
      <span className="ns-audio-label">{label}</span>
    </button>
    <span className="ns-audio-sep" aria-hidden="true" />
    <button ref={moreRef} type="button" className="ns-audio-more" aria-expanded={open} aria-controls={panelId} aria-label="Audio settings" title="Audio settings"
      onClick={() => setOpen(o => !o)}>
      <MixerIcon />
    </button>
    {open && <div id={panelId} className="ns-audio-panel" role="dialog" aria-label="Audio settings">
      <div className="ns-audio-panel-head">
        <span className="ns-audio-panel-title">Soundscape</span>
        <span className="ns-audio-panel-sub">{unavailable ? 'Unavailable in this browser' : 'Original generative score'}</span>
      </div>

      {unavailable
        ? <p className="ns-audio-note" role="status">Audio is not available in this browser. Every lesson, laboratory and assessment continues to work normally.</p>
        : <>
          <div className="ns-audio-row">
            <div className="ns-audio-row-head">
              <span id={musicLabelId} className="ns-audio-row-label">Music</span>
              <button type="button" role="switch" aria-checked={musicOn} aria-labelledby={musicLabelId} className="ns-audio-switch"
                onClick={() => { void audio.setMusic(!musicOn) }}><span aria-hidden="true" /></button>
            </div>
            <div className="ns-audio-slider">
              <input type="range" min="0" max="100" step="1" value={musicPct} aria-label="Music volume" onChange={e => audio.setMusicVolume(Number(e.target.value) / 100)} />
              <span className="ns-audio-pct" aria-hidden="true">{musicPct}%</span>
            </div>
          </div>

          <div className="ns-audio-row">
            <div className="ns-audio-row-head">
              <span id={sfxLabelId} className="ns-audio-row-label">Effects</span>
              <button type="button" role="switch" aria-checked={sfxOn} aria-labelledby={sfxLabelId} className="ns-audio-switch"
                onClick={() => { void audio.setSfx(!sfxOn) }}><span aria-hidden="true" /></button>
            </div>
            <div className="ns-audio-slider">
              <input type="range" min="0" max="100" step="1" value={sfxPct} aria-label="Effects volume" onChange={e => audio.setSfxVolume(Number(e.target.value) / 100)} />
              <span className="ns-audio-pct" aria-hidden="true">{sfxPct}%</span>
            </div>
          </div>

          <p className="ns-audio-hint">The score starts softly and fades in. It follows each galaxy’s key and each planet’s atmosphere; effects mark galaxy travel, planet arrival and completed answers — never routine clicks.</p>

          <div className="ns-audio-panel-foot">
            <button type="button" className="ns-audio-mute" onClick={() => { void audio.toggle() }}>
              {playing ? 'Mute everything' : mutedNow ? 'Resume sound' : pending ? 'Start sound now' : 'Enable sound'}
            </button>
            <span className="ns-audio-saved">Saved on this device</span>
          </div>
        </>}
    </div>}
  </div>
}

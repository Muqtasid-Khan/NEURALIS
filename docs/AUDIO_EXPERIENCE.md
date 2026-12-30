# NOESITARA — Cinematic Audio & Immersive Soundscape

> **Note on the count.** This document was written for the 97-planet snapshot (98 after `dactylovox`); the universe now holds **100** planets. The audio design and findings below still apply — the score is synthesised and per-planet, so adding planets needs no new audio files.


Branches: `feature/cinematic-audio` (original audio PR #72, based on `main` at `5dea478`) and `feature/interstellar-universe` (stacked on it), where the score was re-voiced into a cinematic space-film score with automatic, gentle playback.

## 1. Existing audio resources: audit result

The repository was inspected before any code was written:

| Check | Result |
| --- | --- |
| Audio files (`*.mp3, *.wav, *.ogg, *.m4a, *.flac, *.aac, *.opus, *.mid`) anywhere in the repo | **None** |
| `public/` assets | Only icons, logo, `manifest.webmanifest`, `robots.txt`, `sitemap.xml` — no audio |
| `package.json` dependencies | No `howler`, `tone`, `soundfont`, or any audio library |
| Audio code (`AudioContext`, `new Audio(`, `<audio>`) in `src/` | **None** before this branch |

Because the project had no audio library and no licensed music could be redistributed from the repository itself, the soundscape is **original, procedural synthesis written for NOESITARA** using the browser's built-in Web Audio API. No external tracks, sample packs, soundfonts or third-party libraries were downloaded or inserted.

### Licensing / redistribution

* No audio files are shipped. Every sound is generated at runtime by `src/audio/engine.ts`.
* No third-party recordings, samples, melodies or libraries are used, so there are no external licence, attribution or redistribution obligations.
* The engine code is original work authored for this repository. (The repository has no `LICENSE` file; the code is covered by whatever terms the repository owner applies to the rest of the source.)
* Nothing copyrighted — no film soundtracks, commercial music or unauthorised copies — is referenced, embedded or imitated. The cinematic character comes from general musical devices (sub drone, pipe organ, slow piano phrases, swells), not from any existing score.

## 2. Sonic identity — a space-film score, not a nature ambience

One coherent score runs across the whole site (never one separate song per planet — 97 at the time of writing, 100 today):

* **Key & harmony** — D-based modal palette with one six-chord progression (Imaj9 → vi11 → IVmaj7♯11 → V6/9 → iii11 → ii9). A full turn takes 96 seconds.
* **Layers**
  * **Sub weight** — sine sub drone on the key root plus a quiet fifth, gently saturated (tanh) so the weight is audible on laptop speakers; a very low cosmic rumble (low-passed noise at 78 Hz) that reads as scale rather than wind.
  * **Pipe-organ chords** — each chord tone is a `PeriodicWave` with an organ drawbar spectrum (16′ 8′ 5⅓′ 4′ 2⅔′ 2′ …) through a slowly opening low-pass; each galaxy selects a lead timbre: `organ`, `strings`, `glass` or `brass`.
  * **Melody** — sparse piano-like phrases (sine partials with independent decays through a closing low-pass) shaped as rising/falling motifs over the current chord; this is the melodic voice of the score.
  * **Ostinato** — a quiet clock-like tick pattern in eighth notes (accent / soft / rest) at 54–78 bpm depending on the galaxy.
  * **Swells** — a low brass/organ "braam" on chord changes (every 3rd chord, every 2nd for brass-led galaxies).
  * **Shimmer & stardust** — high octave partials of the top chord tones with slow tremolo, plus a faint high-passed sheen.
  * **Reverb & glue** — procedural convolution reverb with a 3.4 s darkened stereo impulse response; gentle compressor on the master bus.
* **Seamless, no loop point** — chords overlap with 7 s attack / 9 s release envelopes scheduled ahead of time on the AudioContext clock; melody, ostinato and swell timing are generative. There is no buffer loop and therefore no audible restart.
* **Gentle by design**
  * Master trim 0.55, effects trim 0.9.
  * Default preferences: `musicVolume 0.32`, `sfxVolume 0.40` (previously 0.60 / 0.55).
  * The music bus fades in over 8.5 s (half level at 3.5 s), so a first visit never starts at full level.
  * Offline render measurement at default preferences: RMS rises from about −52 dBFS at 1 s to about −29 dBFS at 9 s (steady state), peaks around −21 dBFS; the melody adds about 1 dB RMS and peaks around −17 dBFS. Galaxy / planet cues peak around −24 / −26 dBFS — clearly audible without being loud.

### Layers

| Layer | Behaviour |
| --- | --- |
| **A. Universe soundtrack** | Continuous generative score; one `AudioContext` for the lifetime of the tab; client-side navigation never restarts it. |
| **B. Galaxy identity & warp jump** | Each of the ten galaxies has its own colour in `GALAXY_TONES`: transposition −5…+5 semitones, brightness, shimmer (`air`), melody/ostinato density (`chime`), starting chord, `timbre` and `pulse` (tempo). Entering a different galaxy retunes the sub drone and shimmer, releases the sounding clusters over 2.6 s, opens a chord in the new key, and plays the **warp-jump** cue: a deep sub drop (104→33 Hz), a rising pressure sweep crossing the stereo field, a harmonic glissando and a shimmer burst. |
| **C. Planet atmosphere & entry** | Every planet's curriculum atmosphere family (`src/data/planetAtmospheres.ts`) maps to a `WEATHER_TONES` layer: filtered noise plus a tuned sine — storm rumble at 48 Hz, ice ring at 1568 Hz, aurora tone at 659 Hz, mist veil, dust resonance, orbital ring, tidal sub, beam tone, sparks. `AudioDirector` sets it from `/galaxy/:gid/:pid`; `GalaxyScene` previews the hovered/selected planet's layer. Entering a planet plays the **atmospheric-entry** cue: a low pressure swell, a sub pulse, a warm organ bloom and a high entry shimmer — deliberately different from the galaxy warp jump. |
| **D. Laboratories & learning** | `result` — a single soft piano note when a laboratory slider is released or a select changes (throttled to once per 1.2 s; no slider-move, keystroke or click sounds). `correct` — two rising piano notes for a correct checkpoint/assessment answer in practice mode. `complete` — a rising piano arpeggio over a low organ swell when a checkpoint quiz finishes, an examination is submitted, or the k-means segmentation studio converges. Wrong answers stay silent. |

## 3. Controls & user experience

A single compact pill is shared by every surface and adapts to its host:

* **Global navigation** (`variant="nav"`) — first tool in `.ns-tools`, styled like the existing Motion/Light pills, in both dark and light themes.
* **Landing header** (`variant="landing"`) — beside *Admin login*.
* **Intro screen** (`variant="splash"`) — beside *Skip intro*.
* **Universe / galaxy HUD** (`variant="hud"`) — in the existing top-right button cluster, styled like the other HUD buttons.

The pill contains a **speaker toggle** and a **mixer button** that opens a glass panel with:

* **Music** switch and volume slider (0–100 %).
* **Effects** switch and volume slider (0–100 %).
* A **Mute everything / Resume sound / Start sound now / Enable sound** action and the note *Saved on this device*.

Pill states: `Sound on` (playing), `Tap for sound` (autoplay pending the first gesture), `Muted`, `Sound off`, `Audio unavailable`. `aria-pressed` / `aria-label` follow the same state.

Preferences are stored in `localStorage` under `noesitara-audio-v1` (`enabled, muted, music, sfx, musicVolume, sfxVolume`). They survive internal navigation and later visits.

### Automatic, gentle start (updated after review)

The soundscape is **on by default** (`DEFAULT_AUDIO_PREFS.enabled = true`) and starts by itself on a visit:

* `AudioDirector` calls `audio.autoStart()` when the app mounts. The manager creates the single `AudioContext`, loads the engine chunk and calls `resume()` immediately.
* **Where the browser permits autoplay** (e.g. the visitor has interacted with the site before, or has high media engagement) the score simply fades in by itself — no click needed.
* **Where the browser blocks autoplay** (first visit in Safari, Chrome without user activation) the context stays `suspended` and the manager reports `blocked`. The engine is already loaded, the UI shows **Tap for sound**, and the **first ordinary pointer, key or touch anywhere** resumes the context and starts the music — the visitor never has to find the sound control. The `visibilitychange` path resumes after tab switches the same way.
* **Muted / switched-off visitors stay silent**: if saved preferences say `muted: true` or `enabled: false`, `autoStart()` does nothing and no `AudioContext` is created.
* The music bus always fades in over 8.5 s at the low default level, so even an allowed autoplay starts softly and smoothly.
* If `AudioContext` is missing or the engine chunk fails, the control becomes **Audio unavailable** (disabled) and the mixer explains that the rest of the site works normally.

## 4. Architecture

```
src/audio/
  types.ts          SfxName, AudioSnapshot, EngineLike, AudioContextLike
  preferences.ts    loadPrefs / savePrefs, defaults (on, gentle levels), clamping, corrupt-storage tolerance
  manager.ts        AudioManager — the single owner of context, engine, prefs, routing, listeners, autoStart
  engine.ts         SoundscapeEngine — Web Audio graph, organ/piano/ostinato scheduler, planet layer, cues (lazy chunk)
  index.ts          singleton `audio`, `useAudio()` hook, dev-only diagnostics handle
  AudioDirector.tsx route → manager bridge, global listeners, autoStart (renders nothing)
  AudioControl.tsx  pill + mixer panel (nav / landing / hud / splash variants)
  audio.css         styles, both themes, responsive panel placement
  audio.test.tsx    18 unit tests
```

* **Centralised manager** — `AudioManager` is a module singleton. `boot()` is guarded by a single in-flight promise, so rapid calls or StrictMode double-effects cannot create a second context or engine. `musicPlaying` tracks the engine state so `startMusic()` is called once per activation.
* **No restarts on navigation** — `AudioDirector` only calls `audio.setRoute(pathname)`; the engine keeps playing and merely retunes/plays a short cue.
* **Lazy loading** — the engine is a separate dynamic-import chunk (`engine-*.js`), loaded once when the soundscape boots; the manager, control and preferences stay tiny.
* **No new dependencies** — pure Web Audio API + React.
* **Resource hygiene** — every oscillator/noise source is tracked and stopped on mute/disable/dispose; finished chord clusters, braams and panners are removed and disconnected after their tails; the scheduler interval is cleared on stop; `visibilitychange` suspends the context while the tab is hidden and resumes it on return; `dispose()` closes the context. After a hidden tab returns, the scheduler re-enters smoothly instead of firing a burst of missed ticks.
* **Graceful in non-browser environments** — all storage/DOM access is guarded; the engine is never imported during server rendering or tests unless injected.

### Integrations (small, surgical)

| File | Change |
| --- | --- |
| `src/App.tsx` | Renders `<AudioDirector />`; adds `<AudioControl variant="nav" />` to `.ns-tools`. |
| `src/components/SplashScreen.tsx` | Wraps *Skip intro* + `<AudioControl variant="splash" />` in `.ns-splash-actions`. |
| `src/pages/LandingPage.tsx` | Wraps *Admin login* + `<AudioControl variant="landing" />` in `.landing-actions`. |
| `src/components/Hud.tsx` | Adds `<AudioControl variant="hud" />` as the first HUD button. |
| `src/components/edu/Quiz.tsx` | `correct` / `complete` effects on checkpoint answers. |
| `src/components/planet/Assessment.tsx` | `correct` on a correct practice answer / numeric check; `complete` on examination submit. |
| `src/components/labs/SegmentStudio.tsx` | `complete` once when a k-means run converges. |
| `src/components/labs/parts.tsx`, `src/components/ui.tsx` | `data-lab="interactive"` on `LabShell` / `Lab` so slider-release effects are scoped to laboratories. |

No scene, camera, planet visual, layout, educational content, mathematical logic, grading rule, footer or navigation link was modified by the audio work.

## 5. Performance & accessibility

* **Payload**: the engine is a lazy chunk; no audio files, no network requests, no new dependencies.
* **Runtime**: at idle one sub drone + fifth + rumble + stardust + planet layer (about 10 long-lived oscillators/sources), one chord cluster (~12–18 voices, overlapping at most two clusters) and short-lived ticks/piano notes/swell voices that are removed when they end. Chord scheduling is a 200 ms timer with a small lookahead; a compressor prevents clipping.
* **Reduced motion**: the control has no animated equaliser or pulsing indicator; the existing global `prefers-reduced-motion` rule also removes panel transitions.
* **Keyboard / screen readers**: pill buttons have `aria-pressed`/`aria-label`, the mixer button has `aria-expanded`/`aria-controls`, panel is `role="dialog"`, switches are `role="switch"` with `aria-checked`, sliders have labels, Escape closes and returns focus, outside pointer-down closes.
* **Mobile**: at ≤ 640 px the mixer becomes a viewport-inset fixed panel below the header/HUD; labels collapse to icons on narrow nav/HUD/landing pills; the intro pill hides its label at ≤ 420 px; no horizontal overflow at 360 or 390 px.

## 6. Verification

### Automated tests

| Suite | Result |
| --- | --- |
| `npx vitest run src/audio/audio.test.tsx` | **18 / 18 passed** |
| `npx vitest run --testTimeout=20000` (full suite) | **62 files, 731 tests passed** |
| `npx tsc --noEmit` | clean |
| `npx vite build --outDir dist-verify` | succeeded |

> Note: `npm run build` itself triggers the sandbox's protected-delete guard when Vite empties `dist/assets`, so the build was verified with the equivalent `tsc --noEmit` + `vite build --outDir dist-verify` commands. `prebuild`/`postbuild` scripts were not altered.

### Offline level measurement (OfflineAudioContext render of `engine.ts`)

| Render | Peak | RMS at 1 s → steady state |
| --- | --- | --- |
| Music only (defaults 0.32 / 0.40) | −20.6 dBFS | −52.3 → −28.7 dBFS (fade-in 8.5 s) |
| Music + steady-state melody & ostinato | −16.8 dBFS | −52.1 → −28.6 dBFS |
| Galaxy warp-jump cue only (effects default) | −23.7 dBFS | decays over ~3 s |
| Planet atmospheric-entry cue only | −25.6 dBFS | decays over ~3 s |
| Music at 100 % volume | −10.8 dBFS | −18.9 dBFS |

### Browser verification — `node scripts/audio_verify.mjs` (43 / 43 checks, dev server)

Run in Chrome (Playwright) with an instrumented Web Audio probe counting AudioContext instances, oscillators and noise sources, plus a dev-only `window.__noesitaraAudio` diagnostics handle:

* soundscape boots on visit with one context; where the browser allows autoplay it plays immediately (voices active, intro shows **SOUND ON**), where blocked it stays silent until the first gesture (control shows **TAP FOR SOUND**);
* default levels are gentle and sound is on by default (0.32 / 0.40);
* any ordinary click resumes the single context and voices start; control reports the playing state;
* navigating landing → universe → galaxy → planet → another planet keeps **one** context (no duplicate/overlapping soundtrack);
* galaxy change plays the warp-jump cue (`sfxPlayed +1`, new oscillators); planet entry plays the atmospheric-entry cue (`sfxPlayed +1`, new oscillators);
* mixer panel fits at 1440; volume sliders persist `0.35` / `0.70`; effects switch off suppresses effects while music continues; Escape closes;
* mute stops all voices (`oscillatorsActive = 0`), unmute restarts on the same context;
* reload auto-starts on one context where allowed, restores sliders (35 / 70) and switches, and the first gesture resumes music on one context where blocked;
* blocked-autoplay simulation (Safari-style `resume()` rejection): score ready but silent, **TAP FOR SOUND**, first ordinary gesture starts it without touching the sound control;
* with `AudioContext` removed, the pill shows **Audio unavailable**, is disabled, the mixer explains why, and the lesson still renders;
* at 390 px and 360 px: intro header, HUD, planet navigation, and all three mixer placements stay inside the viewport; HUD control does not overlap breadcrumbs or other HUD buttons; no horizontal overflow;
* light theme mixer opens over the light navigation; no console or page errors.

Real-time scheduling check: after the first gesture on `/galaxy/mathematics`, 9 s produced 36 new oscillators and 11 new noise buffers (piano phrases, ostinato ticks, chord retune) with zero errors.

Screenshots (`.artifacts/audio/`, git-ignored):

* `desktop-1440-landing-playing.png`, `desktop-1440-landing-header.png`, `desktop-1920-landing-header.png`
* `desktop-1440-universe-hud.png`, `desktop-1440-galaxy-hud.png`, `desktop-1440-planet-nav-control.png`
* `desktop-1440-mixer-open.png`, `desktop-1440-mixer-light.png`, `desktop-1440-audio-unavailable.png`
* `mobile-390-splash.png`, `mobile-390-splash-mixer.png`, `mobile-390-universe-hud.png`, `mobile-390-hud-mixer.png`, `mobile-390-planet-nav-mixer.png`
* `mobile-360-*` equivalents

### Limitations (honest notes)

* Headless verification is functional (graph state, node counts, UI, persistence, offline RMS/peak levels), not a human listening test — the aesthetic judgement of the mix remains a matter of taste and should be checked by ear in a normal browser.
* Automatic playback depends on the browser's autoplay policy. Where autoplay is blocked, sound begins at the visitor's first pointer, key or touch (the UI shows **Tap for sound** until then) — this is a browser rule that no website can bypass.
* The soundscape needs Web Audio (all current desktop and mobile browsers). Older browsers without it get the graceful **Audio unavailable** state; the site is unaffected.
* Mobile browsers that suspend audio aggressively in the background rely on the `visibilitychange` resume path; if a device still blocks resume, the next tap on the speaker control recovers.

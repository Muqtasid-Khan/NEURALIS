# NOESITARA — Cinematic Audio & Immersive Soundscape

Branch: `feature/cinematic-audio` (based on `main` at `5dea478`) · Pull request: see PR list for head `feature/cinematic-audio`.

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
* Nothing copyrighted — no film soundtracks, commercial music or unauthorised copies — is referenced, embedded or imitated.

## 2. Sonic identity

One coherent score runs across the whole site (never 97 separate songs):

* **Key & harmony** — D-based modal palette with one six-chord progression (Imaj9 → vi11 → IVmaj7♯11 → V6/9 → iii11 → ii9). A full turn takes 84 seconds.
* **Layers** — warm detuned saw/triangle pad through a slowly moving low-pass filter; sine sub drone; band-passed "space air" noise bed with a slow LFO; sparse glass chimes (bell partials with independent decays) drawn from the current chord; procedural convolution reverb with a 3.1 s darkened stereo impulse response; a gentle compressor on the master bus.
* **Seamless, no loop point** — chords overlap with 6 s attack / 8 s release envelopes scheduled ahead of time on the AudioContext clock, and chime timing is random. There is no buffer loop and therefore no audible restart.
* **Gradual transitions** — the music bus ramps in over 2.8 s, out over 1.2 s; mute never cuts abruptly.

### Layers

| Layer | Behaviour |
| --- | --- |
| **A. Universe soundtrack** | Continuous generative score; one `AudioContext` for the lifetime of the tab; client-side navigation never restarts it. |
| **B. Galaxy transitions** | Each of the ten galaxies has a modal colour (`GALAXY_TONES`: transposition −5…+5 semitones, brightness, air and chime density, starting chord). Entering a different galaxy retunes the sub drone and air filter smoothly, releases the sounding chord over 2.5 s, opens a chord in the new key, and plays a stereo-sweeping band-passed **whoosh** with a soft glass glide. |
| **C. Planet exploration** | Entering a planet plays a short, quiet **arrival bloom** (open fifth in the current galaxy key + air swell). Only on planet change, never on ordinary clicks. |
| **D. Laboratories & learning** | `result` — a single soft bell tone when a laboratory slider is released or a select changes (throttled to once per 1.2 s; no slider-move, keystroke or click sounds). `correct` — two-note chime for a correct checkpoint/assessment answer in practice mode. `complete` — warm rising arpeggio when a checkpoint quiz finishes, an examination is submitted, or the k-means segmentation studio converges. Wrong answers stay silent. |

## 3. Controls & user experience

A single compact pill is shared by every surface and adapts to its host:

* **Global navigation** (`variant="nav"`) — first tool in `.ns-tools`, styled like the existing Motion/Light pills, in both dark and light themes.
* **Landing header** (`variant="landing"`) — beside *Admin login*.
* **Intro screen** (`variant="splash"`) — beside *Skip intro*, so a first-time visitor can enable sound from the very first interaction.
* **Universe / galaxy HUD** (`variant="hud"`) — in the existing top-right button cluster, styled like the other HUD buttons.

The pill contains a **speaker toggle** (enable → unmute → mute, with icon + label + `aria-pressed`/`aria-label` reflecting state) and a **mixer button** that opens a glass panel with:

* **Music** switch and volume slider (0–100 %).
* **Effects** switch and volume slider (0–100 %).
* A **Mute everything / Resume sound / Enable sound** action and the note *Saved on this device*.

Preferences are stored in `localStorage` under `noesitara-audio-v1` (`enabled, muted, music, sfx, musicVolume, sfxVolume`). They survive internal navigation and later visits.

### Autoplay policy (deliberately conservative)

* **Nothing plays on page load.** No `AudioContext` is created until an explicit click on an Enable-sound control.
* The AudioContext is created and `resume()` is called synchronously inside that click (a trusted user gesture).
* On a later visit with persisted `enabled: true`, the first gesture of the visit (pointer, key or touch) resumes playback; the UI still shows the control as ready before that.
* If the browser rejects `resume()`, the manager reports `blocked`, plays nothing, and retries on the next gesture. If `AudioContext` is missing or the engine chunk fails, the control becomes **Audio unavailable** (disabled) and the mixer explains that the rest of the site works normally.

## 4. Architecture

```
src/audio/
  types.ts          SfxName, AudioSnapshot, EngineLike, AudioContextLike
  preferences.ts    loadPrefs / savePrefs, defaults, clamping, corrupt-storage tolerance
  manager.ts        AudioManager — the single owner of context, engine, prefs, routing, listeners
  engine.ts         SoundscapeEngine — Web Audio graph, chord scheduler, chimes, effects (lazy chunk)
  index.ts          singleton `audio`, `useAudio()` hook
  AudioDirector.tsx route → manager bridge + global listeners (renders nothing)
  AudioControl.tsx  pill + mixer panel (nav / landing / hud / splash variants)
  audio.css         styles, both themes, responsive panel placement
  audio.test.tsx    15 unit tests
```

* **Centralised manager** — `AudioManager` is a module singleton. `boot()` is guarded by a single in-flight promise, so rapid clicks or StrictMode double-effects cannot create a second context or engine. `musicPlaying` tracks the engine state so `startMusic()` is called once per activation.
* **No restarts on navigation** — `AudioDirector` only calls `audio.setRoute(pathname)`; the engine keeps playing and merely retunes/plays a short effect.
* **Lazy loading** — the engine is a separate dynamic-import chunk (`engine-*.js`, 12.9 kB minified / 4.1 kB gzip). Until the visitor enables sound, no audio code beyond the tiny manager/control is executed and no AudioContext exists.
* **No new dependencies** — pure Web Audio API + React.
* **Resource hygiene** — every oscillator/noise source is tracked and stopped on mute/disable/dispose; panners are disconnected after their tails; the scheduler interval is cleared on stop; `visibilitychange` suspends the context while the tab is hidden and resumes it on return; `dispose()` closes the context.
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

No scene, camera, planet visual, layout, educational content, mathematical logic, grading rule, footer or navigation link was modified.

## 5. Performance & accessibility

* **Payload**: engine 12.9 kB min / 4.1 kB gzip, loaded on first enable; main bundle growth is only the manager + control.
* **Runtime**: ~13 oscillators at idle (one pad cluster + sub) plus a handful of short chime/bell nodes; chord scheduling is a 250 ms timer with 1.2 s lookahead; a compressor prevents clipping.
* **Reduced motion**: the control has no animated equaliser or pulsing indicator; the existing global `prefers-reduced-motion` rule also removes panel transitions.
* **Keyboard / screen readers**: pill buttons have `aria-pressed`/`aria-label`, the mixer button has `aria-expanded`/`aria-controls`, panel is `role="dialog"`, switches are `role="switch"` with `aria-checked`, sliders have labels, Escape closes and returns focus, outside pointer-down closes.
* **Mobile**: at ≤ 640 px the mixer becomes a viewport-inset fixed panel below the header/HUD; labels collapse to icons on narrow nav/HUD/landing pills; the intro pill hides its label at ≤ 420 px; no horizontal overflow at 360 or 390 px.

## 6. Verification

### Automated tests

| Suite | Result |
| --- | --- |
| `npx vitest run src/audio/audio.test.tsx` | **15 / 15 passed** |
| `npx vitest run --testTimeout=20000` (full suite) | **62 files, 727 tests passed** |
| `npx tsc --noEmit` | clean |
| `npx vite build --outDir dist-audit --emptyOutDir false` | succeeded (17.5 s; engine chunk emitted) |

> Note: `npm run build` itself triggers the sandbox's protected-delete guard when Vite empties `dist/assets`, so the build was verified with the equivalent `tsc --noEmit` + `vite build --outDir dist-audit` commands. `prebuild`/`postbuild` scripts were not altered.

### Browser verification — `node scripts/audio_verify.mjs` (39 / 39 checks, production build)

Run against the built bundle in Chrome (Playwright, `--autoplay-policy=user-gesture-required`) with an instrumented Web Audio probe counting AudioContext instances, oscillators and noise sources:

* no AudioContext or voices before a gesture; intro screen shows **Enable sound**;
* one click creates exactly **one** running AudioContext, music voices start;
* navigating landing → universe → galaxy → planet → another planet keeps **one** context (no duplicate/overlapping soundtrack);
* galaxy change creates a whoosh (noise source); planet entry creates the bloom;
* mixer panel fits at 1440; volume sliders persist `0.35` / `0.70`; effects switch off suppresses effects while music continues; Escape closes;
* mute stops all voices (`oscillatorsActive = 0`), unmute restarts on the same context;
* reload creates **no** context before a gesture, restores sliders (35 / 70) and switches, and the first gesture resumes music on one context;
* with `AudioContext` removed, the pill shows **Audio unavailable**, is disabled, the mixer explains why, and the lesson still renders;
* at 390 px and 360 px: intro header, HUD, planet navigation, and all three mixer placements stay inside the viewport; HUD control does not overlap breadcrumbs or other HUD buttons; no horizontal overflow;
* light theme mixer opens over the light navigation; no console or page errors.

Screenshots (`.artifacts/audio/`, git-ignored):

* `desktop-1440-landing-playing.png`, `desktop-1440-landing-header.png`, `desktop-1920-landing-header.png`
* `desktop-1440-universe-hud.png`, `desktop-1440-galaxy-hud.png`, `desktop-1440-planet-nav-control.png`
* `desktop-1440-mixer-open.png`, `desktop-1440-mixer-light.png`, `desktop-1440-audio-unavailable.png`
* `mobile-390-splash.png`, `mobile-390-splash-mixer.png`, `mobile-390-universe-hud.png`, `mobile-390-hud-mixer.png`, `mobile-390-planet-nav-mixer.png`
* `mobile-360-*` equivalents

### Limitations (honest notes)

* Headless verification is functional (graph state, node counts, UI, persistence), not a human listening test — the aesthetic judgement of the mix remains a matter of taste and should be checked by ear in a normal browser.
* The soundscape needs Web Audio (all current desktop and mobile browsers). Older browsers without it get the graceful **Audio unavailable** state; the site is unaffected.
* Mobile browsers that suspend audio aggressively in the background rely on the `visibilitychange` resume path; if a device still blocks resume, the next tap on the speaker control recovers.

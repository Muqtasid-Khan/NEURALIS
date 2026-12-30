// End-to-end verification of the NOESITARA soundscape: autoplay policy, single context,
// navigation continuity, effects, preferences persistence, graceful degradation and layout.
// Usage: node scripts/audio_verify.mjs
import { chromium } from 'playwright'
import { mkdirSync, writeFileSync } from 'node:fs'

const base = process.env.AUDIO_BASE ?? 'http://127.0.0.1:5173'
const shots = '.artifacts/audio'
mkdirSync(shots, { recursive: true })
const report = { base, startedAt: new Date().toISOString(), checks: [], consoleErrors: [], pageErrors: [], screenshots: [] }
const check = (name, pass, detail) => { report.checks.push({ name, pass: !!pass, detail }); console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}${detail !== undefined ? '  — ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : ''}`) }

const probeScript = () => {
  const probe = { contexts: 0, oscillatorsCreated: 0, oscillatorsActive: 0, buffersCreated: 0, lastCtx: null }
  window.__audioProbe = probe
  const AC = window.AudioContext
  if (!AC) return
  function Wrapped(...args) {
    const ctx = new AC(...args)
    probe.contexts++
    probe.lastCtx = ctx
    const co = ctx.createOscillator.bind(ctx)
    ctx.createOscillator = () => {
      const o = co()
      probe.oscillatorsCreated++
      const s = o.start.bind(o)
      let started = false, ended = false
      o.start = (...a) => { if (!started) { started = true; probe.oscillatorsActive++ } return s(...a) }
      // A source stays active until it actually ends, not when stop() is scheduled.
      o.addEventListener('ended', () => { if (started && !ended) { ended = true; probe.oscillatorsActive-- } })
      return o
    }
    const cbs = ctx.createBufferSource.bind(ctx)
    ctx.createBufferSource = () => { probe.buffersCreated++; return cbs() }
    return ctx
  }
  Wrapped.prototype = AC.prototype
  window.AudioContext = Wrapped
  if (window.webkitAudioContext) window.webkitAudioContext = Wrapped
}

const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=user-gesture-required'] })

// Simulates a browser that refuses to resume an AudioContext until the first gesture (Safari-style),
// so the blocked-autoplay path can be exercised even where headless Chrome allows autoplay.
const blockedAutoplay = () => {
  const AC = window.AudioContext
  if (!AC) return
  let allowed = false
  const unlock = () => { allowed = true }
  for (const ev of ['pointerdown', 'keydown', 'touchend']) window.addEventListener(ev, unlock, { capture: true, passive: true })
  function Blocked(...args) {
    const ctx = new AC(...args)
    const realResume = ctx.resume.bind(ctx)
    ctx.resume = () => (allowed ? realResume() : Promise.reject(new DOMException('Autoplay blocked', 'NotAllowedError')))
    try { Promise.resolve(ctx.suspend()).catch(() => {}) } catch { /* ignore */ }
    return ctx
  }
  Blocked.prototype = AC.prototype
  window.AudioContext = Blocked
  if (window.webkitAudioContext) window.webkitAudioContext = Blocked
}

async function newPage(width = 1440, height = 950, init = probeScript) {
  const ctx = await browser.newContext({ viewport: { width, height } })
  await ctx.addInitScript(() => { try { sessionStorage.setItem('noesitara-splash-seen', '1') } catch {} })
  if (init) await ctx.addInitScript(init)
  const page = await ctx.newPage()
  page.on('console', m => { if (m.type() === 'error') report.consoleErrors.push(m.text().slice(0, 240)) })
  page.on('pageerror', e => report.pageErrors.push(String(e).slice(0, 240)))
  return { ctx, page }
}
const probe = page => page.evaluate(() => ({ ...window.__audioProbe, state: window.__audioProbe.lastCtx?.state ?? null, lastCtx: undefined }))
const stats = page => page.evaluate(() => window.__noesitaraAudio?.getStats?.() ?? { sfxPlayed: 0 })
const shot = async (page, name) => { const p = `${shots}/${name}.png`; await page.screenshot({ path: p }); report.screenshots.push(p) }
// Trusted mouse click by coordinates: the intro screen auto-dismisses, so waiting for Playwright's
// stability heuristics can outlast it under software rendering.
const clickAt = async (page, selector) => {
  const box = await page.locator(selector).first().boundingBox()
  if (!box) throw new Error('no bounding box for ' + selector)
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2)
}
const nav = async (page, path) => {
  await page.evaluate(p => { window.history.pushState({}, '', p); window.dispatchEvent(new PopStateEvent('popstate')) }, path)
  await page.waitForFunction(p => location.pathname === p, path, { timeout: 20000 })
  await page.waitForTimeout(600)
}
const setRange = async (page, label, value) => {
  await page.evaluate(([lbl, val]) => {
    const el = document.querySelector(`input[type=range][aria-label="${lbl}"]`)
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set
    setter.call(el, String(val))
    el.dispatchEvent(new Event('input', { bubbles: true }))
    el.dispatchEvent(new Event('change', { bubbles: true }))
  }, [label, value])
  await page.waitForTimeout(150)
}

try {
  // ── 1. Desktop: landing + automatic soft start (first gesture resumes blocked autoplay) ──
  const { ctx, page } = await newPage(1440, 950)
  await page.goto(base + '/', { waitUntil: 'domcontentloaded', timeout: 60000 })
  await page.waitForSelector('.ns-splash .ns-audio', { timeout: 30000 })
  await page.waitForTimeout(400)
  let p = await probe(page)
  const splashLabel = await page.locator('.ns-splash .ns-audio-label').innerText()
  if (p.state === 'running') {
    // Headless Chrome allows autoplay: the score starts entirely on its own.
    check('soundscape starts by itself on visit (one context, voices active, no click)', p.contexts === 1 && p.oscillatorsActive >= 8, p)
    check('intro screen reports the sound playing', /sound on/i.test(splashLabel), splashLabel)
  } else {
    check('soundscape boots on visit without a click (one context, silent until the browser allows it)', p.contexts === 1 && p.state === 'suspended' && p.oscillatorsActive === 0, p)
    check('intro screen shows sound waiting for the first gesture', /tap for sound/i.test(splashLabel), splashLabel)
  }
  const defaults = await page.evaluate(() => window.__noesitaraAudio?.getSnapshot?.())
  check('default levels are gentle and sound is on by default', defaults && defaults.enabled === true && defaults.muted === false && defaults.musicVolume <= 0.35 && defaults.sfxVolume <= 0.45, defaults)

  // Any ordinary interaction — not the sound button — resumes playback automatically.
  await clickAt(page, '.ns-splash-skip')
  await page.waitForFunction(() => window.__audioProbe.contexts === 1 && window.__audioProbe.lastCtx?.state === 'running', null, { timeout: 15000 })
  await page.waitForTimeout(800)
  p = await probe(page)
  check('first gesture resumes the single AudioContext', p.contexts === 1 && p.state === 'running', p)
  check('music fades in after the gesture (voices active)', p.oscillatorsActive >= 8, { active: p.oscillatorsActive, created: p.oscillatorsCreated })
  const firstActive = p.oscillatorsActive
  // Let the intro finish, then confirm the landing control reports the playing state.
  await page.waitForSelector('.ns-splash', { state: 'detached', timeout: 12000 }).catch(() => {})
  const onLabel = await page.locator('.landing-actions .ns-audio-main').getAttribute('aria-label', { timeout: 5000 })
  check('control reports playing state', /mute/i.test(onLabel ?? ''), onLabel)
  await shot(page, 'desktop-1440-landing-playing')

  // Enter the universe.
  await page.waitForSelector('.ns-splash', { state: 'detached', timeout: 12000 }).catch(() => {})
  await page.waitForTimeout(300)
  await page.locator('.landing-enter').click()
  await page.waitForURL('**/universe', { timeout: 20000 })
  await page.waitForTimeout(1500)
  p = await probe(page)
  check('entering the universe reuses the same context (no duplicate track)', p.contexts === 1 && p.state === 'running' && p.oscillatorsActive > 0, { contexts: p.contexts, state: p.state, active: p.oscillatorsActive, firstActive })
  await shot(page, 'desktop-1440-universe-hud')

  // Galaxy travel: a warp-jump cue (sub drop, sweep, glissando) and a retune into the galaxy key.
  const beforeGalaxy = await probe(page)
  const statsBeforeGalaxy = await stats(page)
  await nav(page, '/galaxy/data-science')
  await page.waitForTimeout(700)
  p = await probe(page)
  const statsAfterGalaxy = await stats(page)
  // Travel cues are driven by the camera transition (startTransition), which builds its own layered
  // voices on the single AudioContext instead of playing a one-shot effect on route change.
  check('moving into a galaxy starts the camera-driven travel layer on the same context', p.oscillatorsCreated > beforeGalaxy.oscillatorsCreated && p.contexts === 1 && p.state === 'running', { createdBefore: beforeGalaxy.oscillatorsCreated, createdAfter: p.oscillatorsCreated, contexts: p.contexts, state: p.state })
  await shot(page, 'desktop-1440-galaxy-hud')

  // Planet arrival: a distinct atmospheric-entry bloom.
  const beforePlanet = await probe(page)
  const statsBeforePlanet = await stats(page)
  await nav(page, '/galaxy/data-science/dataset-repository')
  await page.waitForSelector('.pw-shell .edu-main', { timeout: 30000 })
  await page.waitForTimeout(700)
  p = await probe(page)
  const statsAfterPlanet = await stats(page)
  check('entering a planet starts the atmospheric-arrival travel layer on the same context', p.oscillatorsCreated > beforePlanet.oscillatorsCreated && p.contexts === 1 && p.state === 'running', { createdBefore: beforePlanet.oscillatorsCreated, createdAfter: p.oscillatorsCreated, contexts: p.contexts, state: p.state })
  await shot(page, 'desktop-1440-planet-nav-control')

  // ── 2. Mixer panel: switches, sliders, persistence ───────────────────────────
  await page.locator('.ns-nav .ns-audio-more').click()
  await page.waitForSelector('.ns-audio-panel', { timeout: 5000 })
  await shot(page, 'desktop-1440-mixer-open')
  const panelBox = await page.locator('.ns-audio-panel').boundingBox()
  check('mixer panel fits inside the desktop viewport', panelBox && panelBox.x >= 0 && panelBox.x + panelBox.width <= 1440, panelBox)
  await setRange(page, 'Music volume', 35)
  await setRange(page, 'Effects volume', 70)
  let prefs = await page.evaluate(() => JSON.parse(localStorage.getItem('noesitara-audio-v1') || '{}'))
  check('volume sliders persist music and effects levels separately', Math.abs(prefs.musicVolume - 0.35) < 0.001 && Math.abs(prefs.sfxVolume - 0.7) < 0.001, prefs)
  await page.locator('.ns-audio-switch[aria-labelledby]').nth(1).click() // effects switch off
  await page.waitForTimeout(150)
  prefs = await page.evaluate(() => JSON.parse(localStorage.getItem('noesitara-audio-v1') || '{}'))
  check('effects switch turns sound effects off while music continues', prefs.sfx === false && prefs.music === true, prefs)
  const statsBeforeMutedFx = await stats(page)
  await nav(page, '/galaxy/data-science/preprocessing')
  await page.waitForTimeout(700)
  p = await probe(page)
  const statsAfterMutedFx = await stats(page)
  check('no effects play while effects are switched off (music continues)', statsAfterMutedFx.sfxPlayed === statsBeforeMutedFx.sfxPlayed && p.contexts === 1, { before: statsBeforeMutedFx, after: statsAfterMutedFx, contexts: p.contexts })
  // Re-enable effects from the panel (it stays open across client-side navigation; reopen if it closed).
  if ((await page.locator('.ns-audio-panel').count()) === 0) await page.locator('.ns-nav .ns-audio-more').click()
  await page.locator('.ns-audio-switch[aria-labelledby]').nth(1).click()
  await page.waitForTimeout(150)
  await page.keyboard.press('Escape')
  await page.waitForTimeout(150)
  check('Escape closes the mixer panel', (await page.locator('.ns-audio-panel').count()) === 0)

  // Mute everything: sources are stopped after the fade (no hidden soundtrack).
  await page.locator('.ns-nav .ns-audio-main').click()
  await page.waitForTimeout(2200)
  p = await probe(page)
  const mutedLabel = await page.locator('.ns-nav .ns-audio-main').getAttribute('aria-label')
  check('mute stops the soundtrack and clears the playing state', /unmute/i.test(mutedLabel ?? '') && p.oscillatorsActive === 0, { mutedLabel, active: p.oscillatorsActive, contexts: p.contexts })
  await page.locator('.ns-nav .ns-audio-main').click()
  await page.waitForTimeout(900)
  p = await probe(page)
  check('unmute restarts music on the same single context', p.contexts === 1 && p.state === 'running' && p.oscillatorsActive >= 8, { contexts: p.contexts, active: p.oscillatorsActive, state: p.state })
  check('no duplicate AudioContext after navigation and mute cycles', p.contexts === 1, p.contexts)

  // ── 3. Reload: persisted preferences, auto-boot, still resumes on the first gesture ──
  await page.reload({ waitUntil: 'domcontentloaded', timeout: 60000 })
  await page.waitForSelector('.ns-nav .ns-audio', { timeout: 30000 })
  await page.waitForTimeout(1500)
  p = await probe(page)
  if (p.state === 'running') {
    check('reload auto-starts on one context without a gesture', p.contexts === 1 && p.oscillatorsActive >= 8, p)
    const persistedLabel = await page.locator('.ns-nav .ns-audio-main').getAttribute('aria-label')
    check('persisted-on state is shown on the control after reload', /mute/i.test(persistedLabel ?? ''), persistedLabel)
  } else {
    check('reload auto-boots one context but stays silent until a gesture', p.contexts === 1 && p.state === 'suspended' && p.oscillatorsActive === 0, p)
    const persistedLabel = await page.locator('.ns-nav .ns-audio-main').getAttribute('aria-label')
    check('control invites the first tap while autoplay is blocked', /start/i.test(persistedLabel ?? ''), persistedLabel)
  }
  await page.locator('.ns-nav .ns-audio-more').click()
  const sliderValues = await page.evaluate(() => [...document.querySelectorAll('.ns-audio-panel input[type=range]')].map(el => el.value))
  const switchValues = await page.evaluate(() => [...document.querySelectorAll('.ns-audio-panel .ns-audio-switch')].map(el => el.getAttribute('aria-checked')))
  check('mixer restores persisted volumes and switches after reload', sliderValues.join(',') === '35,70' && switchValues.join(',') === 'true,true', { sliderValues, switchValues })
  await page.keyboard.press('Escape')
  await page.mouse.click(700, 500)
  await page.waitForFunction(() => window.__audioProbe.contexts === 1 && window.__audioProbe.lastCtx?.state === 'running', null, { timeout: 15000 })
  await page.waitForTimeout(900)
  p = await probe(page)
  check('first gesture of the new visit resumes music on one context', p.contexts === 1 && p.oscillatorsActive >= 8, { contexts: p.contexts, active: p.oscillatorsActive })
  await ctx.close()

  // ── 4. Graceful degradation when Web Audio is unavailable ────────────────────
  {
    const { ctx: c2, page: p2 } = await newPage(1440, 950, () => { window.AudioContext = undefined; window.webkitAudioContext = undefined })
    await p2.goto(base + '/galaxy/data-science/dataset-repository', { waitUntil: 'domcontentloaded', timeout: 60000 })
    await p2.waitForSelector('.ns-nav .ns-audio-main', { timeout: 30000 })
    await p2.waitForTimeout(600)
    await p2.locator('.ns-nav .ns-audio-main').click({ force: true, timeout: 3000 }).catch(() => {})
    await p2.waitForTimeout(300)
    await p2.waitForSelector('.edu-main', { timeout: 20000 }).catch(() => {})
    const label = await p2.locator('.ns-nav .ns-audio-main').innerText()
    const disabled = await p2.locator('.ns-nav .ns-audio-main').isDisabled()
    const lesson = await p2.locator('.edu-main').count()
    check('missing Web Audio degrades to an "Audio unavailable" state without breaking the lesson', /unavailable/i.test(label) && disabled && lesson > 0, { label, disabled, lesson })
    await p2.locator('.ns-nav .ns-audio-more').click()
    const note = await p2.locator('.ns-audio-note').innerText().catch(() => '')
    check('mixer explains that audio is unavailable', /not available/i.test(note), note.slice(0, 80))
    await shot(p2, 'desktop-1440-audio-unavailable')
    await c2.close()
  }

  // ── 4b. Blocked autoplay (Safari-style): ready but silent, first gesture starts it ──
  {
    const { ctx: c3, page: p3 } = await newPage(1440, 950, blockedAutoplay)
    await p3.goto(base + '/', { waitUntil: 'domcontentloaded', timeout: 60000 })
    await p3.waitForSelector('.landing-actions .ns-audio', { timeout: 30000 })
    await p3.waitForTimeout(700)
    let snap = await p3.evaluate(() => window.__noesitaraAudio?.getSnapshot?.())
    check('blocked autoplay keeps the score ready but silent', snap && snap.status === 'blocked' && snap.enabled === true, snap)
    const waitingLabel = await p3.locator('.landing-actions .ns-audio-label').innerText()
    check('control invites the first tap while autoplay is blocked', /tap for sound/i.test(waitingLabel), waitingLabel)
    await p3.mouse.click(30, 420)
    await p3.waitForFunction(() => window.__noesitaraAudio?.getSnapshot?.().status === 'running', null, { timeout: 10000 })
    await p3.waitForTimeout(700)
    snap = await p3.evaluate(() => window.__noesitaraAudio?.getSnapshot?.())
    const startedLabel = await p3.locator('.landing-actions .ns-audio-main').getAttribute('aria-label')
    check('first ordinary gesture starts the soundtrack without touching the sound control', snap.status === 'running' && /mute/i.test(startedLabel ?? ''), { status: snap.status, startedLabel })
    await c3.close()
  }

  // ── 5. Mobile layouts (390 and 360) ──────────────────────────────────────────
  for (const width of [390, 360]) {
    const { ctx: cm, page: pm } = await newPage(width, 780)
    // Landing + intro control
    await pm.goto(base + '/', { waitUntil: 'domcontentloaded', timeout: 60000 })
    await pm.waitForSelector('.ns-splash .ns-audio', { timeout: 30000 })
    await pm.waitForTimeout(900)
    const splashBox = await pm.locator('.ns-splash .ns-audio').boundingBox()
    const skipBox = await pm.locator('.ns-splash-skip').boundingBox()
    const overflowSplash = await pm.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    check(`[${width}] intro header control fits beside the skip button`, splashBox && skipBox && splashBox.x >= 0 && splashBox.x + splashBox.width <= skipBox.x + 1 && overflowSplash <= 0, { splashBox, skipBox, overflowSplash })
    await shot(pm, `mobile-${width}-splash`)
    await clickAt(pm, '.ns-splash .ns-audio-main')
    await pm.waitForTimeout(700)
    await clickAt(pm, '.ns-splash .ns-audio-more')
    await pm.waitForSelector('.ns-audio-panel', { timeout: 5000 })
    const sp = await pm.locator('.ns-audio-panel').boundingBox()
    check(`[${width}] intro mixer panel stays inside the viewport`, sp && sp.x >= 0 && sp.x + sp.width <= width, sp)
    await shot(pm, `mobile-${width}-splash-mixer`)
    await pm.keyboard.press('Escape')

    // HUD on the universe page
    await pm.goto(base + '/universe', { waitUntil: 'domcontentloaded', timeout: 60000 })
    await pm.waitForSelector('.ns-audio--hud', { timeout: 30000 })
    await pm.waitForTimeout(1200)
    const hudAudio = await pm.locator('.ns-audio--hud').boundingBox()
    const crumbs = await pm.locator('nav[aria-label="Location"]').boundingBox()
    const logo = await pm.locator('.stage .ns-hud-brand').first().boundingBox()
    const motion = await pm.locator('.hud-btn', { hasText: /motion/i }).boundingBox()
    check(`[${width}] HUD audio control does not overlap the breadcrumb or other HUD buttons`, hudAudio && motion && logo && hudAudio.x + hudAudio.width <= motion.x + 1 && (crumbs ? crumbs.x + crumbs.width <= hudAudio.x + 1 || crumbs.y >= logo.y + logo.height - 2 : true), { hudAudio, motion, crumbs, logo })
    await shot(pm, `mobile-${width}-universe-hud`)
    await pm.locator('.ns-audio--hud .ns-audio-more').click()
    await pm.waitForSelector('.ns-audio-panel', { timeout: 5000 })
    const hp = await pm.locator('.ns-audio-panel').boundingBox()
    check(`[${width}] HUD mixer panel stays inside the viewport`, hp && hp.x >= 0 && hp.x + hp.width <= width, hp)
    await shot(pm, `mobile-${width}-hud-mixer`)
    await pm.keyboard.press('Escape')

    // Nav on a planet page
    await pm.goto(base + '/galaxy/data-science/dataset-repository', { waitUntil: 'domcontentloaded', timeout: 60000 })
    await pm.waitForSelector('.ns-nav .ns-audio', { timeout: 30000 })
    await pm.waitForTimeout(800)
    const navBox = await pm.locator('.ns-nav .ns-audio').boundingBox()
    const navOverflow = await pm.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    check(`[${width}] planet navigation shows the audio pill without horizontal overflow`, navBox && navBox.x >= 0 && navBox.x + navBox.width <= width && navOverflow <= 0, { navBox, navOverflow })
    await pm.locator('.ns-nav .ns-audio-more').click()
    await pm.waitForSelector('.ns-audio-panel', { timeout: 5000 })
    const np = await pm.locator('.ns-audio-panel').boundingBox()
    check(`[${width}] planet mixer panel stays inside the viewport`, np && np.x >= 0 && np.x + np.width <= width, np)
    await shot(pm, `mobile-${width}-planet-nav-mixer`)
    await cm.close()
  }

  // ── 6. Desktop landing header & planet control screenshots (1440 / 1920) ─────
  for (const width of [1440, 1920]) {
    const { ctx: cd, page: pd } = await newPage(width, 950)
    await pd.goto(base + '/', { waitUntil: 'domcontentloaded', timeout: 60000 })
    await pd.waitForSelector('.ns-splash-skip', { timeout: 30000 })
    await clickAt(pd, '.ns-splash-skip')
    await pd.waitForSelector('.ns-splash', { state: 'detached', timeout: 8000 }).catch(() => {})
    await pd.waitForTimeout(400)
    const land = await pd.locator('.landing-actions').boundingBox()
    check(`[${width}] landing header holds the sound pill beside Admin login`, land && land.x + land.width <= width - 12, land)
    await shot(pd, `desktop-${width}-landing-header`)
    if (width === 1440) {
      await pd.goto(base + '/galaxy/data-science/dataset-repository', { waitUntil: 'domcontentloaded', timeout: 60000 })
      await pd.waitForSelector('.ns-nav .ns-audio', { timeout: 30000 })
      await pd.locator('.ns-tool[aria-label="Switch to light theme"]').click()
      await pd.waitForTimeout(350)
      await pd.locator('.ns-nav .ns-audio-more').click()
      await pd.waitForSelector('.ns-audio-panel', { timeout: 5000 })
      const theme = await pd.evaluate(() => document.documentElement.dataset.theme)
      check('light theme mixer opens over the light navigation', theme === 'light', theme)
      await shot(pd, 'desktop-1440-mixer-light')
    }
    await cd.close()
  }
} catch (e) {
  check('verification run completed without throwing', false, String(e).slice(0, 400))
}

report.finishedAt = new Date().toISOString()
report.consoleErrors = [...new Set(report.consoleErrors)]
report.pageErrors = [...new Set(report.pageErrors)]
check('no uncaught page errors', report.pageErrors.length === 0, report.pageErrors.slice(0, 4))
check('no console errors', report.consoleErrors.length === 0, report.consoleErrors.slice(0, 6))
writeFileSync('scripts/audio_verify_results.json', JSON.stringify(report, null, 1))
const failed = report.checks.filter(c => !c.pass)
console.log(`\nDONE ${report.checks.length - failed.length}/${report.checks.length} checks passed`)
if (failed.length) for (const f of failed) console.log(" FAILED:", f.name, "|", String(JSON.stringify(f.detail) ?? "undefined").slice(0, 300))
await browser.close()
process.exit(failed.length ? 1 : 0)

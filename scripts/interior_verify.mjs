// Planet interior professionalisation verification: footer alignment, contents control,
// assessment/quiz interactions, overflow, KaTeX, reduced motion and light theme.
import { chromium } from 'playwright'
import { mkdirSync, writeFileSync } from 'node:fs'

const base = 'http://127.0.0.1:5173'
const out = '.artifacts/interior'
mkdirSync(out, { recursive: true })

const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 })
await context.addInitScript(() => { try { sessionStorage.setItem('noesitara-splash-seen', '1') } catch {} })
const page = await context.newPage()
const consoleErrors = [], pageErrors = []
page.on('console', m => { if (m.type() === 'error') consoleErrors.push(m.text().slice(0, 300)) })
page.on('pageerror', e => pageErrors.push(String(e).slice(0, 300)))

const report = { footer: [], overflow: [], contents: {}, assessment: {}, quiz: {}, katex: {}, reducedMotion: {}, light: {}, notes: [] }
const planet = '/galaxy/mathematics/probability'

async function openPlanet(path = planet) {
  // Force a real document load so scroll position and React state always start fresh
  await page.goto('about:blank')
  await page.goto(base + path, { waitUntil: 'domcontentloaded', timeout: 30000 })
  await page.waitForSelector('.pw-shell', { timeout: 20000 })
  await page.waitForSelector('#assessment .ns-qcard', { timeout: 20000 })
  await page.waitForSelector('.edu-main', { timeout: 20000 })
  await page.waitForTimeout(350)
}

// Software rendering can delay the first frames, so wait for real state instead of fixed delays.
const waitPanel = (open) => page.waitForFunction((want) => {
  const p = document.getElementById('planet-contents-panel'); if (!p) return false
  const cs = getComputedStyle(p)
  return p.dataset.open === String(want) && (want ? cs.visibility === 'visible' : true)
}, open, { timeout: 6000 })
const waitScroll = (id, max = 70, timeout = 6000) => page.waitForFunction(({ id, max }) => {
  const el = id === '.edu' ? document.querySelector('.edu') : document.getElementById(id)
  if (!el) return false
  return Math.abs(el.getBoundingClientRect().top) <= max
}, { id, max }, { timeout }).then(() => true).catch(() => false)

const overflowProbe = () => page.evaluate(() => {
  const cw = document.documentElement.clientWidth
  const docOverflow = document.documentElement.scrollWidth - cw
  const offenders = []
  if (docOverflow > 0) {
    for (const el of document.querySelectorAll('body *')) {
      if (el.closest('.pc-panel')) continue
      const r = el.getBoundingClientRect()
      if (r.width > 0 && r.right > cw + 1 && !el.closest('.edu-eqscroll, .edu-scroll, .edu-code pre')) {
        offenders.push(`${el.tagName.toLowerCase()}.${(el.className && typeof el.className === 'string' ? el.className.split(' ')[0] : '')}`)
        if (offenders.length >= 6) break
      }
    }
  }
  const scrollers = [...document.querySelectorAll('.edu-eqscroll, .edu-scroll, .edu-code pre')]
  const scrollable = scrollers.filter(el => el.scrollWidth > el.clientWidth + 1)
  const notScrollable = scrollable.filter(el => { const ox = getComputedStyle(el).overflowX; return ox !== 'auto' && ox !== 'scroll' })
  const clipped = scrollers.filter(el => { const ox = getComputedStyle(el).overflowX; return el.scrollWidth > el.clientWidth + 1 && ox === 'visible' })
  return { docOverflow, offenders, eqScrollers: scrollers.length, scrollableScrollers: scrollable.length, notScrollable: notScrollable.length, clipped: clipped.length }
})

const measureFooter = (label) => page.evaluate((label) => {
  const rect = el => { const r = el.getBoundingClientRect(); return { cx: +(r.left + r.width / 2).toFixed(2), top: +r.top.toFixed(1), bottom: +r.bottom.toFixed(1), left: +r.left.toFixed(1), right: +r.right.toFixed(1), w: +r.width.toFixed(1), h: +r.height.toFixed(1) } }
  const overlap = (a, b) => !(a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top)
  const footer = document.querySelector('.pw-footer')
  const logo = document.querySelector('.pw-footer-logo')
  const lines = [...document.querySelectorAll('.pw-footer-line')]
  const fab = document.querySelector('.pc-fab')
  const atmo = document.querySelector('.planet-atmosphere-toggle')
  const endnav = [...document.querySelectorAll('.pw-endnav a')]
  const cw = document.documentElement.clientWidth
  const f = rect(footer), l = rect(logo), ln = lines.map(rect)
  const fs = getComputedStyle(footer)
  return {
    label, clientWidth: cw, viewportMid: +(cw / 2).toFixed(2),
    footer: f, footerMid: f.cx, footerLeft: f.left, footerRight: f.right,
    logo: l, logoMid: l.cx, logoOffsetFromFooter: +(l.cx - f.cx).toFixed(2), logoOffsetFromViewport: +(l.cx - cw / 2).toFixed(2),
    lines: lines.map((el, i) => ({ text: el.textContent.trim(), mid: ln[i].cx, offsetFromFooter: +(ln[i].cx - f.cx).toFixed(2), offsetFromViewport: +(ln[i].cx - cw / 2).toFixed(2), align: getComputedStyle(el).textAlign, color: getComputedStyle(el).color })),
    footerDisplay: fs.display, footerDirection: fs.flexDirection, footerAlign: fs.alignItems, footerTextAlign: fs.textAlign, footerTransform: fs.transform, footerJustify: fs.justifyContent,
    logoLoaded: logo.complete && logo.naturalWidth > 0, logoNatural: logo.naturalWidth + 'x' + logo.naturalHeight, logoHeight: l.h,
    gapLogoToLine1: +(ln[0].top - l.bottom).toFixed(1), gapLine1ToLine2: +(ln[1].top - ln[0].bottom).toFixed(1),
    fabOverlapsFooterContent: [l, ...ln, ...endnav.map(rect)].some(r => overlap(rect(fab), r)),
    fabOverlapsAtmosphere: atmo ? overlap(rect(fab), rect(atmo)) : false,
    endnavOverlapsAtmosphere: atmo ? endnav.some(a => overlap(rect(a), rect(atmo))) : false,
    fabRect: rect(fab), atmoRect: atmo ? rect(atmo) : null,
    fabInViewport: rect(fab).right <= cw + 0.5 && rect(fab).left >= -0.5 && rect(fab).bottom <= window.innerHeight + 0.5,
    footerAfterAssessment: (() => { const a = document.getElementById('assessment'); return a ? f.top >= a.getBoundingClientRect().bottom - 1 : null })(),
    footerAfterPath: (() => { const p = document.querySelector('.ns-path'); return p ? f.top >= p.getBoundingClientRect().bottom - 1 : null })(),
    gapToDocumentEnd: Math.round(document.documentElement.scrollHeight - (f.bottom + window.scrollY)),
    lastContentIsFooter: (() => { const tail = document.querySelector('.pw-tail'); return !!tail && tail === tail.parentElement.lastElementChild?.previousElementSibling })(),
  }
}, label)

// ---------- 1. Responsive sweep: overflow, footer alignment, screenshots ----------
const widths = [360, 390, 768, 1024, 1440]
for (const w of widths) {
  await page.setViewportSize({ width: w, height: w < 700 ? 800 : 950 })
  await openPlanet()
  const ov = await overflowProbe()
  report.overflow.push({ width: w, ...ov })
  // reader: bring an equation plate into view
  const eq = page.locator('.edu-eqwrap').first()
  if (await eq.count()) { await eq.scrollIntoViewIfNeeded(); await page.waitForTimeout(250) }
  await page.screenshot({ path: `${out}/reader-${w}.png` })
  // assessment top
  await page.locator('#assessment').scrollIntoViewIfNeeded()
  await page.waitForTimeout(300)
  await page.screenshot({ path: `${out}/assessment-${w}.png` })
  // quiz
  const quiz = page.locator('.edu-quiz').first()
  if (await quiz.count()) { await quiz.scrollIntoViewIfNeeded(); await page.waitForTimeout(250); await page.screenshot({ path: `${out}/quiz-${w}.png` }) }
  // footer (scroll to bottom)
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
  await page.waitForTimeout(450)
  report.footer.push(await measureFooter(String(w)))
  await page.screenshot({ path: `${out}/footer-${w}.png` })
}

// tap target / option height check at 360
await page.setViewportSize({ width: 360, height: 800 })
await openPlanet()
report.mobile = await page.evaluate(() => {
  const h = sel => { const el = document.querySelector(sel); return el ? +el.getBoundingClientRect().height.toFixed(1) : null }
  const optionHeights = [...document.querySelectorAll('#assessment .ns-option')].slice(0, 6).map(el => +el.getBoundingClientRect().height.toFixed(1))
  return { optionHeights, fab: h('.pc-fab'), fabFont: getComputedStyle(document.querySelector('.pc-fab')).fontSize, input: h('.ns-input'), assessBtn: h('.ns-assess-foot .ns-btn') }
})

// ---------- 2. Contents interaction at 1440 ----------
await page.setViewportSize({ width: 1440, height: 900 })
await openPlanet()
const c = report.contents
c.legacyNav = await page.evaluate(() => ({
  pwSidebar: document.querySelectorAll('.pw-sidebar').length,
  eduSide: document.querySelectorAll('.edu-side').length,
  eduMtoc: document.querySelectorAll('.edu-mtoc').length,
  pageContents: document.querySelectorAll('.pc-legacy, #page-contents').length,
  oldPageContentsText: [...document.querySelectorAll('button, summary, a')].filter(el => /^page contents$/i.test((el.textContent || '').trim())).length,
  planetContentsButtons: [...document.querySelectorAll('button')].filter(el => /planet contents/i.test(el.textContent || '') && !el.closest('.pc-panel')).length,
  eduTocDetails: document.querySelectorAll('.edu-layout details').length,
  planetFooters: document.querySelectorAll('.pw-footer').length,
  siteFootersOnPlanet: document.querySelectorAll('.site-footer').length,
}))
// Non-planet learning pages keep the global SiteFooter from main.
await page.goto('about:blank')
await page.goto(base + '/knn', { waitUntil: 'domcontentloaded', timeout: 30000 })
await page.waitForSelector('.ns-nav', { timeout: 20000 }).catch(() => {})
await page.waitForTimeout(900)
c.otherLearningPages = await page.evaluate(() => ({ path: location.pathname, siteFooters: document.querySelectorAll('.site-footer').length, planetFooters: document.querySelectorAll('.pw-footer').length }))
await openPlanet()
const fab = page.locator('.pc-fab')
const panel = page.locator('#planet-contents-panel')
c.initial = { expanded: await fab.getAttribute('aria-expanded'), panelOpen: await panel.getAttribute('data-open'), ariaHidden: await panel.getAttribute('aria-hidden') }
await fab.click()
await waitPanel(true)
await page.waitForTimeout(220)
c.opened = { expanded: await fab.getAttribute('aria-expanded'), panelOpen: await panel.getAttribute('data-open'), ariaHidden: await panel.getAttribute('aria-hidden') }
c.counts = await page.evaluate(() => ({
  sections: document.querySelectorAll('section[aria-labelledby="pc-sections-title"] .pc-item').length,
  chapters: document.querySelectorAll('section[aria-labelledby="pc-chapters-title"] .pc-item').length,
  sectionLabels: [...document.querySelectorAll('section[aria-labelledby="pc-sections-title"] .pc-label')].map(e => e.textContent.trim()),
  panelRect: (() => { const r = document.getElementById('planet-contents-panel').getBoundingClientRect(); return { left: +r.left.toFixed(1), top: +r.top.toFixed(1), right: +r.right.toFixed(1), bottom: +r.bottom.toFixed(1), w: +r.width.toFixed(1), h: +r.height.toFixed(1) } })(),
  panelVisible: getComputedStyle(document.getElementById('planet-contents-panel')).visibility,
}))
await page.screenshot({ path: `${out}/contents-open-1440.png` })
await page.locator('section[aria-labelledby="pc-sections-title"] .pc-item').nth(7).screenshot({ path: `${out}/contents-item.png` }).catch(() => {})

// chapter jump: pick chapter 4 (index 3)
const beforeHeading = (await page.locator('#edu-ch').textContent())?.trim() ?? ''
const chapterItems = page.locator('section[aria-labelledby="pc-chapters-title"] .pc-item')
c.chapterCount = await chapterItems.count()
if (c.chapterCount > 3) {
  const targetText = (await chapterItems.nth(3).locator('.pc-label').textContent())?.trim() ?? ''
  await chapterItems.nth(3).click()
  await page.waitForFunction(() => /Chapter 04/.test(document.querySelector('#edu-ch')?.textContent ?? ''), null, { timeout: 5000 }).catch(() => {})
  c.chapterScrollSettled = await waitScroll('.edu', 40, 6000)
  const afterHeading = (await page.locator('#edu-ch').textContent())?.trim() ?? ''
  const eduTop = await page.evaluate(() => ({ edu: +document.querySelector('.edu').getBoundingClientRect().top.toFixed(1), main: +document.querySelector('.edu-main').getBoundingClientRect().top.toFixed(1), scrollY: Math.round(window.scrollY) }))
  c.chapterJump = {
    targetText, beforeHeading, afterHeading, headingChanged: afterHeading !== beforeHeading,
    hasChapter04: /Chapter 04/.test(afterHeading), panelOpenAfter: await panel.getAttribute('data-open'), expandedAfter: await fab.getAttribute('aria-expanded'),
    eduTop, scrolledToReader: eduTop.edu > -10 && eduTop.edu < 90,
    activeChapterAnnounced: await page.evaluate(() => document.querySelector('#edu-ch')?.textContent?.includes('Chapter 04')),
  }
  await page.screenshot({ path: `${out}/reader-chapter4-1440.png` })
  // reopen and confirm active chapter highlight
  await fab.click(); await waitPanel(true); await page.waitForTimeout(120)
  c.activeAfterJump = await page.evaluate(() => [...document.querySelectorAll('section[aria-labelledby="pc-chapters-title"] .pc-item')].map(el => el.getAttribute('aria-current')))
  await page.keyboard.press('Escape'); await page.waitForTimeout(120)
  c.escape = { panelOpen: await panel.getAttribute('data-open'), focusOnFab: await page.evaluate(() => document.activeElement === document.querySelector('.pc-fab')) }
} else c.notes = 'guide chapters did not load within timeout'

// section jump: Assessment (index 7)
await fab.click(); await waitPanel(true); await page.waitForTimeout(150)
const tSection = Date.now()
await page.locator('section[aria-labelledby="pc-sections-title"] .pc-item').nth(7).click()
c.sectionScrollSettled = await waitScroll('assessment', 40, 5000)
c.sectionScrollMs = Date.now() - tSection
await page.waitForTimeout(120)
c.sectionJump = await page.evaluate(() => {
  const r = document.getElementById('assessment').getBoundingClientRect()
  return { panelOpen: document.getElementById('planet-contents-panel').dataset.open, expanded: document.querySelector('.pc-fab').getAttribute('aria-expanded'), assessmentTop: +r.top.toFixed(1), inView: r.top > -10 && r.top < 130, active: [...document.querySelectorAll('section[aria-labelledby="pc-sections-title"] .pc-item')].findIndex(el => el.getAttribute('aria-current') === 'true') }
})

// outside click closes
await fab.click(); await waitPanel(true)
await page.mouse.click(300, 400)
await page.waitForTimeout(250)
c.outsideClick = { panelOpen: await panel.getAttribute('data-open'), expanded: await fab.getAttribute('aria-expanded') }

// keyboard: Enter opens, Tab lands inside the panel
await fab.focus()
await page.keyboard.press('Enter'); await waitPanel(true)
c.keyboard = { openAfterEnter: await panel.getAttribute('data-open'), activeAfterEnter: await page.evaluate(() => document.activeElement?.className) }
await page.keyboard.press('Tab'); await page.waitForTimeout(80)
c.keyboard.afterTab = await page.evaluate(() => ({ cls: document.activeElement?.className, inPanel: !!document.activeElement?.closest('#planet-contents-panel') }))
await page.keyboard.press('Escape'); await page.waitForTimeout(250)
c.keyboard.afterEscape = { panelOpen: await panel.getAttribute('data-open'), focusOnFab: await page.evaluate(() => document.activeElement === document.querySelector('.pc-fab')) }

// closed panel must not be tabbable (inert + visibility hidden)
await page.waitForTimeout(350)
c.closedFocusable = await page.evaluate(() => {
  const p = document.getElementById('planet-contents-panel'); const cs = getComputedStyle(p)
  const btn = p.querySelector('.pc-close'); btn.focus()
  return { visibility: cs.visibility, pointerEvents: cs.pointerEvents, inert: p.hasAttribute('inert'), panelButtonFocusable: document.activeElement === btn, activeAfterAttempt: document.activeElement?.className }
})

// mobile contents panel bounds + jump
for (const w of [360, 390, 768]) {
  await page.setViewportSize({ width: w, height: w < 700 ? 800 : 950 })
  await openPlanet()
  await fab.click(); await waitPanel(true); await page.waitForTimeout(120)
  const bounds = await page.evaluate(() => {
    const r = document.getElementById('planet-contents-panel').getBoundingClientRect(); const cw = document.documentElement.clientWidth
    return { left: +r.left.toFixed(1), right: +r.right.toFixed(1), top: +r.top.toFixed(1), bottom: +r.bottom.toFixed(1), clientWidth: cw, within: r.left >= -0.5 && r.right <= cw + 0.5 && r.top >= -0.5 && r.bottom <= window.innerHeight + 0.5, overflow: document.documentElement.scrollWidth - cw }
  })
  await page.screenshot({ path: `${out}/contents-open-${w}.png` })
  await page.locator('section[aria-labelledby="pc-chapters-title"] .pc-item').nth(1).click()
  await page.waitForFunction(() => /Chapter 02/.test(document.querySelector('#edu-ch')?.textContent ?? ''), null, { timeout: 5000 }).catch(() => {})
  await page.waitForTimeout(400)
  const jump = { heading: (await page.locator('#edu-ch').textContent())?.trim().slice(0, 80), panelOpen: await panel.getAttribute('data-open'), hasChapter02: await page.evaluate(() => /Chapter 02/.test(document.querySelector('#edu-ch')?.textContent ?? '')) }
  c[`mobile_${w}`] = { bounds, jump }
}

// ---------- 3. Assessment interactions at 1440 ----------
await page.setViewportSize({ width: 1440, height: 900 })
await openPlanet()
await page.locator('#assessment').scrollIntoViewIfNeeded()
await page.waitForTimeout(300)
await page.screenshot({ path: `${out}/assessment-practice-1440.png` })
const a = report.assessment
a.initial = await page.evaluate(() => ({
  qcards: document.querySelectorAll('#assessment .ns-qcard').length,
  levels: [...document.querySelectorAll('#assessment .ns-level-opt')].map(e => e.textContent.trim()),
  checkedLevel: document.querySelector('#assessment .ns-level-opt input:checked')?.closest('label')?.textContent?.trim(),
  modes: [...document.querySelectorAll('#assessment .ns-mode-opt')].map(e => e.textContent.trim()),
  progress: document.querySelector('#assessment .ns-progress b')?.textContent?.trim(),
  katex: document.querySelectorAll('#assessment .katex').length,
  katexErrors: document.querySelectorAll('#assessment .katex-error').length,
}))
// answer first choice question with option B
const firstChoice = page.locator('#assessment .ns-qcard').filter({ has: page.locator('.ns-options') }).first()
const optCount = await firstChoice.locator('.ns-option').count()
await firstChoice.locator('.ns-option').nth(1).click()
await page.waitForTimeout(250)
a.choice = await page.evaluate(() => {
  const card = [...document.querySelectorAll('#assessment .ns-qcard')].find(el => el.querySelector('.ns-options'))
  const fb = card.querySelector('.ns-feedback')
  return { optionCount: card.querySelectorAll('.ns-option').length, revealed: card.getAttribute('data-revealed'), feedback: fb?.textContent?.trim().slice(0, 120), feedbackOk: fb?.getAttribute('data-ok'), states: [...card.querySelectorAll('.ns-option')].map(el => el.getAttribute('data-state')), progress: document.querySelector('#assessment .ns-progress b')?.textContent?.trim() }
})
await page.screenshot({ path: `${out}/assessment-answered-1440.png` })
// numeric question: invalid then valid
const numericCard = page.locator('#assessment .ns-qcard').filter({ has: page.locator('.ns-input') }).first()
if (await numericCard.count()) {
  const input = numericCard.locator('.ns-input')
  await input.fill('abc')
  await page.waitForTimeout(120)
  const invalid = await input.getAttribute('aria-invalid')
  await input.fill('0')
  await page.waitForTimeout(120)
  const valid = await input.getAttribute('aria-invalid')
  const checkBtn = numericCard.locator('button', { hasText: 'Check answer' })
  if (await checkBtn.count()) await checkBtn.first().click()
  await page.waitForTimeout(250)
  a.numeric = await page.evaluate(() => {
    const card = [...document.querySelectorAll('#assessment .ns-qcard')].find(el => el.querySelector('.ns-input'))
    return { feedback: card?.querySelector('.ns-feedback')?.textContent?.trim().slice(0, 120), revealed: card?.getAttribute('data-revealed'), progress: document.querySelector('#assessment .ns-progress b')?.textContent?.trim() }
  })
  a.numeric.invalidAria = invalid; a.numeric.validAria = valid
  await page.screenshot({ path: `${out}/assessment-numeric-1440.png` })
} else a.numeric = 'no numeric question found on this planet'

// Examination mode
await page.locator('#assessment .ns-mode-opt', { hasText: 'Examination' }).click()
await page.waitForTimeout(350)
a.exam = await page.evaluate(() => ({
  modeChecked: document.querySelector('#assessment .ns-mode-opt input:checked')?.closest('label')?.textContent?.trim(),
  progress: document.querySelector('#assessment .ns-progress b')?.textContent?.trim(),
  feedbackCount: document.querySelectorAll('#assessment .ns-feedback').length,
  revealButtons: [...document.querySelectorAll('#assessment .ns-reveal')].length,
  submitVisible: !!([...document.querySelectorAll('#assessment button')].find(b => /submit examination/i.test(b.textContent || ''))),
  levelNote: document.querySelector('#assessment .ns-level-note')?.textContent?.trim(),
}))
await page.locator('#assessment').scrollIntoViewIfNeeded()
await page.waitForTimeout(250)
await page.screenshot({ path: `${out}/assessment-exam-1440.png` })
const examChoice = page.locator('#assessment .ns-qcard').filter({ has: page.locator('.ns-options') }).first()
await examChoice.locator('.ns-option').nth(0).click()
await page.waitForTimeout(200)
a.examAfterSelect = await page.evaluate(() => ({
  feedbackCount: document.querySelectorAll('#assessment .ns-feedback').length,
  revealedCount: document.querySelectorAll('#assessment .ns-qcard[data-revealed]').length,
  progress: document.querySelector('#assessment .ns-progress b')?.textContent?.trim(),
}))
await page.locator('#assessment button', { hasText: 'Submit examination' }).click()
await page.waitForTimeout(450)
a.examAfterSubmit = await page.evaluate(() => ({
  resultVisible: !!document.querySelector('#assessment .ns-result'),
  resultText: document.querySelector('#assessment .ns-result')?.textContent?.trim().replace(/\s+/g, ' ').slice(0, 180),
  marks: document.querySelectorAll('#assessment .ns-qmark').length,
  feedbackCount: document.querySelectorAll('#assessment .ns-feedback').length,
  revealButtons: document.querySelectorAll('#assessment .ns-reveal').length,
  breakdown: [...document.querySelectorAll('#assessment .ns-breakdown li')].map(e => e.textContent.trim().replace(/\s+/g, ' ')),
}))
await page.locator('#assessment .ns-result').scrollIntoViewIfNeeded().catch(() => {})
await page.waitForTimeout(250)
await page.screenshot({ path: `${out}/assessment-exam-result-1440.png` })
// reset returns to clean state
await page.locator('#assessment button', { hasText: 'Start again' }).click()
await page.waitForTimeout(300)
a.afterReset = await page.evaluate(() => ({ resultVisible: !!document.querySelector('#assessment .ns-result'), progress: document.querySelector('#assessment .ns-progress b')?.textContent?.trim(), feedbackCount: document.querySelectorAll('#assessment .ns-feedback').length }))

// ---------- 4. Checkpoint quiz (only the knn planet carries quiz blocks) ----------
const q = report.quiz
try {
await openPlanet('/galaxy/algorithms/knn')
// The quiz lives in the final chapter, so jump there through Planet Contents.
await page.locator('.pc-fab').click(); await waitPanel(true); await page.waitForTimeout(150)
await page.locator('section[aria-labelledby="pc-chapters-title"] .pc-item').last().click()
await page.waitForTimeout(500)
const quiz = page.locator('.edu-quiz').first()
await quiz.waitFor({ timeout: 8000 })
await quiz.scrollIntoViewIfNeeded()
await page.waitForTimeout(300)
await page.screenshot({ path: `${out}/quiz-1440.png` })
q.before = await page.evaluate(() => ({ questions: document.querySelectorAll('.edu-quiz .ns-quiz-q').length, score: document.querySelector('.edu-quiz .ns-quiz-score')?.textContent?.trim(), katexErrors: document.querySelectorAll('.edu-quiz .katex-error').length }))
const firstQuizQ = page.locator('.edu-quiz .ns-quiz-q').first()
await firstQuizQ.locator('.ns-option-btn').nth(0).click()
await page.waitForTimeout(250)
q.after = await page.evaluate(() => {
  const card = document.querySelector('.edu-quiz .ns-quiz-q')
  const fb = card?.querySelector('.ns-feedback')
  return { answered: card?.getAttribute('data-answered'), feedback: fb?.textContent?.trim().slice(0, 110), feedbackOk: fb?.getAttribute('data-ok'), disabled: [...(card?.querySelectorAll('.ns-option-btn') ?? [])].every(b => b.disabled), score: document.querySelector('.edu-quiz .ns-quiz-score')?.textContent?.trim() }
})
await page.screenshot({ path: `${out}/quiz-answered-1440.png` })

// ---------- 5. KaTeX across planet ----------
await openPlanet()
report.katex = await page.evaluate(() => ({ total: document.querySelectorAll('.katex').length, errors: document.querySelectorAll('.katex-error').length, displayEq: document.querySelectorAll('.edu-eqwrap').length, errorTexts: [...document.querySelectorAll('.katex-error')].slice(0, 3).map(e => e.textContent.slice(0, 80)) }))

// ---------- 6. Light theme screenshots ----------
await page.evaluate(() => window.scrollTo(0, 0))
await page.locator('.ns-tool[aria-label="Switch to light theme"]').first().click()
await page.waitForTimeout(400)
report.light.theme = await page.evaluate(() => document.documentElement.dataset.theme)
await page.locator('.edu-eqwrap').first().scrollIntoViewIfNeeded(); await page.waitForTimeout(250)
await page.screenshot({ path: `${out}/light-reader-1440.png` })
await page.locator('#assessment').scrollIntoViewIfNeeded(); await page.waitForTimeout(300)
await page.screenshot({ path: `${out}/light-assessment-1440.png` })
await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight)); await page.waitForTimeout(450)
report.footer.push(await measureFooter('light-1440'))
await page.screenshot({ path: `${out}/light-footer-1440.png` })
await page.locator('.pc-fab').click(); await page.waitForTimeout(300)
await page.screenshot({ path: `${out}/light-contents-1440.png` })
await page.keyboard.press('Escape')
await page.locator('.ns-tool[aria-label="Switch to dark theme"]').first().click()
await page.waitForTimeout(200)
report.light.backToDark = await page.evaluate(() => document.documentElement.dataset.theme)

// ---------- 7. Reduced motion context ----------
const rmCtx = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })
await rmCtx.addInitScript(() => { try { sessionStorage.setItem('noesitara-splash-seen', '1') } catch {} })
const rm = await rmCtx.newPage()
await rm.goto(base + planet, { waitUntil: 'domcontentloaded' })
await rm.waitForSelector('.edu-main', { timeout: 20000 })
await rm.waitForSelector('#assessment .ns-qcard', { timeout: 20000 })
await rm.waitForTimeout(400)
await rm.locator('.pc-fab').click(); await rm.waitForTimeout(60)
report.reducedMotion = await rm.evaluate(() => {
  const p = document.getElementById('planet-contents-panel'); const cs = getComputedStyle(p)
  return { panelOpen: p.dataset.open, panelTransition: cs.transitionDuration, fabTransition: getComputedStyle(document.querySelector('.pc-fab')).transitionDuration, chevronTransition: getComputedStyle(document.querySelector('.pc-chevron')).transitionDuration, itemTransition: getComputedStyle(document.querySelector('.pc-item')).transitionDuration }
})
const rmBefore = await rm.locator('#edu-ch').textContent()
await rm.locator('section[aria-labelledby="pc-chapters-title"] .pc-item').nth(2).click()
await rm.waitForTimeout(120)
report.reducedMotion.chapterJumpInstant = (await rm.locator('#edu-ch').textContent()) !== rmBefore
await rmCtx.close()
} catch (err) { report.notes.push('interrupted: ' + String(err).slice(0, 300)) }

report.consoleErrors = consoleErrors.slice(0, 10)
report.pageErrors = pageErrors.slice(0, 10)
writeFileSync('scripts/interior_verify_results.json', JSON.stringify(report, null, 2))

// ---------- console summary ----------
const badFooter = report.footer.filter(f => Math.abs(f.logoOffsetFromFooter) > 1 || Math.abs(f.logoOffsetFromViewport) > 1.5 || f.lines.some(l => Math.abs(l.offsetFromFooter) > 1 || Math.abs(l.offsetFromViewport) > 1.5) || f.fabOverlapsFooterContent || f.fabOverlapsAtmosphere || f.endnavOverlapsAtmosphere || !f.logoLoaded || f.footerAfterAssessment === false || f.footerAfterPath === false || f.lastContentIsFooter === false)
console.log('FOOTER:', report.footer.map(f => `${f.label}: logoOffFooter=${f.logoOffsetFromFooter} logoOffView=${f.logoOffsetFromViewport} lines=[${f.lines.map(l => l.offsetFromFooter).join(',')}] fabOverlapFooter=${f.fabOverlapsFooterContent} fabOverlapAtmo=${f.fabOverlapsAtmosphere} endnavOverlapAtmo=${f.endnavOverlapsAtmosphere} logo=${f.logoLoaded}/${f.logoHeight}px afterAssessment=${f.footerAfterAssessment} afterPath=${f.footerAfterPath} gapToEnd=${f.gapToDocumentEnd} last=${f.lastContentIsFooter}`).join('\n        '))
console.log('FOOTER problems:', badFooter.length)
console.log('OVERFLOW:', report.overflow.map(o => `${o.width}:${o.docOverflow}(eqScrollers=${o.eqScrollers},scroll=${o.scrollableScrollers},notScrollable=${o.notScrollable},clipped=${o.clipped})`).join(' '))
console.log('MOBILE:', JSON.stringify(report.mobile))
console.log('CONTENTS legacy:', JSON.stringify(c.legacyNav), 'otherPages:', JSON.stringify(c.otherLearningPages))
console.log('CONTENTS counts:', JSON.stringify(c.counts))
console.log('CONTENTS chapterJump:', JSON.stringify(c.chapterJump))
console.log('CONTENTS activeAfterJump:', JSON.stringify(c.activeAfterJump))
console.log('CONTENTS sectionJump:', JSON.stringify(c.sectionJump))
console.log('CONTENTS escape:', JSON.stringify(c.escape), 'outside:', JSON.stringify(c.outsideClick))
console.log('CONTENTS keyboard:', JSON.stringify(c.keyboard))
console.log('CONTENTS closedFocusable:', JSON.stringify(c.closedFocusable))
console.log('CONTENTS mobile:', JSON.stringify({ m360: c.mobile_360, m390: c.mobile_390, m768: c.mobile_768 }))
console.log('ASSESS initial:', JSON.stringify(a.initial))
console.log('ASSESS choice:', JSON.stringify(a.choice))
console.log('ASSESS numeric:', JSON.stringify(a.numeric))
console.log('ASSESS exam:', JSON.stringify(a.exam))
console.log('ASSESS examAfterSelect:', JSON.stringify(a.examAfterSelect))
console.log('ASSESS examAfterSubmit:', JSON.stringify(a.examAfterSubmit))
console.log('ASSESS afterReset:', JSON.stringify(a.afterReset))
console.log('QUIZ before:', JSON.stringify(q.before))
console.log('QUIZ after:', JSON.stringify(q.after))
console.log('KATEX:', JSON.stringify(report.katex))
console.log('LIGHT:', JSON.stringify(report.light))
console.log('REDUCED:', JSON.stringify(report.reducedMotion))
console.log('CONSOLE errors:', report.consoleErrors.length, '| PAGE errors:', report.pageErrors.length)
if (report.consoleErrors.length) console.log('  ', report.consoleErrors.join('\n   '))
if (report.pageErrors.length) console.log('  ', report.pageErrors.join('\n   '))
await browser.close()

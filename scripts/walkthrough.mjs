import { chromium } from 'playwright'
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'

const base = 'http://127.0.0.1:5173'
// Routes come straight from the registry so the walkthrough can never fall behind the universe
// (the old scripts/routes.json snapshot still listed 97 planets after three were added).
const universe = readFileSync('src/data/universe.ts', 'utf8')
const routes = []
for (const g of universe.matchAll(/\{ id: '([^']+)', n: \d+, title: '([^']+)', short: '([^']+)', color: '[^']+',\s*\n\s*purpose: '([^']+)',\s*\n\s*planets: \[([\s\S]*?)\]\s*\}/g)) {
  for (const p of g[5].matchAll(/P\('([^']+)',\s*(?:'((?:\\.|[^'])*)'|"((?:\\.|[^"])*)"),\s*(?:'((?:\\.|[^'])*)'|"((?:\\.|[^"])*)")(?:,\s*'([^']+)')?\)/g)) {
    routes.push({ gid: g[1], pid: p[1], title: (p[2] ?? p[3]).replace(/\\'/g, "'"), galaxy: g[2], lab: Boolean(p[6]), path: '/galaxy/' + g[1] + '/' + p[1] })
  }
}
mkdirSync('.artifacts', { recursive: true })

const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
const context = await browser.newContext({ viewport: { width: 1440, height: 900 } })
await context.addInitScript(() => { try { sessionStorage.setItem('noesitara-splash-seen', '1') } catch {} })
const page = await context.newPage()
let consoleErrors = [], pageErrors = []
page.on('console', m => { if (m.type() === 'error') consoleErrors.push(m.text().slice(0, 300)) })
page.on('pageerror', e => pageErrors.push(String(e).slice(0, 300)))

const results = []
const t0 = Date.now()
for (const r of routes) {
  consoleErrors = []; pageErrors = []
  const started = Date.now()
  let row = { id: r.pid, gid: r.gid, title: r.title, lab: r.lab, path: r.path, ok: false }
  try {
    await page.goto(base + r.path, { waitUntil: 'domcontentloaded', timeout: 30000 })
    await page.waitForSelector('.pw-shell', { timeout: 45000 })
    await page.waitForSelector('#assessment .ns-qcard', { timeout: 45000 })
    await page.waitForTimeout(80)
    const info = await page.evaluate(() => {
      const q = (s) => document.querySelectorAll(s).length
      const h1 = document.querySelector('.pw-hero h1, .pw-title, h1')?.textContent?.trim() ?? ''
      const levelLabels = [...document.querySelectorAll('#assessment .ns-level-opt')].map(el => el.textContent?.trim() ?? '')
      return {
        h1, qcards: q('#assessment .ns-qcard'), levels: levelLabels, katexErrors: q('.katex-error'),
        katex: q('.katex'), canvases: q('canvas'), refs: q('#resources a, #resources li'),
        overflow: Math.max(0, document.documentElement.scrollWidth - document.documentElement.clientWidth),
        labSections: q('#lab, .lab, [data-lab]'),
      }
    })
    row = { ...row, ...info, ok: info.qcards > 0 && info.katexErrors === 0 && info.h1.length > 0, ms: Date.now() - started }
  } catch (e) {
    row = { ...row, error: String(e).slice(0, 200), ms: Date.now() - started }
  }
  row.consoleErrors = consoleErrors.slice(0, 3); row.pageErrors = pageErrors.slice(0, 3)
  results.push(row)
  if (!row.ok || results.length % 10 === 0) console.log(`${results.length}/${routes.length} ${row.id} ok=${row.ok} q=${row.qcards ?? 0} katexErr=${row.katexErrors ?? '?'} overflow=${row.overflow ?? '?'} ms=${row.ms}${row.error ? ' ERR=' + row.error : ''}`)
}
writeFileSync('scripts/walkthrough_results.json', JSON.stringify(results, null, 2))
const failed = results.filter(r => !r.ok)
console.log(`DONE ${results.length} planets in ${((Date.now() - t0) / 1000).toFixed(1)}s | ok ${results.length - failed.length} | failed ${failed.length}`)
if (failed.length) console.log('FAILED: ' + failed.map(f => `${f.id}(${f.error ?? 'check'})`).join(', '))
console.log('katex errors total:', results.reduce((s, r) => s + (r.katexErrors ?? 0), 0), '| planets with console errors:', results.filter(r => r.consoleErrors?.length).length, '| with page errors:', results.filter(r => r.pageErrors?.length).length)
console.log('levels seen:', [...new Set(results.flatMap(r => r.levels ?? []))].join(' | '))
console.log('max overflow:', Math.max(...results.map(r => r.overflow ?? 0)), 'planets with overflow:', results.filter(r => (r.overflow ?? 0) > 0).map(r => r.id).slice(0, 10).join(', '))

// Responsive checks
const widths = [360, 390, 768, 1024, 1440]
const responsive = []
for (const w of widths) {
  await page.setViewportSize({ width: w, height: w < 700 ? 800 : 950 })
  for (const [name, url] of [['landing', '/'], ['assessment', '/galaxy/mathematics/probability']]) {
    await page.goto(base + url, { waitUntil: 'domcontentloaded' })
    if (name === 'assessment') { await page.waitForSelector('#assessment .ns-qcard', { timeout: 20000 }); await page.locator('#assessment').scrollIntoViewIfNeeded() } else await page.waitForTimeout(700)
    await page.waitForTimeout(350)
    const m = await page.evaluate(() => ({ overflow: Math.max(0, document.documentElement.scrollWidth - document.documentElement.clientWidth), nav: document.querySelector('.ns-nav')?.getBoundingClientRect().height ?? 0, levels: document.querySelectorAll('#assessment .ns-level-opt').length }))
    responsive.push({ width: w, page: name, ...m })
    await page.screenshot({ path: `.artifacts/resp-${name}-${w}.png`, fullPage: false })
  }
}
console.log('RESPONSIVE ' + JSON.stringify(responsive))
writeFileSync('scripts/responsive_results.json', JSON.stringify(responsive, null, 2))
await browser.close()

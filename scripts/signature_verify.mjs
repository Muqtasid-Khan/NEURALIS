// Visual + route verification for the planet animation signatures.
// Usage: node scripts/signature_verify.mjs [baseUrl]
import { chromium } from 'playwright'
import fs from 'node:fs'
import path from 'node:path'

const BASE = process.argv[2] ?? process.env.BASE ?? 'http://127.0.0.1:4175'
const SWEEP_ONLY = process.env.SWEEP_ONLY === '1'
const OUT = path.resolve('.artifacts/signatures')
fs.mkdirSync(OUT, { recursive: true })

// Parse the registry straight from source so the sweep always matches the 100 registered planets.
const src = fs.readFileSync('src/data/universe.ts', 'utf8')
const rows = []
let galaxy = ''
for (const line of src.split(/\r?\n/)) {
  const gm = line.match(/\{ id: '([a-z-]+)', n: (\d+)/)
  if (gm) galaxy = gm[1]
  const re = /P\('([a-z0-9-]+)',\s*(?:'([^']+)'|"([^"]+)")/g
  let m
  while ((m = re.exec(line))) rows.push({ galaxy, id: m[1], title: m[2] ?? m[3] })
}
const galaxies = [...new Set(rows.map(r => r.galaxy))]
console.log('registry:', galaxies.length, 'galaxies,', rows.length, 'planets')

const SHOTS = [
  ['algorithms', 'knn'], ['algorithms', 'naive-bayes'], ['algorithms', 'face-detection'], ['algorithms', 'decision-trees'], ['algorithms', 'k-means'], ['algorithms', 'pca'],
  ['artifacts', 'dactylovox'], ['artifacts', 'text-classifier'], ['artifacts', 'churn'], ['artifacts', 'face-demo'],
  ['mathematics', 'optimization'], ['mathematics', 'linear-algebra'], ['mathematics', 'bayes'], ['mathematics', 'regularization'], ['mathematics', 'distance'],
  ['data-science', 'outliers'], ['data-science', 'scraping'], ['data-science', 'missing-values'],
  ['visualization', 'neural-net'], ['visualization', 'geometry-lab'], ['visualization', 'viz-2d'], ['visualization', 'plot-gallery'],
  ['simulation', 'validation-sim'], ['simulation', 'overfitting-sim'],
  ['what-if', 'playground'], ['what-if', 'sensitivity'],
  ['applications', 'healthcare'], ['applications', 'finance'], ['applications', 'image-recognition'],
  ['python', 'python-lab'], ['python', 'python-basics'], ['python', 'pandas'], ['python', 'sklearn'],
  ['assessment', 'mcq'], ['assessment', 'viva'], ['assessment', 'progress'],
]

const browser = await chromium.launch({
  channel: 'chrome', headless: true,
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'],
})
const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 })
await context.addInitScript(() => { try { sessionStorage.setItem('noesitara-splash-seen', '1') } catch { /* ignore */ } })
const page = await context.newPage()
let errors = []
page.on('pageerror', e => errors.push('pageerror: ' + String(e).slice(0, 200)))
page.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text().slice(0, 200)) })

const report = { base: BASE, galaxies: [], shots: [], routes: [], errors: [], failures: [] }
const shot = async (name, selector, settle = 2200) => {
  await page.waitForSelector(selector, { timeout: 30000 })
  await page.waitForTimeout(settle)
  const file = path.join(OUT, name + '.png')
  await page.screenshot({ path: file })
  return file
}

// 1. Galaxy orbit views — every planet's signature is visible around its orbit.
for (const g of (SWEEP_ONLY ? [] : galaxies)) {
  errors = []
  try {
    await page.goto(`${BASE}/galaxy/${g}`, { waitUntil: 'domcontentloaded', timeout: 45000 })
    await shot('galaxy-' + g, '.stage canvas', 3200)
    report.galaxies.push({ galaxy: g, ok: true, errors: [...errors] })
  } catch (e) { report.galaxies.push({ galaxy: g, ok: false, error: String(e).slice(0, 200) }); report.failures.push('galaxy ' + g) }
}

// 2. Representative planet hero views.
for (const [g, id] of (SWEEP_ONLY ? [] : SHOTS)) {
  errors = []
  try {
    await page.goto(`${BASE}/galaxy/${g}/${id}`, { waitUntil: 'domcontentloaded', timeout: 45000 })
    const file = await shot('planet-' + id, '.pw-planet-canvas canvas', 2400)
    const box = await page.locator('.pw-planet-canvas canvas').boundingBox()
    report.shots.push({ galaxy: g, id, file: path.relative(process.cwd(), file), canvas: box ? { w: Math.round(box.width), h: Math.round(box.height) } : null, errors: [...errors] })
  } catch (e) { report.shots.push({ galaxy: g, id, ok: false, error: String(e).slice(0, 200) }); report.failures.push('shot ' + id) }
}

// 3. Full route sweep — every planet renders its hero without runtime errors.
for (const r of rows) {
  errors = []
  try {
    await page.goto(`${BASE}/galaxy/${r.galaxy}/${r.id}`, { waitUntil: 'domcontentloaded', timeout: 45000 })
    await page.waitForSelector('.pw-planet-canvas canvas', { timeout: 25000, state: 'attached' })
    await page.waitForTimeout(350)
    const caption = await page.locator('.pw-planet-caption').first().textContent().catch(() => '')
    report.routes.push({ id: r.id, galaxy: r.galaxy, ok: true, caption: (caption ?? '').trim(), errors: [...errors] })
  } catch (e) { report.routes.push({ id: r.id, galaxy: r.galaxy, ok: false, error: String(e).slice(0, 160) }); report.failures.push('route ' + r.id) }
  if (report.routes.length % 20 === 0) console.log('routes checked:', report.routes.length, '/', rows.length)
}

// 4. Reduced motion still renders a static, error-free signature.
errors = []
try {
  const ctx2 = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, reducedMotion: 'reduce', hasTouch: true, isMobile: true })
  await ctx2.addInitScript(() => { try { sessionStorage.setItem('noesitara-splash-seen', '1') } catch { /* ignore */ } })
  const p2 = await ctx2.newPage()
  const errs2 = []
  p2.on('pageerror', e => errs2.push(String(e).slice(0, 200)))
  await p2.goto(`${BASE}/galaxy/algorithms/knn`, { waitUntil: 'domcontentloaded', timeout: 45000 })
  await p2.waitForSelector('.pw-planet-canvas canvas', { timeout: 30000 })
  await p2.waitForTimeout(1800)
  await p2.screenshot({ path: path.join(OUT, 'mobile-reduced-knn.png') })
  report.mobileReduced = { ok: errs2.length === 0, errors: errs2 }
  await ctx2.close()
} catch (e) { report.mobileReduced = { ok: false, error: String(e).slice(0, 200) }; report.failures.push('mobile reduced') }

report.errors = report.errors
const okRoutes = report.routes.filter(r => r.ok).length
const okShots = report.shots.filter(s => !s.error).length
const okGalaxies = report.galaxies.filter(g => g.ok).length
report.summary = { galaxies: `${okGalaxies}/${galaxies.length}`, shots: `${okShots}/${SHOTS.length}`, routes: `${okRoutes}/${rows.length}`, routeErrors: report.routes.filter(r => r.errors?.length).length, failures: report.failures }
fs.writeFileSync(path.join(OUT, 'results.json'), JSON.stringify(report, null, 1))
console.log(JSON.stringify(report.summary, null, 1))
if (report.failures.length) console.log('failures:', report.failures.join(', '))
const errRoutes = report.routes.filter(r => r.errors?.length)
if (errRoutes.length) console.log('routes with console errors:', JSON.stringify(errRoutes.slice(0, 5), null, 1))
await browser.close()

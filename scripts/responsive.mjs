import { chromium } from 'playwright'
import { writeFileSync } from 'node:fs'

const base = 'http://127.0.0.1:5173'
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
const widths = [360, 390, 768, 1024, 1440]
const responsive = []
for (const w of widths) {
  const context = await browser.newContext({ viewport: { width: w, height: w < 700 ? 800 : 950 } })
  await context.addInitScript(() => { try { sessionStorage.setItem('noesitara-splash-seen', '1') } catch {} })
  for (const [name, url] of [['landing', '/'], ['assessment', '/#/galaxy/mathematics/probability']]) {
    const page = await context.newPage()
    try {
      await page.goto(base + url, { waitUntil: 'domcontentloaded', timeout: 30000 })
      if (name === 'assessment') {
        await page.waitForSelector('#assessment .ns-qcard', { state: 'attached', timeout: 30000 })
        await page.locator('#assessment').scrollIntoViewIfNeeded()
      } else await page.waitForTimeout(700)
      await page.waitForTimeout(450)
      const m = await page.evaluate(() => {
        const q = (s) => document.querySelectorAll(s).length
        const de = document.documentElement
        return {
          overflow: Math.max(0, de.scrollWidth - de.clientWidth),
          bodyOverflow: Math.max(0, document.body.scrollWidth - window.innerWidth),
          navH: Math.round(document.querySelector('.ns-nav')?.getBoundingClientRect().height ?? 0),
          levels: q('#assessment .ns-level-opt'), qcards: q('#assessment .ns-qcard'),
          wide: [...document.querySelectorAll('.edu-table, .katex-display, .ns-qcard, .ns-assess')].filter(el => el.getBoundingClientRect().right > window.innerWidth + 1).length,
          url: location.hash, h1: document.querySelector('h1')?.textContent?.trim().slice(0, 50) ?? '',
        }
      })
      responsive.push({ width: w, page: name, ...m })
      await page.screenshot({ path: `.artifacts/resp-${name}-${w}.png` })
      console.log(w, name, JSON.stringify(m))
    } catch (e) {
      console.log(w, name, 'ERROR', String(e).slice(0, 160), 'url=', page.url())
      await page.screenshot({ path: `.artifacts/resp-${name}-${w}-error.png` }).catch(() => {})
      responsive.push({ width: w, page: name, error: String(e).slice(0, 200) })
    }
    await page.close()
  }
  await context.close()
}
writeFileSync('scripts/responsive_results.json', JSON.stringify(responsive, null, 2))
await browser.close()

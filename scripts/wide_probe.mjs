import { chromium } from 'playwright'
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'] })
for (const w of [360, 1024]) {
  const context = await browser.newContext({ viewport: { width: w, height: 800 } })
  await context.addInitScript(() => { try { sessionStorage.setItem('noesitara-splash-seen', '1') } catch {} })
  const page = await context.newPage()
  await page.goto('http://127.0.0.1:5173/#/galaxy/mathematics/probability', { waitUntil: 'domcontentloaded' })
  await page.waitForSelector('#assessment .ns-qcard', { state: 'attached', timeout: 30000 })
  await page.waitForTimeout(500)
  console.log(w, JSON.stringify(await page.evaluate(() => [...document.querySelectorAll('.edu-table, .katex-display, .ns-qcard, .ns-assess')].filter(el => el.getBoundingClientRect().right > window.innerWidth + 1).map(el => ({ cls: el.className.slice(0, 40), right: Math.round(el.getBoundingClientRect().right), parent: el.parentElement?.className?.slice(0, 40), povx: el.parentElement ? getComputedStyle(el.parentElement).overflowX : '' })))))
  await context.close()
}
await browser.close()

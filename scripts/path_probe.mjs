import { chromium } from 'playwright'
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'] })
const context = await browser.newContext({ viewport: { width: 360, height: 800 } })
await context.addInitScript(() => { try { sessionStorage.setItem('noesitara-splash-seen', '1') } catch {} })
const page = await context.newPage()
await page.goto('http://127.0.0.1:5173/#/galaxy/mathematics/probability', { waitUntil: 'domcontentloaded' })
await page.waitForSelector('#assessment .ns-qcard', { state: 'attached', timeout: 30000 })
await page.waitForTimeout(500)
console.log(JSON.stringify(await page.evaluate(() => {
  const g = document.querySelector('.pw-path-grid'), c = document.querySelector('.pw-path-card'), b = document.querySelector('.pw-path-bottom'), p = document.querySelector('#pathway .pw-content, #pathway')
  const info = (el) => el ? { rect: [Math.round(el.getBoundingClientRect().left), Math.round(el.getBoundingClientRect().width)], cols: getComputedStyle(el).gridTemplateColumns, display: getComputedStyle(el).display, ovx: getComputedStyle(el).overflowX } : null
  return { g: info(g), c: info(c), b: info(b), parent: info(g?.parentElement), section: info(document.querySelector('#pathway')), children: g ? g.children.length : 0, cardCols: c ? getComputedStyle(c).gridColumn : '', sheet: [...document.styleSheets].length }
}), null, 1))
await browser.close()

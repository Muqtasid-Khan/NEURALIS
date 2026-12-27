import { chromium } from 'playwright'
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'] })
const context = await browser.newContext({ viewport: { width: 360, height: 800 } })
await context.addInitScript(() => { try { sessionStorage.setItem('noesitara-splash-seen', '1') } catch {} })
const page = await context.newPage()
await page.goto('http://127.0.0.1:5173/#/galaxy/mathematics/probability', { waitUntil: 'domcontentloaded' })
await page.waitForSelector('#assessment .ns-qcard', { state: 'attached', timeout: 30000 })
await page.waitForTimeout(600)
const out = await page.evaluate(() => {
  const vw = window.innerWidth
  const desc = (el) => el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + '.' + String(el.className || '').split(/\s+/).filter(Boolean).slice(0, 2).join('.')
  const clipped = (el) => { for (let x = el.parentElement; x && x !== document.body; x = x.parentElement) { const cs = getComputedStyle(x); if (['auto','scroll','hidden','clip'].includes(cs.overflowX)) return true } return false }
  const out = []
  for (const el of document.querySelectorAll('body *')) {
    const r = el.getBoundingClientRect()
    if (r.width === 0 || r.height === 0 || r.right <= vw + 1) continue
    if (clipped(el)) continue
    const pr = el.parentElement?.getBoundingClientRect()
    if (!pr || pr.right <= vw + 1) out.push({ el: desc(el), right: Math.round(r.right), left: Math.round(r.left), w: Math.round(r.width), text: (el.textContent || '').trim().slice(0, 60), path: (() => { let p = [], x = el.parentElement; while (x && p.length < 5) { p.push(desc(x)); x = x.parentElement } return p.join(' < ') })() })
  }
  return { docSW: document.documentElement.scrollWidth, bodySW: document.body.scrollWidth, vw, out: out.slice(0, 30) }
})
console.log(JSON.stringify(out, null, 1))
await browser.close()

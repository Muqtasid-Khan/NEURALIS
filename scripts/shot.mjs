import { chromium } from 'playwright'
const [url, out, w='1440', h='1000', full='0'] = process.argv.slice(2)
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'] })
const page = await browser.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: 1 })
await page.goto(url, { waitUntil: 'networkidle', timeout: 60000 }).catch(()=>{})
await page.waitForTimeout(2500)
await page.screenshot({ path: out, fullPage: full === '1' })
await browser.close()

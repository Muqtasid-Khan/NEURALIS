import { chromium } from 'playwright'
const browser = await chromium.launch({ channel: 'chrome', headless: true })
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } })
await page.goto('http://127.0.0.1:5173/#/galaxy/algorithms/logistic-regression', { waitUntil: 'domcontentloaded' })
await page.waitForTimeout(1500)
await page.getByRole('heading', { name: 'Assessment', exact: true }).scrollIntoViewIfNeeded()
await page.waitForTimeout(600)
await page.screenshot({ path: '.artifacts/before-assessment.png' })
const quiz = page.locator('.edu-quiz').first()
if (await quiz.count()) { await quiz.scrollIntoViewIfNeeded(); await page.waitForTimeout(400); await page.screenshot({ path: '.artifacts/before-quiz.png' }) }
await browser.close()

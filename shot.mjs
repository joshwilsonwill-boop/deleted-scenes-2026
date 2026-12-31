// Screenshot + interaction check against local preview. Run: node shot.mjs
import { chromium } from 'playwright-core'
import os from 'node:os'
const exe = os.homedir() + '/.cache/ms-playwright/chromium-1259/chrome-linux64/chrome'
const browser = await chromium.launch({ executablePath: exe, args: ['--no-sandbox'] })
const page = await browser.newPage({ viewport: { width: 1280, height: 1700 } })
await page.goto('http://127.0.0.1:4173/', { waitUntil: 'networkidle' })
await page.waitForTimeout(2500)
await page.getByRole('button', { name: /Restore deleted scenes/i }).click()
await page.waitForTimeout(1800)
const counter = await page.locator('text=/Your edit keeps/').first().textContent()
console.log('counter after restore:', counter)
await page.screenshot({ path: 'screenshots/react-desktop.png' })
await page.close()
const mob = await browser.newPage({ viewport: { width: 390, height: 1500 } })
await mob.goto('http://127.0.0.1:4173/', { waitUntil: 'networkidle' })
await mob.waitForTimeout(6000)
await mob.screenshot({ path: 'screenshots/react-mobile.png' })
await browser.close()
console.log('shots done')

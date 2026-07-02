// Composition checker: renders each camera shot mid-way, saves a frame.
// Usage: node scripts/storyboard.mjs out/ [env] [jerseyIndex] [seekFraction]
import { chromium } from 'playwright-core'
import fs from 'node:fs'

const out = process.argv[2] || 'storyboard'
const env = process.argv[3] || 'studio'
const jersey = Number(process.argv[4] || 0)
const frac = Number(process.argv[5] || 0.45)
fs.mkdirSync(out, { recursive: true })

const DURS = [26, 15, 13, 13, 14, 20, 16, 15, 24, 11]

const browser = await chromium.launch({
  executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome',
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox']
})
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
page.on('pageerror', (e) => console.log('[pageerror]', e.message))
await page.goto('http://localhost:5173', { waitUntil: 'domcontentloaded' })
await page.waitForTimeout(8000)
await page.evaluate((args) => {
  window.__setState({ env: args.env, jersey: args.jersey, hud: false })
}, { env, jersey })
await page.waitForTimeout(1500)

for (let i = 0; i < DURS.length; i++) {
  await page.evaluate((args) => {
    window.__setShot(args.i)
    window.__seekCam(args.t)
    window.__seekAnim(20 + args.t)
  }, { i, t: DURS[i] * frac })
  await page.waitForTimeout(2600) // a couple of slow frames to settle effects
  await page.screenshot({ path: `${out}/shot-${String(i + 1).padStart(2, '0')}.png` })
  console.log('saved shot', i + 1)
}
await browser.close()

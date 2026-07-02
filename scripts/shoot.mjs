// Dev screenshot tool: boots the app in headless Chromium, presses keys, saves frames.
// Usage: node scripts/shoot.mjs [outDir] [keySeq like "c,c,5" ] [waitMs]
import { chromium } from 'playwright-core'
import fs from 'node:fs'

const out = process.argv[2] || 'shots'
const keys = (process.argv[3] || '').split(',').filter(Boolean)
const settle = Number(process.argv[4] || 3500)

fs.mkdirSync(out, { recursive: true })

const exe = fs.existsSync('/opt/pw-browsers/chromium-1194/chrome-linux/chrome')
  ? '/opt/pw-browsers/chromium-1194/chrome-linux/chrome'
  : '/opt/pw-browsers/chromium'

const browser = await chromium.launch({
  executablePath: exe,
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox']
})
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
page.on('console', (m) => {
  if (m.type() === 'error' || m.type() === 'warning') console.log('[console]', m.type(), m.text().slice(0, 300))
})
page.on('pageerror', (e) => console.log('[pageerror]', e.message))

const query = process.env.SHOOT_QUERY || ''
await page.goto('http://localhost:5173' + query, { waitUntil: 'domcontentloaded' })
await page.waitForTimeout(settle)
await page.screenshot({ path: `${out}/00-initial.png` })
console.log('saved 00-initial.png')

let i = 1
for (const k of keys) {
  await page.keyboard.press(k)
  await page.waitForTimeout(2600)
  const name = `${String(i).padStart(2, '0')}-key-${k}.png`
  await page.screenshot({ path: `${out}/${name}` })
  console.log('saved', name)
  i++
}
await browser.close()

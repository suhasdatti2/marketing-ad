import { createCanvas, canvasTexture, speckle, verticalRibs, panelShade, blockText } from '../textures/canvasUtils.js'
import { ATLAS, TEX_SIZE, rectOf } from './atlas.js'
import { threeBars, swoosh, star, crestAFA, crestFPF, crestRFEF } from './brandMarks.js'

const HEAVY = '"Archivo Black", "Arial Black", Impact, sans-serif'
const NUM_FONT = '"Oswald", "Arial Narrow", Impact, sans-serif'

// ---------- shared helpers ----------

function paintCollar(ctx, painter) {
  const r = rectOf('collar')
  painter(ctx, r)
  // ribbed knit look
  ctx.save()
  ctx.globalAlpha = 0.16
  ctx.fillStyle = '#000'
  for (let x = r.x; x < r.x + r.w; x += 7) ctx.fillRect(x, r.y, 2, r.h)
  ctx.restore()
  panelShade(ctx, r.x, r.y, r.w, r.h, { alpha: 0.3, size: 0.25 })
}

function paintSleeves(ctx, painter) {
  for (const key of ['sleeveL', 'sleeveR']) {
    const r = rectOf(key)
    painter(ctx, r, key)
    speckle(ctx, r.x, r.y, r.w, r.h, { alpha: 0.035, seed: key === 'sleeveL' ? 11 : 13 })
    panelShade(ctx, r.x, r.y, r.w, r.h, { alpha: 0.18 })
  }
}

// three stripes running along the sleeve length, centered on the sleeve top.
// Sleeve UV: x = around circumference (top of arm = horizontal center), y = along arm.
function sleeveTopStripes(ctx, r, color, stripeW = 0.055, gap = 0.045) {
  const cx = r.x + r.w / 2
  const unit = r.w
  ctx.fillStyle = color
  for (let i = -1; i <= 1; i++) {
    const off = i * (stripeW + gap) * unit
    ctx.fillRect(cx + off - (stripeW * unit) / 2, r.y, stripeW * unit, r.h)
  }
}

function cuff(ctx, r, colors) {
  // cuff band at canvas bottom of sleeve region (v0 edge = cuff)
  const total = r.h * 0.16
  let y = r.y + r.h - total
  const weights = colors.map((c) => c[1])
  const sum = weights.reduce((a, b) => a + b, 0)
  for (const [color, wgt] of colors) {
    const h = (wgt / sum) * total
    ctx.fillStyle = color
    ctx.fillRect(r.x, y, r.w, h)
    y += h
  }
}

function backNameNumber(ctx, r, { name, number, color, stroke }) {
  blockText(ctx, name, r.x + r.w / 2, r.y + r.h * 0.16, {
    size: r.h * 0.062, color, font: NUM_FONT, weight: 700, spacing: 0.35
  })
  ctx.save()
  ctx.font = `700 ${r.h * 0.42}px ${NUM_FONT}`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  if (stroke) {
    ctx.strokeStyle = stroke
    ctx.lineWidth = r.h * 0.012
    ctx.strokeText(number, r.x + r.w / 2, r.y + r.h * 0.46)
  }
  ctx.fillStyle = color
  ctx.fillText(number, r.x + r.w / 2, r.y + r.h * 0.46)
  ctx.restore()
}

// shoulder taping: 3 short stripes at the top corners of a panel
function shoulderStripes(ctx, r, color) {
  ctx.save()
  ctx.fillStyle = color
  const sw = r.w * 0.017
  const gap = r.w * 0.016
  for (const side of [-1, 1]) {
    const baseX = r.x + r.w / 2 + side * r.w * 0.36
    ctx.save()
    ctx.translate(baseX, r.y)
    ctx.rotate(side * 1.12) // slope down the shoulder toward sleeve
    for (let i = -1; i <= 1; i++) {
      ctx.fillRect(i * (sw + gap) - sw / 2, -r.h * 0.02, sw, r.h * 0.14)
    }
    ctx.restore()
  }
  ctx.restore()
}

// ---------- ARGENTINA ----------

const SKY = '#8ec8ea'
const SKY_DEEP = '#79b9e2'

function paintArgentina(ctx, S) {
  const stripes = (r, mirror = false) => {
    // vertical sky/white stripes — center stripe sky, symmetric
    ctx.fillStyle = '#f4f6f5'
    ctx.fillRect(r.x - 8, r.y - 8, r.w + 16, r.h + 16)
    const stripeW = r.w * 0.155
    const grad = ctx.createLinearGradient(0, r.y, 0, r.y + r.h)
    grad.addColorStop(0, SKY)
    grad.addColorStop(1, SKY_DEEP)
    ctx.fillStyle = grad
    // center + two flanking + edge slivers
    for (const c of [0, -0.31, 0.31]) {
      ctx.fillRect(r.x + r.w * (0.5 + c) - stripeW / 2, r.y - 8, stripeW, r.h + 16)
    }
    for (const c of [-0.62, 0.62]) {
      ctx.fillRect(r.x + r.w * (0.5 + c) - stripeW / 2, r.y - 8, stripeW, r.h + 16)
    }
    // faint gold pinstripes
    ctx.save()
    ctx.globalAlpha = 0.16
    ctx.fillStyle = '#d8c27a'
    for (let px = r.x + 14; px < r.x + r.w; px += r.w * 0.0517) ctx.fillRect(px, r.y, 2.4, r.h)
    ctx.restore()
    verticalRibs(ctx, r.x, r.y, r.w, r.h, { spacing: 17, alphaDark: 0.028, alphaLight: 0.03 })
  }

  // FRONT
  {
    const r = rectOf('front')
    stripes(r)
    shoulderStripes(ctx, r, '#101014')
    // chest text
    blockText(ctx, 'ARGENTINA', r.x + r.w / 2, r.y + r.h * 0.415, {
      size: r.h * 0.085, color: '#0d0d10', font: HEAVY, spacing: 0.02
    })
    // crest — wearer's left chest (u ~ 0.66 of panel)
    crestAFA(ctx, r.x + r.w * 0.655, r.y + r.h * 0.205, r.h * 0.085)
    for (const [i, sx] of [[-1, -0.055], [0, 0], [1, 0.055]].entries()) {
      star(ctx, r.x + r.w * (0.655 + sx[1]), r.y + r.h * (i === 1 ? 0.115 : 0.13), r.h * 0.014, '#c9a227')
    }
    // three-bar mark — wearer's right chest
    threeBars(ctx, r.x + r.w * 0.345, r.y + r.h * 0.235, r.h * 0.075, '#101014')
    speckle(ctx, r.x, r.y, r.w, r.h, { alpha: 0.03, seed: 3 })
    panelShade(ctx, r.x, r.y, r.w, r.h, { alpha: 0.15 })
  }
  // BACK
  {
    const r = rectOf('back')
    stripes(r, true)
    shoulderStripes(ctx, r, '#101014')
    backNameNumber(ctx, r, { name: 'ARGENTINA', number: '10', color: '#0d0d10', stroke: '#c9a227' })
    speckle(ctx, r.x, r.y, r.w, r.h, { alpha: 0.03, seed: 5 })
    panelShade(ctx, r.x, r.y, r.w, r.h, { alpha: 0.15 })
  }
  paintSleeves(ctx, (c, r) => {
    c.fillStyle = '#f4f6f5'
    c.fillRect(r.x - 6, r.y - 6, r.w + 12, r.h + 12)
    verticalRibs(c, r.x, r.y, r.w, r.h, { spacing: 15, alphaDark: 0.03, alphaLight: 0.03 })
    sleeveTopStripes(c, r, '#101014')
    cuff(c, r, [['#101014', 1]])
  })
  paintCollar(ctx, (c, r) => {
    c.fillStyle = '#131316'
    c.fillRect(r.x - 6, r.y - 6, r.w + 12, r.h + 12)
    c.fillStyle = '#f4f6f5'
    c.fillRect(r.x, r.y, r.w, r.h * 0.1)
  })
}

// ---------- PORTUGAL ----------

const POR_RED = '#a41320'
const POR_RED_HI = '#bb1a28'
const POR_GREEN = '#0d5c30'

function paintPortugal(ctx, S) {
  const base = (r) => {
    const grad = ctx.createLinearGradient(0, r.y, 0, r.y + r.h)
    grad.addColorStop(0, POR_RED_HI)
    grad.addColorStop(1, POR_RED)
    ctx.fillStyle = grad
    ctx.fillRect(r.x - 8, r.y - 8, r.w + 16, r.h + 16)
    // tonal self-stripes
    ctx.save()
    ctx.globalAlpha = 0.1
    ctx.fillStyle = '#5e0a12'
    for (let px = r.x + 8; px < r.x + r.w; px += r.w * 0.043) ctx.fillRect(px, r.y - 8, 5, r.h + 16)
    ctx.globalAlpha = 0.08
    ctx.fillStyle = '#e46a72'
    for (let px = r.x + 15; px < r.x + r.w; px += r.w * 0.043) ctx.fillRect(px, r.y - 8, 2, r.h + 16)
    ctx.restore()
  }
  // FRONT
  {
    const r = rectOf('front')
    base(r)
    blockText(ctx, 'PORTUGAL', r.x + r.w / 2, r.y + r.h * 0.415, {
      size: r.h * 0.088, color: '#f5f2ec', font: HEAVY, spacing: 0.02
    })
    crestFPF(ctx, r.x + r.w * 0.655, r.y + r.h * 0.19, r.h * 0.088)
    swoosh(ctx, r.x + r.w * 0.345, r.y + r.h * 0.21, r.h * 0.115, '#f5f2ec')
    speckle(ctx, r.x, r.y, r.w, r.h, { alpha: 0.04, seed: 21, dark: '#400008' })
    panelShade(ctx, r.x, r.y, r.w, r.h, { alpha: 0.2 })
  }
  // BACK
  {
    const r = rectOf('back')
    base(r)
    backNameNumber(ctx, r, { name: 'PORTUGAL', number: '10', color: '#f5f2ec', stroke: '#0d5c30' })
    speckle(ctx, r.x, r.y, r.w, r.h, { alpha: 0.04, seed: 23, dark: '#400008' })
    panelShade(ctx, r.x, r.y, r.w, r.h, { alpha: 0.2 })
  }
  paintSleeves(ctx, (c, r) => {
    base(r)
    cuff(c, r, [[POR_GREEN, 1]])
  })
  paintCollar(ctx, (c, r) => {
    c.fillStyle = POR_GREEN
    c.fillRect(r.x - 6, r.y - 6, r.w + 12, r.h + 12)
    // small red notch at center front of the collar
    c.fillStyle = POR_RED
    c.fillRect(r.x + r.w * 0.485, r.y + r.h * 0.45, r.w * 0.03, r.h * 0.55)
  })
}

// ---------- SPAIN ----------

const ESP_RED = '#c31527'
const ESP_RED_HI = '#d51e2e'
const ESP_YELLOW = '#f2b705'
const ESP_NAVY = '#1a2456'

function paintSpain(ctx, S) {
  const base = (r) => {
    const grad = ctx.createLinearGradient(0, r.y, 0, r.y + r.h)
    grad.addColorStop(0, ESP_RED_HI)
    grad.addColorStop(1, ESP_RED)
    ctx.fillStyle = grad
    ctx.fillRect(r.x - 8, r.y - 8, r.w + 16, r.h + 16)
    ctx.save()
    ctx.globalAlpha = 0.07
    ctx.fillStyle = '#6d0a14'
    for (let px = r.x + 10; px < r.x + r.w; px += 21) ctx.fillRect(px, r.y - 8, 3, r.h + 16)
    ctx.restore()
  }
  // FRONT
  {
    const r = rectOf('front')
    base(r)
    shoulderStripes(ctx, r, ESP_YELLOW)
    blockText(ctx, 'SPAIN', r.x + r.w / 2, r.y + r.h * 0.415, {
      size: r.h * 0.092, color: ESP_YELLOW, font: HEAVY, spacing: 0.06
    })
    crestRFEF(ctx, r.x + r.w * 0.655, r.y + r.h * 0.21, r.h * 0.082)
    star(ctx, r.x + r.w * 0.655, r.y + r.h * 0.1, r.h * 0.016, ESP_YELLOW)
    threeBars(ctx, r.x + r.w * 0.345, r.y + r.h * 0.23, r.h * 0.07, ESP_YELLOW)
    blockText(ctx, 'adidas', r.x + r.w * 0.345, r.y + r.h * 0.262, {
      size: r.h * 0.028, color: ESP_YELLOW, font: HEAVY, weight: 700, spacing: 0
    })
    speckle(ctx, r.x, r.y, r.w, r.h, { alpha: 0.04, seed: 31, dark: '#500810' })
    panelShade(ctx, r.x, r.y, r.w, r.h, { alpha: 0.2 })
  }
  // BACK
  {
    const r = rectOf('back')
    base(r)
    shoulderStripes(ctx, r, ESP_YELLOW)
    backNameNumber(ctx, r, { name: 'SPAIN', number: '10', color: ESP_YELLOW, stroke: ESP_NAVY })
    speckle(ctx, r.x, r.y, r.w, r.h, { alpha: 0.04, seed: 33, dark: '#500810' })
    panelShade(ctx, r.x, r.y, r.w, r.h, { alpha: 0.2 })
  }
  paintSleeves(ctx, (c, r) => {
    base(r)
    sleeveTopStripes(c, r, ESP_YELLOW)
    cuff(c, r, [[ESP_NAVY, 1.2], [ESP_YELLOW, 1], [ESP_RED, 0.8], [ESP_NAVY, 1.2]])
  })
  paintCollar(ctx, (c, r) => {
    c.fillStyle = ESP_NAVY
    c.fillRect(r.x - 6, r.y - 6, r.w + 12, r.h + 12)
    c.fillStyle = ESP_YELLOW
    c.fillRect(r.x, r.y + r.h * 0.28, r.w, r.h * 0.44)
    c.fillStyle = ESP_RED
    c.fillRect(r.x, r.y + r.h * 0.46, r.w, r.h * 0.1)
  })
}

// ---------- design registry ----------

export const DESIGNS = [
  {
    id: 'argentina',
    label: 'ARGENTINA · HOME',
    paint: paintArgentina,
    accent: '#8ec8ea',
    shorts: { base: '#111116', trim: '#f4f6f5' },
    socks: { base: '#f4f6f5', band: '#111116' },
    boots: { base: '#0e0e12', accent: '#8ec8ea' }
  },
  {
    id: 'portugal',
    label: 'PORTUGAL · HOME',
    paint: paintPortugal,
    accent: '#2e8b57',
    shorts: { base: '#0c3d22', trim: '#a41320' },
    socks: { base: '#a41320', band: '#0d5c30' },
    boots: { base: '#0e0e12', accent: '#d9b23a' }
  },
  {
    id: 'spain',
    label: 'SPAIN · HOME',
    paint: paintSpain,
    accent: '#f2b705',
    shorts: { base: '#141d49', trim: '#f2b705' },
    socks: { base: '#141d49', band: '#f2b705' },
    boots: { base: '#0e0e12', accent: '#c31527' }
  }
]

// Wait for the display fonts so canvas text renders with the intended type
async function fontsReady() {
  try {
    await Promise.race([
      document.fonts.ready,
      new Promise((res) => setTimeout(res, 2500))
    ])
    await Promise.race([
      Promise.all([
        document.fonts.load('900 100px "Archivo Black"'),
        document.fonts.load('700 100px "Oswald"')
      ]),
      new Promise((res) => setTimeout(res, 2500))
    ])
  } catch (e) {
    /* fall back to system fonts */
  }
}

export async function buildJerseyTexture(design) {
  await fontsReady()
  const c = createCanvas(TEX_SIZE, TEX_SIZE)
  const ctx = c.getContext('2d')
  ctx.fillStyle = '#181818'
  ctx.fillRect(0, 0, TEX_SIZE, TEX_SIZE)
  design.paint(ctx, TEX_SIZE)
  return canvasTexture(c)
}

// Optional: pixel-perfect front from a flat photo dropped in /public/jerseys/custom/front.png
export function tryLoadCustomDesign() {
  return new Promise((resolve) => {
    const img = new Image()
    img.onload = () => {
      const paint = (ctx, S) => {
        // sample average edge color of the photo for the rest of the garment
        const probe = createCanvas(32, 32)
        probe.getContext('2d').drawImage(img, 0, 0, 32, 32)
        const d = probe.getContext('2d').getImageData(0, 0, 32, 32).data
        let rr = 0, gg = 0, bb = 0, n = 0
        for (let i = 0; i < d.length; i += 4) {
          const x = (i / 4) % 32, y = Math.floor(i / 4 / 32)
          if (x < 4 || x > 27 || y < 4 || y > 27) { rr += d[i]; gg += d[i + 1]; bb += d[i + 2]; n++ }
        }
        const baseCol = `rgb(${(rr / n) | 0},${(gg / n) | 0},${(bb / n) | 0})`
        const bright = (rr + gg + bb) / n / 3 > 128
        const ink = bright ? '#101014' : '#f5f2ec'
        for (const key of ['back', 'sleeveL', 'sleeveR', 'collar']) {
          const r = rectOf(key)
          ctx.fillStyle = baseCol
          ctx.fillRect(r.x - 8, r.y - 8, r.w + 16, r.h + 16)
        }
        const rb = rectOf('back')
        backNameNumber(ctx, rb, { name: 'CUSTOM', number: '10', color: ink })
        const rf = rectOf('front')
        // cover-fit the photo into the front panel
        const scale = Math.max(rf.w / img.width, rf.h / img.height)
        const dw = img.width * scale, dh = img.height * scale
        ctx.save()
        ctx.beginPath()
        ctx.rect(rf.x, rf.y, rf.w, rf.h)
        ctx.clip()
        ctx.drawImage(img, rf.x + (rf.w - dw) / 2, rf.y + (rf.h - dh) / 2, dw, dh)
        ctx.restore()
        panelShade(ctx, rf.x, rf.y, rf.w, rf.h, { alpha: 0.15 })
      }
      resolve({
        id: 'custom',
        label: 'CUSTOM · UPLOAD',
        paint,
        accent: '#cccccc',
        shorts: { base: '#111116', trim: '#f4f6f5' },
        socks: { base: '#f4f6f5', band: '#111116' },
        boots: { base: '#0e0e12', accent: '#cccccc' }
      })
    }
    img.onerror = () => resolve(null)
    img.src = '/jerseys/custom/front.png'
  })
}

import * as THREE from 'three'

export function createCanvas(w, h) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return c
}

export function canvasTexture(canvas, { srgb = true, anisotropy = 16 } = {}) {
  const tex = new THREE.CanvasTexture(canvas)
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = anisotropy
  tex.generateMipmaps = true
  tex.minFilter = THREE.LinearMipmapLinearFilter
  tex.needsUpdate = true
  return tex
}

// Deterministic pseudo-random
export function makeRng(seed = 1) {
  let s = seed >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 4294967296
  }
}

// Fine speckle noise over a rect — makes flat colors read as fabric
export function speckle(ctx, x, y, w, h, { alpha = 0.05, light = '#ffffff', dark = '#000000', density = 0.12, size = 1.6, seed = 7 } = {}) {
  const rng = makeRng(seed)
  const n = Math.floor((w * h * density) / (size * size * 40))
  ctx.save()
  for (let i = 0; i < n; i++) {
    const px = x + rng() * w
    const py = y + rng() * h
    ctx.globalAlpha = alpha * (0.4 + rng() * 0.6)
    ctx.fillStyle = rng() > 0.5 ? light : dark
    ctx.fillRect(px, py, size, size)
  }
  ctx.restore()
}

// Subtle vertical self-stripes (tonal pinstripes common on modern kits)
export function verticalRibs(ctx, x, y, w, h, { spacing = 26, width = 2, alphaDark = 0.05, alphaLight = 0.04 } = {}) {
  ctx.save()
  for (let px = x; px < x + w; px += spacing) {
    ctx.globalAlpha = alphaDark
    ctx.fillStyle = '#000000'
    ctx.fillRect(px, y, width, h)
    ctx.globalAlpha = alphaLight
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(px + width, y, 1, h)
  }
  ctx.restore()
}

// Soft inner shadow around a rect — grounds each atlas panel
export function panelShade(ctx, x, y, w, h, { alpha = 0.22, size = 0.1 } = {}) {
  ctx.save()
  const s = Math.min(w, h) * size
  let g = ctx.createLinearGradient(x, y, x, y + s)
  g.addColorStop(0, `rgba(0,0,0,${alpha})`)
  g.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.fillStyle = g
  ctx.fillRect(x, y, w, s)
  g = ctx.createLinearGradient(x, y + h, x, y + h - s)
  g.addColorStop(0, `rgba(0,0,0,${alpha})`)
  g.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.fillStyle = g
  ctx.fillRect(x, y + h - s, w, s)
  g = ctx.createLinearGradient(x, y, x + s, y)
  g.addColorStop(0, `rgba(0,0,0,${alpha * 0.8})`)
  g.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.fillStyle = g
  ctx.fillRect(x, y, s, h)
  g = ctx.createLinearGradient(x + w, y, x + w - s, y)
  g.addColorStop(0, `rgba(0,0,0,${alpha * 0.8})`)
  g.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.fillStyle = g
  ctx.fillRect(x + w - s, y, s, h)
  ctx.restore()
}

// Draw bold spaced uppercase text, centered at (cx, cy)
export function blockText(ctx, text, cx, cy, { size = 100, color = '#000', weight = 900, spacing = 0.06, font = '"Archivo Black", "Arial Black", Impact, sans-serif', stroke = null, strokeWidth = 0 } = {}) {
  ctx.save()
  ctx.font = `${weight} ${size}px ${font}`
  ctx.textBaseline = 'middle'
  const sp = size * spacing
  const widths = [...text].map((ch) => ctx.measureText(ch).width)
  const total = widths.reduce((a, b) => a + b, 0) + sp * (text.length - 1)
  let px = cx - total / 2
  for (let i = 0; i < text.length; i++) {
    if (stroke) {
      ctx.strokeStyle = stroke
      ctx.lineWidth = strokeWidth
      ctx.strokeText(text[i], px, cy)
    }
    ctx.fillStyle = color
    ctx.fillText(text[i], px, cy)
    px += widths[i] + sp
  }
  ctx.restore()
}

// Convert a grayscale heightmap canvas into a normal map canvas (Sobel)
export function heightToNormal(heightCanvas, strength = 1.2) {
  const w = heightCanvas.width
  const h = heightCanvas.height
  const src = heightCanvas.getContext('2d').getImageData(0, 0, w, h)
  const out = createCanvas(w, h)
  const octx = out.getContext('2d')
  const dst = octx.createImageData(w, h)
  const hAt = (x, y) => {
    x = (x + w) % w
    y = (y + h) % h
    return src.data[(y * w + x) * 4] / 255
  }
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const dx = (hAt(x - 1, y) - hAt(x + 1, y)) * strength
      const dy = (hAt(x, y - 1) - hAt(x, y + 1)) * strength
      const len = Math.sqrt(dx * dx + dy * dy + 1)
      const i = (y * w + x) * 4
      dst.data[i] = ((dx / len) * 0.5 + 0.5) * 255
      dst.data[i + 1] = ((dy / len) * 0.5 + 0.5) * 255
      dst.data[i + 2] = (1 / len) * 255
      dst.data[i + 3] = 255
    }
  }
  octx.putImageData(dst, 0, 0)
  return out
}

// Value-noise helper for wrinkle heightmaps
export function fbmCanvas(w, h, { octaves = 4, seed = 3, base = 128, amp = 60 } = {}) {
  const c = createCanvas(w, h)
  const ctx = c.getContext('2d')
  ctx.fillStyle = `rgb(${base},${base},${base})`
  ctx.fillRect(0, 0, w, h)
  const rng = makeRng(seed)
  // layered blurred blobs approximate low-frequency cloth undulation
  for (let o = 0; o < octaves; o++) {
    const count = 18 * Math.pow(2.2, o)
    const r = (w / 6) / Math.pow(1.9, o)
    const a = (amp / 255) * Math.pow(0.55, o)
    for (let i = 0; i < count; i++) {
      const x = rng() * w
      const y = rng() * h
      const g = ctx.createRadialGradient(x, y, 0, x, y, r * (0.5 + rng()))
      const up = rng() > 0.5
      g.addColorStop(0, up ? `rgba(255,255,255,${a})` : `rgba(0,0,0,${a})`)
      g.addColorStop(1, 'rgba(0,0,0,0)')
      ctx.fillStyle = g
      ctx.beginPath()
      ctx.arc(x, y, r, 0, Math.PI * 2)
      ctx.fill()
    }
  }
  return c
}

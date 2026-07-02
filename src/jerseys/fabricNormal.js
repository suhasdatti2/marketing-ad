import * as THREE from 'three'
import { createCanvas, heightToNormal, fbmCanvas, makeRng } from '../textures/canvasUtils.js'
import { TEX_SIZE, rectOf } from './atlas.js'

// One shared cloth normal map matching the jersey UV atlas:
// fine knit weave everywhere + broad wrinkles inside the garment panels.
let cached = null

export function getFabricNormalTexture() {
  if (cached) return cached
  const S = TEX_SIZE / 2 // 1024 is plenty for normals
  const height = createCanvas(S, S)
  const ctx = height.getContext('2d')
  ctx.fillStyle = 'rgb(128,128,128)'
  ctx.fillRect(0, 0, S, S)

  // fine knit: subtle alternating vertical threads
  ctx.globalAlpha = 0.35
  for (let x = 0; x < S; x += 3) {
    ctx.fillStyle = x % 6 === 0 ? 'rgb(140,140,140)' : 'rgb(118,118,118)'
    ctx.fillRect(x, 0, 1.6, S)
  }
  ctx.globalAlpha = 1

  // broad cloth undulations per panel
  const rng = makeRng(42)
  for (const key of ['front', 'back', 'sleeveL', 'sleeveR']) {
    const r = rectOf(key, S)
    const blob = fbmCanvas(Math.ceil(r.w), Math.ceil(r.h), { octaves: 3, seed: 42 + key.length, amp: 46 })
    ctx.globalAlpha = 0.8
    ctx.drawImage(blob, r.x, r.y)
    ctx.globalAlpha = 1
    // a few directional wrinkle strokes near the hem / under arms
    ctx.strokeStyle = 'rgb(105,105,105)'
    ctx.lineCap = 'round'
    const strokes = key.startsWith('sleeve') ? 4 : 9
    for (let i = 0; i < strokes; i++) {
      ctx.lineWidth = 4 + rng() * 9
      const y0 = r.y + r.h * (0.55 + rng() * 0.4)
      const x0 = r.x + rng() * r.w * 0.8
      ctx.beginPath()
      ctx.moveTo(x0, y0)
      ctx.quadraticCurveTo(
        x0 + r.w * 0.15, y0 + (rng() - 0.5) * 30,
        x0 + r.w * (0.2 + rng() * 0.25), y0 + (rng() - 0.5) * 60
      )
      ctx.stroke()
      // highlight side of the wrinkle
      ctx.strokeStyle = 'rgb(150,150,150)'
      ctx.lineWidth = 3 + rng() * 5
      ctx.beginPath()
      ctx.moveTo(x0, y0 + 6)
      ctx.quadraticCurveTo(
        x0 + r.w * 0.15, y0 + 8 + (rng() - 0.5) * 30,
        x0 + r.w * (0.2 + rng() * 0.25), y0 + 8 + (rng() - 0.5) * 60
      )
      ctx.stroke()
      ctx.strokeStyle = 'rgb(105,105,105)'
    }
  }
  // collar ribs
  {
    const r = rectOf('collar', S)
    for (let x = r.x; x < r.x + r.w; x += 4) {
      ctx.fillStyle = 'rgb(150,150,150)'
      ctx.fillRect(x, r.y, 1.6, r.h)
      ctx.fillStyle = 'rgb(106,106,106)'
      ctx.fillRect(x + 2, r.y, 1.6, r.h)
    }
  }

  const normalCanvas = heightToNormal(height, 1.6)
  const tex = new THREE.CanvasTexture(normalCanvas)
  tex.colorSpace = THREE.NoColorSpace
  tex.anisotropy = 8
  tex.needsUpdate = true
  cached = tex
  return tex
}

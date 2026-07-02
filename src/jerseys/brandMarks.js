// Painters for brand-style marks and federation-style crests.
// These are hand-drawn vector approximations of the artwork in the uploaded
// jersey designs — close enough to read correctly on camera.

export function threeBars(ctx, cx, cy, s, color) {
  // Three slanted performance bars with a diagonal top cut
  ctx.save()
  ctx.translate(cx, cy)
  ctx.fillStyle = color
  const barW = s * 0.24
  const gap = s * 0.115
  const heights = [s * 0.42, s * 0.7, s * 1.0]
  const lean = 0.34 // horizontal shift per unit height (leaning right)
  const totalW = barW * 3 + gap * 2
  let x = -totalW / 2
  for (let i = 0; i < 3; i++) {
    const h = heights[i]
    ctx.beginPath()
    ctx.moveTo(x, 0)
    ctx.lineTo(x + barW, 0)
    ctx.lineTo(x + barW + lean * h, -h)
    ctx.lineTo(x + lean * h, -h)
    ctx.closePath()
    ctx.fill()
    x += barW + gap
  }
  ctx.restore()
}

export function swoosh(ctx, cx, cy, s, color) {
  // Classic checkmark swoosh, tuned bezier path in a s x 0.36s box
  ctx.save()
  ctx.translate(cx - s / 2, cy - s * 0.18)
  ctx.scale(s, s)
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.moveTo(0.085, 0.19)
  ctx.bezierCurveTo(0.01, 0.235, 0.0, 0.31, 0.09, 0.335)
  ctx.bezierCurveTo(0.22, 0.37, 0.48, 0.32, 1.0, 0.02)
  ctx.bezierCurveTo(0.61, 0.16, 0.415, 0.21, 0.34, 0.215)
  ctx.bezierCurveTo(0.28, 0.219, 0.255, 0.208, 0.3, 0.16)
  ctx.lineTo(0.42, 0.03)
  ctx.lineTo(0.26, 0.12)
  ctx.bezierCurveTo(0.19, 0.16, 0.13, 0.17, 0.085, 0.19)
  ctx.closePath()
  ctx.fill()
  ctx.restore()
}

export function star(ctx, cx, cy, r, color) {
  ctx.save()
  ctx.fillStyle = color
  ctx.beginPath()
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? r : r * 0.45
    const a = -Math.PI / 2 + (i * Math.PI) / 5
    const px = cx + Math.cos(a) * rad
    const py = cy + Math.sin(a) * rad
    if (i === 0) ctx.moveTo(px, py)
    else ctx.lineTo(px, py)
  }
  ctx.closePath()
  ctx.fill()
  ctx.restore()
}

function shieldPath(ctx, cx, cy, w, h) {
  ctx.beginPath()
  ctx.moveTo(cx - w / 2, cy - h / 2)
  ctx.lineTo(cx + w / 2, cy - h / 2)
  ctx.lineTo(cx + w / 2, cy + h * 0.12)
  ctx.bezierCurveTo(cx + w / 2, cy + h * 0.38, cx + w * 0.22, cy + h * 0.46, cx, cy + h / 2)
  ctx.bezierCurveTo(cx - w * 0.22, cy + h * 0.46, cx - w / 2, cy + h * 0.38, cx - w / 2, cy + h * 0.12)
  ctx.closePath()
}

// ---- Argentina-style crest: gold laurel wreath, sky/white halved shield, AFA monogram
export function crestAFA(ctx, cx, cy, s) {
  ctx.save()
  // laurel wreath — two arcs of gold leaves
  ctx.fillStyle = '#c9a227'
  for (const side of [-1, 1]) {
    for (let i = 0; i < 8; i++) {
      const a = Math.PI * 0.5 + side * (0.28 + i * 0.115) * Math.PI
      const rx = cx + Math.cos(a) * s * 0.52
      const ry = cy + Math.sin(a) * s * 0.55 * -1 + s * 0.08
      ctx.save()
      ctx.translate(rx, ry)
      ctx.rotate(a + Math.PI / 2)
      ctx.beginPath()
      ctx.ellipse(0, 0, s * 0.055, s * 0.13, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.restore()
    }
  }
  // shield
  shieldPath(ctx, cx, cy, s * 0.78, s * 0.95)
  ctx.fillStyle = '#f6f8f7'
  ctx.fill()
  ctx.save()
  shieldPath(ctx, cx, cy, s * 0.78, s * 0.95)
  ctx.clip()
  ctx.fillStyle = '#86c6e8'
  ctx.fillRect(cx, cy - s, s, s * 2) // right half sky blue
  // top band
  ctx.fillStyle = '#5da9d6'
  ctx.fillRect(cx - s, cy - s * 0.5, s * 2, s * 0.16)
  ctx.restore()
  shieldPath(ctx, cx, cy, s * 0.78, s * 0.95)
  ctx.strokeStyle = '#c9a227'
  ctx.lineWidth = s * 0.05
  ctx.stroke()
  // monogram
  ctx.fillStyle = '#b8901f'
  ctx.font = `900 ${s * 0.34}px Georgia, 'Times New Roman', serif`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText('AFA', cx, cy + s * 0.08)
  ctx.textAlign = 'start'
  ctx.restore()
}

// ---- Portugal-style crest: armillary sphere over cross, inner white shield with blue dots
export function crestFPF(ctx, cx, cy, s) {
  ctx.save()
  // green cross backing
  ctx.fillStyle = '#0f6b35'
  const a = s * 0.34
  ctx.beginPath()
  ctx.rect(cx - a * 0.42, cy - s * 0.62, a * 0.84, s * 1.24)
  ctx.rect(cx - s * 0.62, cy - a * 0.42, s * 1.24, a * 0.84)
  ctx.fill()
  ctx.strokeStyle = '#c9a227'
  ctx.lineWidth = s * 0.035
  ctx.stroke()
  // armillary sphere (gold rings)
  ctx.strokeStyle = '#d9b23a'
  ctx.lineWidth = s * 0.055
  ctx.beginPath()
  ctx.arc(cx, cy, s * 0.42, 0, Math.PI * 2)
  ctx.stroke()
  ctx.beginPath()
  ctx.ellipse(cx, cy, s * 0.42, s * 0.16, 0, 0, Math.PI * 2)
  ctx.stroke()
  ctx.beginPath()
  ctx.ellipse(cx, cy, s * 0.16, s * 0.42, 0, 0, Math.PI * 2)
  ctx.stroke()
  // red shield
  shieldPath(ctx, cx, cy, s * 0.6, s * 0.72)
  ctx.fillStyle = '#a31217'
  ctx.fill()
  ctx.strokeStyle = '#d9b23a'
  ctx.lineWidth = s * 0.03
  ctx.stroke()
  // inner white shield with 5 blue dots (quincunx)
  shieldPath(ctx, cx, cy + s * 0.02, s * 0.36, s * 0.44)
  ctx.fillStyle = '#f2f2ee'
  ctx.fill()
  ctx.fillStyle = '#1c3f8f'
  const d = s * 0.085
  for (const [ox, oy] of [[0, 0], [-d, -d], [d, -d], [-d, d], [d, d]]) {
    ctx.beginPath()
    ctx.arc(cx + ox, cy + s * 0.02 + oy, s * 0.045, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.restore()
}

// ---- Spain-style crest: quartered shield, crown, pillars hint
export function crestRFEF(ctx, cx, cy, s) {
  ctx.save()
  // crown
  ctx.fillStyle = '#d9b23a'
  ctx.beginPath()
  ctx.moveTo(cx - s * 0.3, cy - s * 0.48)
  ctx.lineTo(cx + s * 0.3, cy - s * 0.48)
  ctx.lineTo(cx + s * 0.24, cy - s * 0.72)
  ctx.lineTo(cx + s * 0.08, cy - s * 0.56)
  ctx.lineTo(cx, cy - s * 0.78)
  ctx.lineTo(cx - s * 0.08, cy - s * 0.56)
  ctx.lineTo(cx - s * 0.24, cy - s * 0.72)
  ctx.closePath()
  ctx.fill()
  ctx.fillStyle = '#b23131'
  ctx.fillRect(cx - s * 0.3, cy - s * 0.5, s * 0.6, s * 0.07)
  // shield
  shieldPath(ctx, cx, cy + s * 0.06, s * 0.82, s * 0.92)
  ctx.fillStyle = '#f4f0e6'
  ctx.fill()
  ctx.save()
  shieldPath(ctx, cx, cy + s * 0.06, s * 0.82, s * 0.92)
  ctx.clip()
  // quarters: castle (red), lion (white), stripes (gold/red), chains (red)
  ctx.fillStyle = '#b02020' // TL castle field
  ctx.fillRect(cx - s * 0.41, cy - s * 0.4, s * 0.41, s * 0.47)
  ctx.fillStyle = '#efe9dc' // TR lion field
  ctx.fillRect(cx, cy - s * 0.4, s * 0.41, s * 0.47)
  ctx.fillStyle = '#e2b93b' // BL stripes field
  ctx.fillRect(cx - s * 0.41, cy + s * 0.07, s * 0.41, s * 0.5)
  ctx.fillStyle = '#b02020'
  for (let i = 0; i < 3; i++) ctx.fillRect(cx - s * 0.41 + (i * 2 + 0.5) * s * 0.062, cy + s * 0.07, s * 0.055, s * 0.5)
  ctx.fillStyle = '#b02020' // BR chains field
  ctx.fillRect(cx, cy + s * 0.07, s * 0.41, s * 0.5)
  ctx.strokeStyle = '#d9b23a'
  ctx.lineWidth = s * 0.028
  ctx.beginPath()
  ctx.arc(cx + s * 0.2, cy + s * 0.3, s * 0.11, 0, Math.PI * 2)
  ctx.stroke()
  // castle mark
  ctx.fillStyle = '#e2b93b'
  ctx.fillRect(cx - s * 0.29, cy - s * 0.3, s * 0.17, s * 0.24)
  ctx.fillRect(cx - s * 0.31, cy - s * 0.34, s * 0.05, s * 0.08)
  ctx.fillRect(cx - s * 0.23, cy - s * 0.36, s * 0.05, s * 0.1)
  ctx.fillRect(cx - s * 0.15, cy - s * 0.34, s * 0.05, s * 0.08)
  // lion mark
  ctx.fillStyle = '#7c5f9e'
  ctx.beginPath()
  ctx.ellipse(cx + s * 0.2, cy - s * 0.17, s * 0.09, s * 0.14, -0.3, 0, Math.PI * 2)
  ctx.fill()
  // center oval (fleur field)
  ctx.fillStyle = '#28418f'
  ctx.beginPath()
  ctx.ellipse(cx, cy + s * 0.06, s * 0.1, s * 0.13, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = '#b02020'
  ctx.lineWidth = s * 0.03
  ctx.stroke()
  ctx.restore()
  shieldPath(ctx, cx, cy + s * 0.06, s * 0.82, s * 0.92)
  ctx.strokeStyle = '#9c7c1c'
  ctx.lineWidth = s * 0.04
  ctx.stroke()
  ctx.restore()
}

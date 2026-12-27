import { TAU, clamp, disc, fade, mix, oval, ramp, smooth } from '../tools.js'

const RINGS = 4, BARS = 5, TILT = 0.27

const drawWater = (c, x, y, u, spread, t) => {
  c.save()
  c.translate(x, y)
  c.scale(1, TILT)
  c.fillStyle = ramp(c.createRadialGradient(-spread * 0.12, 0, 0, 0, 0, spread), [0, 26], [0.5, 12], [1, 0])
  c.fillRect(-spread, -spread, spread * 2, spread * 2)
  c.restore()
  for (let i = 0; i < RINGS; i++) {
    const q = (t * 0.055 + i / RINGS) % 1
    const r = mix(40 * u, spread * 0.97, q)
    const v = 225 * smooth(0, 0.16, q) * (1 - q) ** 1.25
    c.strokeStyle = ramp(c.createLinearGradient(x - r, 0, x + r, 0), [0, v], [0.45, v * 0.72], [1, v * 0.34])
    c.lineWidth = mix(6.5, 4.5, q) * u
    c.beginPath()
    c.ellipse(x, y, r, r * TILT, 0, 0, TAU)
    c.stroke()
  }
}

const drawEdge = (c, front, back, y, R, cos, v) => {
  c.fillStyle = ramp(c.createLinearGradient(0, y - R, 0, y + R), [0, v * 1.25], [0.4, v], [1, v * 0.4])
  c.beginPath()
  c.ellipse(back, y, R * cos, R, 0, 0, TAU)
  c.fill()
  c.fillRect(Math.min(front, back), y - R, Math.abs(front - back), R * 2)
}

const drawMark = (c, u) => {
  c.strokeStyle = '#000'
  c.lineWidth = 9.5 * u
  c.lineCap = 'butt'
  c.lineJoin = 'miter'
  c.beginPath()
  c.moveTo(-29 * u, -38 * u)
  c.lineTo(31 * u, -38 * u)
  c.moveTo(-29 * u, -16 * u)
  c.lineTo(31 * u, -16 * u)
  c.moveTo(-25 * u, -38 * u)
  c.lineTo(-9 * u, -38 * u)
  c.bezierCurveTo(21 * u, -38 * u, 21 * u, 8 * u, -9 * u, 8 * u)
  c.lineTo(-24 * u, 8 * u)
  c.lineTo(16 * u, 48 * u)
  c.stroke()
}

const drawFace = (c, x, y, R, u, cos, light) => {
  const slant = (k, ...v) => ramp(c.createLinearGradient(-R * k, -R * k, R * k, R * k), [0, v[0] * light], [0.5, v[1] * light], [1, v[2] * light])
  c.save()
  c.translate(x, y)
  c.scale(cos, 1)
  disc(c, 0, 0, R + 1.5 * u, 0)
  c.fillStyle = slant(0.75, 255, 188, 92)
  c.beginPath()
  c.arc(0, 0, R, 0, TAU)
  c.fill()
  c.globalAlpha = smooth(0.12, 0.42, cos)
  c.strokeStyle = slant(0.7, 92, 110, 215)
  c.lineWidth = 4.5 * u
  c.beginPath()
  c.arc(0, 0, R * 0.86, 0, TAU)
  c.stroke()
  drawMark(c, u)
  c.restore()
}

export default {
  still: 0.9,
  paint(c, W, H, t) {
    const u = Math.min(H / 300, W / 320), x = W / 2, sea = H - 58 * u
    const p = t * 0.42 - 0.4
    const lingering = p - 0.38 * Math.sin(2 * p)
    const turn = lingering - Math.PI * Math.round(lingering / Math.PI)
    const cos = Math.max(0.03, Math.cos(turn)), sin = Math.sin(turn)
    const R = 80 * u, y = H - (184 + 4 * Math.sin(t * 0.7)) * u, half = 8.5 * u

    drawWater(c, x, sea, u, Math.min(W * 0.5, 215 * u), t)
    for (let i = 0; i < BARS; i++) {
      const k = i / (BARS - 1)
      oval(c, x + Math.sin(t * 0.8 + i * 1.3) * 4 * u, sea - (9 - i * 9) * u, (R * cos + half) * mix(0.5, 0.2, k), 2.6 * u, mix(120, 26, k))
    }
    drawEdge(c, x + sin * half, x - sin * half, y, R, cos, 110 + (sin > 0 ? 44 : -44) * cos)
    drawFace(c, x + sin * half, y, R, u, cos, clamp(0.86 - 0.34 * sin, 0.5, 1))
    fade(c, 0, H, 0, H - 26 * u, W, H)
  },
}

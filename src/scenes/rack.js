import { clamp, fade, grey, mix, ramp, smooth } from '../tools.js'

const UNITS = 3, LAMPS = 4

const quad = (c, ...points) => {
  c.beginPath()
  for (const [x, y] of points) c.lineTo(x, y)
  c.fill()
}

const drawCable = (c, W, H, u, pulse, reach, y, left, right, rise) => {
  const far = H / 2 + (y - H / 2) * 1.32, out = y - rise * 0.5
  c.lineWidth = 8 * u
  c.strokeStyle = ramp(c.createLinearGradient(pulse - reach, 0, pulse + reach, 0), [0, 58], [0.5, 250], [1, 58])
  c.beginPath()
  c.moveTo(-9, far)
  c.bezierCurveTo(left * 0.55, far, left * 0.45, y, left + 4 * u, y)
  c.moveTo(right - 4 * u, out)
  c.bezierCurveTo(right + left * 0.55, out, right + left * 0.45, far, W + 9, far)
  c.stroke()
}

const drawCase = (c, x, y, w, h, side, rise, u) => {
  const right = x + w + side, floor = y + h, r = 150 * u
  c.save()
  c.translate(x + w * 0.66, floor - 2 * u)
  c.scale(1, 0.13)
  c.fillStyle = ramp(c.createRadialGradient(0, 0, 0, 0, 0, r), [0, 50], [1, 0])
  c.fillRect(-r, 0, r * 2, r)
  c.restore()
  c.fillStyle = grey(205)
  quad(c, [x, y], [x + side, y - rise], [right, y - rise], [x + w, y])
  c.fillStyle = ramp(c.createLinearGradient(x + w, 0, right, 0), [0, 34], [1, 12])
  quad(c, [x + w, y], [right, y - rise], [right, floor - rise], [x + w, floor])
  c.fillStyle = ramp(c.createLinearGradient(x, y, x + w, floor), [0, 84], [1, 40])
  c.fillRect(x, y, w, h)
}

const drawUnit = (c, i, x, y, w, h, u, pulse, reach, t) => {
  c.fillStyle = '#000'
  c.fillRect(x - 3 * u, y - 3 * u, w + 6 * u, h + 6 * u)
  c.fillStyle = ramp(c.createLinearGradient(x, y, x + w, y + h), [0, 236 - i * 16], [0.5, 170 - i * 14], [1, 112 - i * 12])
  c.fillRect(x, y, w, h)
  c.fillStyle = grey(12)
  for (let j = 0; j < 2; j++) c.fillRect(x + 11 * u, y + (11 + j * 19) * u, w * 0.36, 11 * u)

  const left = x + w * 0.52, wide = w * 0.42
  c.fillStyle = '#000'
  c.fillRect(left, y + 10 * u, wide, 34 * u)
  for (let j = 0; j < LAMPS; j++) {
    const at = left + wide * (j + 0.5) / LAMPS
    const rest = 112 + 30 * Math.sin(t * 0.6 + i * 1.9 + j * 0.8)
    c.fillStyle = grey(mix(rest, 255, smooth(reach, 0, Math.abs(pulse - at))))
    c.fillRect(at - wide * 0.085, y + 18 * u, wide * 0.17, 18 * u)
  }
}

export default {
  still: 3,
  paint(c, W, H, t) {
    const u = Math.min(H / 300, W / 330)
    const w = 176 * u, side = 30 * u, rise = 17 * u
    const x = (W - w - side) / 2, top = H / 2 - 104 * u
    const reach = 70 * u, edge = clamp(x * 0.9, 1, W)
    const pulses = Array.from({ length: UNITS }, (_, i) => ((t / 13 + i * 0.37) % 1) * (W + reach * 2) - reach)

    pulses.forEach((pulse, i) => drawCable(c, W, H, u, pulse, reach, top + (41 + i * 61) * u, x, x + w + side, rise))
    drawCase(c, x, top, w, 204 * u, side, rise, u)
    pulses.forEach((pulse, i) => drawUnit(c, i, x + 11 * u, top + (12 + i * 61) * u, w - 22 * u, 54 * u, u, pulse, reach, t))
    fade(c, 0, 0, edge, 0, W, H)
    fade(c, W, 0, W - edge, 0, W, H)
  },
}

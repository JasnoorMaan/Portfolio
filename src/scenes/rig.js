import { TAU, clamp, disc, grey, ramp } from '../tools.js'

const UPPER = 230, FORE = 210, X = 360, Y = 550

const line = (c, x1, y1, x2, y2, w, v) => {
  c.strokeStyle = grey(v)
  c.lineWidth = w
  c.beginPath()
  c.moveTo(x1, y1)
  c.lineTo(x2, y2)
  c.stroke()
}

const orb = (c, x, y, r, hi, lo) => {
  c.fillStyle = ramp(c.createRadialGradient(x - r * 0.4, y - r * 0.45, r * 0.05, x, y, r * 1.05), [0, hi], [0.45, hi * 0.62 + lo * 0.38], [1, lo])
  c.beginPath()
  c.arc(x, y, r, 0, TAU)
  c.fill()
}

const bolt = (c, x, y, r, lo) => {
  orb(c, x, y, r, 255, lo)
  disc(c, x, y, 11, 0)
}

const drawFloor = (c) => {
  for (const [y, h, v] of [[604, 9, 58], [613, 26, 26]]) {
    c.fillStyle = ramp(c.createLinearGradient(-120, 0, 700, 0), [0, 0], [0.55, v], [1, 0])
    c.fillRect(-120, y, 820, h)
  }
}

const drawBase = (c) => {
  c.fillStyle = ramp(c.createLinearGradient(286, 0, 434, 0), [0, 190], [0.45, 110], [1, 40])
  c.beginPath()
  c.moveTo(286, 606)
  c.lineTo(286, 556)
  c.arc(X, 556, 74, Math.PI, 0)
  c.lineTo(434, 606)
  c.fill()
  c.fillStyle = ramp(c.createLinearGradient(256, 0, 464, 0), [0, 240], [1, 80])
  c.fillRect(252, 588, 216, 20)
}

export class Rig {
  constructor({ ball = 48, rest = { x: 170, y: 215 }, start = { x: 300, y: 470 }, sway = 40 } = {}) {
    Object.assign(this, { ball, rest, sway, aim: { ...rest }, p: { ...start }, v: { x: 0, y: 0 }, up: 0, rise: 0, idle: -9, held: true, landed: false })
  }

  pose() { Object.assign(this, { p: { ...this.rest }, v: { x: 0, y: 0 }, up: 0, rise: 0, held: true }) }
  point(x, y, t) { this.aim = { x: clamp(x, 70, 430), y: clamp(y, 190, 420) }; this.idle = t }
  toss(power) { if (!this.up && this.held) { this.rise = power; this.v.y += 60 } }
  release() { this.held = false; this.v.y += 120 }
  refill() { this.held = true; this.up = 520; this.rise = -1 }
  get at() { return { x: this.p.x, y: this.p.y - this.ball - this.up } }

  step(t, dt) {
    if (!dt) return
    const { p, v, aim, rest } = this
    const free = t - this.idle > 3
    if (free) {
      aim.x += (rest.x - aim.x) * dt * 0.6
      aim.y += (rest.y - aim.y) * dt * 0.6
    }
    const x = aim.x + (free ? Math.sin(t * 0.45) * this.sway : 0)
    const y = aim.y + (free ? Math.sin(t * 0.7) * this.sway * 0.45 : 0)
    v.x += ((x - p.x) * 20 - v.x * 8.6) * dt
    v.y += ((y - p.y) * 20 - v.y * 8.6) * dt
    p.x += v.x * dt
    p.y += v.y * dt
    this.landed = false
    if (this.up > 0 || this.rise > 0) {
      this.rise -= 900 * dt
      this.up += this.rise * dt
      if (this.up <= 0) {
        v.y -= this.rise * 0.28
        this.up = this.rise = 0
        this.landed = true
      }
    }
  }

  draw(c, floor) {
    const { p, ball } = this
    let dx = p.x - X, dy = p.y + 50 - Y, reach = Math.hypot(dx, dy)
    const fit = clamp(reach, 90, UPPER + FORE - 6) / (reach || 1)
    dx *= fit
    dy *= fit
    reach *= fit
    const bend = Math.atan2(dy, dx) + Math.acos(clamp((UPPER ** 2 + reach ** 2 - FORE ** 2) / (2 * UPPER * reach), -1, 1))
    const ex = X + UPPER * Math.cos(bend), ey = Y + UPPER * Math.sin(bend), wx = X + dx, wy = Y + dy

    if (floor) drawFloor(c)
    line(c, ex, ey, wx, wy, 52, 62)
    line(c, ex - 3, ey - 5, wx - 3, wy - 5, 38, 112)
    line(c, ex - 6, ey - 13, wx - 6, wy - 13, 11, 215)
    line(c, X, Y, ex, ey, 70, 48)
    line(c, X - 7, Y - 2, ex - 7, ey - 2, 50, 92)
    line(c, X - 20, Y - 5, ex - 20, ey - 5, 14, 205)
    drawBase(c)
    bolt(c, X, Y, 36, 30)
    bolt(c, ex, ey, 38, 50)

    const palm = ball - 4
    line(c, wx, wy, wx, wy - 34, 18, 150)
    c.strokeStyle = grey(235)
    c.lineWidth = 12
    c.beginPath()
    c.arc(wx, wy - 40 - palm, palm, 0.42, Math.PI - 0.42)
    c.stroke()
    orb(c, wx, wy, 20, 235, 60)
    if (this.held) orb(c, wx, wy - 50 - ball - this.up, ball, 255, 46)
  }
}

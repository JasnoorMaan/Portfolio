import { reduced } from '../ascii.js'
import { Ripples } from '../ripples.js'
import { clamp, glow, grey, hash, smooth } from '../tools.js'
import { Rig } from './rig.js'

const scatter = (W, horizon, blocked) => Array.from({ length: 60 }, (_, i) => ({ x: hash(i, 1) * W, y: hash(i, 3) * horizon * 0.94, v: 18 + 30 * hash(i, 5), phase: i * 2.4 }))
  .filter((s) => !blocked.some((b) => s.x > b.left - 20 && s.x < b.right + 20 && s.y > b.top - 14 && s.y < b.bottom + 14))

export default function waterScene(hero, slot) {
  const rig = new Rig({ ball: 104, rest: { x: 250, y: 300 }, start: { x: 330, y: 480 }, sway: 26 })
  let k = 1, bx = 0, by = 0, sea = 0, horizon = 0, stars = [], ripples = null, cw = 6, ch = 10, nextDrop = 5, touched = { x: -99, y: -99 }

  const moon = () => ({ x: bx + rig.at.x * k, y: by + rig.at.y * k, r: rig.ball * k })
  const dropAt = (x, y, force) => { if (ripples && y > horizon) ripples.drop(Math.round(x / cw), Math.round((y - horizon) / ch), force) }

  const stir = (t, dt, nx, m) => {
    if (rig.landed) ripples.drop(Math.round(m.x / cw), 2, 1.6)
    if (t > nextDrop) {
      nextDrop = t + 5 + hash(t) * 4
      ripples.drop(Math.round(nx * (0.12 + 0.76 * hash(t, 2))), Math.round(ripples.rows * (0.35 + 0.5 * hash(t, 4))), 0.9)
    }
    ripples.step(dt)
  }

  return {
    still: 6,
    fit(W) {
      const h = hero.getBoundingClientRect(), s = slot.getBoundingClientRect()
      const top = s.top - h.top
      sea = Math.max(130, s.height * 0.36)
      horizon = top + s.height - sea
      k = clamp(Math.min(s.width / 640, (horizon - top) / 600), 0.36, 0.8)
      bx = s.left - h.left + (s.width - 560 * k) * 0.55
      by = horizon - 604 * k
      stars = scatter(W, horizon, [...hero.querySelectorAll('h1, .intro, nav')].map((e) => {
        const r = e.getBoundingClientRect()
        return { left: r.left - h.left, right: r.right - h.left, top: r.top - h.top, bottom: r.bottom - h.top }
      }))
      ripples = null
      if (reduced.matches) rig.pose()
    },
    paint(c, W, H, t, dt) {
      rig.step(t, dt)
      for (const s of stars) {
        c.fillStyle = grey(s.v + 12 * Math.sin(t * 0.3 + s.phase))
        c.fillRect(s.x, s.y, 5, 8)
      }
      const m = moon()
      glow(c, m.x, m.y, m.r, m.r * 2.2, 34)
      c.save()
      c.translate(bx, by)
      c.scale(k, k)
      rig.draw(c, false)
      c.restore()
      c.fillStyle = '#000'
      c.fillRect(0, horizon, W + 20, H)
    },
    post(cells, nx, ny, t, dt, cellW, cellH) {
      cw = cellW
      ch = cellH
      const top = Math.ceil(horizon / ch), rows = Math.max(3, Math.min(ny - top, Math.floor(sea / ch)))
      if (ripples?.cols !== nx || ripples.rows !== rows) ripples = new Ripples(nx, rows)
      const m = moon()
      if (dt) stir(t, dt, nx, m)
      const { now } = ripples
      const bright = 1 / (1 + rig.up / 260)

      for (let j = 0; j < rows; j++) {
        const z = (j + 0.5) / rows
        const near = 1 / (z + 0.16)
        const width = m.r * (0.55 + 1.5 * z)
        const fade = 1 - smooth(0.62, 1, z), edge = 1 - smooth(0.9, 1, z)
        const calm = 0.35 + 0.65 * fade, crest = 0.9 * (0.3 + 0.7 * fade)
        const row = j * nx, slopes = j > 0 && j < rows - 1
        const p1 = t * 0.5 + j * 1.9, p2 = j * 0.8 - t * 0.36
        const s1 = Math.sin(0.011 * near * cw), c1 = Math.cos(0.011 * near * cw)
        const s2 = Math.sin(0.023 * near * cw), c2 = Math.cos(0.023 * near * cw)
        let a = Math.sin(p1), b = Math.cos(p1), e = Math.sin(p2), f = Math.cos(p2)
        const reach = 320 + 300 * z, grow = Math.exp(cw / reach), shrink = 1 / grow
        let haze = 0.05 * Math.exp(-m.x / reach)

        for (let i = 0; i < nx; i++) {
          const n = row + i, x = i * cw - m.x
          const wave = a + e * 0.6
          const slope = slopes ? now[n + nx] - now[n - nx] : 0
          const off = (x + wave * 11 + slope * 60) / width
          const glint = off < 3.2 && off > -3.2 ? Math.exp(-off * off) * (0.42 + 0.3 * wave) * bright : 0
          cells[(top + j) * nx + i] = clamp((0.045 + 0.028 * wave + haze + glint) * calm + slope * crest, 0, 1) * edge
          haze *= x < 0 ? grow : shrink
          const a0 = a, e0 = e
          a = a0 * c1 + b * s1
          b = b * c1 - a0 * s1
          e = e0 * c2 + f * s2
          f = f * c2 - e0 * s2
        }
      }
    },
    point(x, y, t) {
      rig.point((x - bx) / k, (y - by) / k + 60, t)
      if (Math.hypot(x - touched.x, y - touched.y) <= 26) return
      touched = { x, y }
      dropAt(x, y, 0.42)
    },
    leave() {},
    toss(x, y) { if (y > horizon) dropAt(x, y, 1.6); else rig.toss(560) },
  }
}

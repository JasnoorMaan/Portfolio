import { reduced } from '../ascii.js'
import { glow } from '../tools.js'
import { Rig } from './rig.js'

export default function armScene(hero, slot) {
  const rig = new Rig()
  let x = 0, y = 0, k = 1, spot = null, near = false, light = 0

  return {
    rig,
    still: 0,
    fit(W, H) {
      const h = hero.getBoundingClientRect(), s = slot.getBoundingClientRect()
      k = Math.max(0.44, Math.min(s.width / 530, s.height / 640))
      x = s.left - h.left + (s.width - 560 * k) / 2
      y = Math.min(s.bottom - h.top, H) - 640 * k
      if (reduced.matches) rig.pose()
    },
    paint(c, W, H, t, dt) {
      rig.step(t, dt)
      light += ((near ? 1 : 0) - light) * Math.min(1, dt * (near ? 4 : 2))
      if (light > 0.02) glow(c, spot.x, spot.y, 0, 170, 40 * light)
      c.save()
      c.translate(x, y)
      c.scale(k, k)
      rig.draw(c, true)
      c.restore()
    },
    point(px, py, t) {
      near = true
      spot = { x: px, y: py }
      rig.point((px - x) / k, (py - y) / k + 42, t)
    },
    leave() { near = false },
    toss() { rig.toss(620) },
    ball() { return { x: x + rig.at.x * k, y: y + rig.at.y * k, r: rig.ball * k } },
  }
}

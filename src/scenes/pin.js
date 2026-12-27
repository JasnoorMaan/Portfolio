import { TAU, disc, fade, grey, hash, mix, oval, ramp, smooth } from '../tools.js'

const ROWS = [
  { step: 27, w: 24, base: 74, vary: 46, lift: 62, lit: 17, dark: 9, seed: 3 },
  { step: 40, w: 33, base: 52, vary: 36, lift: 46, lit: 44, dark: 14, seed: 11, win: 190 },
  { step: 56, w: 46, base: 40, vary: 28, lift: 22, lit: 72, dark: 22, seed: 23, win: 255, roof: true },
]

const drawWindows = (c, r, j, x, y, wall, u, t) => {
  for (let floor = 0; floor < 5; floor++) for (let side = 0; side < 2; side++) {
    const q = hash(j * 7 + side, r.seed + floor * 3)
    if (q < 0.3) continue
    const on = smooth(-0.5, 0.5, Math.sin(t * (0.1 + q * 0.09) + q * 60) + 0.35)
    c.fillStyle = grey(mix(r.lit * 0.55, r.win * (0.72 + q * 0.28), on))
    c.fillRect(x + wall * (side ? 0.6 : 0.15), y + (9 + floor * 18) * u, wall * 0.28, 9.5 * u)
  }
}

const drawRow = (c, W, H, u, t, r) => {
  const n = Math.ceil(W / 2 / (r.step * u)) + 1
  for (let i = -n; i <= n; i++) {
    const j = i === n ? 0 : i < 0 ? i : i + 1
    const roof = r.roof && j === 0
    const h = (roof ? 56 : r.base + hash(j, r.seed) * r.vary + Math.min(3, Math.abs(j)) * r.lift * 0.34) * u
    const w = (roof ? 66 : r.w) * u
    const x = W / 2 + j * r.step * u - w / 2, y = H - h, wall = w * 0.74
    c.fillStyle = grey(r.lit)
    c.fillRect(x, y, wall, h)
    c.fillStyle = grey(r.dark)
    c.fillRect(x + wall, y, w - wall, h)
    if (r.win && !roof) drawWindows(c, r, j, x, y, wall, u, t)
  }
}

const drop = (c, x, y, R, k) => {
  const tip = y + R * 2.12 + k
  c.beginPath()
  c.arc(x, y, R + k, Math.PI * 0.87, Math.PI * 0.13)
  c.bezierCurveTo(x + R * 0.72 + k, y + R * 1.02, x + R * 0.2 + k, y + R * 1.42, x, tip)
  c.bezierCurveTo(x - R * 0.2 - k, y + R * 1.42, x - R * 0.72 - k, y + R * 1.02, x - (R + k) * 0.918, y + (R + k) * 0.397)
  c.fill()
}

export default {
  still: 2.2,
  paint(c, W, H, t) {
    const u = Math.min(H / 300, W / 320), x = W / 2, roof = H - 56 * u
    const up = 0.5 - 0.5 * Math.cos(t * 0.8)
    for (const r of ROWS) drawRow(c, W, H, u, t, r)
    oval(c, x, roof, 39 * u, 11 * u, 176)
    oval(c, x + mix(3, 8, up) * u, roof + 2 * u, mix(16, 22, up) * u, mix(5, 6.5, up) * u, mix(8, 60, up))
    fade(c, 0, H, 0, H - 44 * u, W, H)
    fade(c, 0, 0, W * 0.24, 0, W, H)
    fade(c, W, 0, W * 0.76, 0, W, H)

    const R = 54 * u, y = H - (212 + up * 12) * u
    c.fillStyle = '#000'
    drop(c, x, y, R, 6 * u)
    c.fillStyle = ramp(c.createRadialGradient(x - R * 0.45, y - R * 0.5, R * 0.05, x - R * 0.1, y, R * 2.5), [0, 255], [0.24, 215], [0.52, 130], [1, 96])
    drop(c, x, y, R, 0)
    disc(c, x + 2.5 * u, y + 3 * u, R * 0.43, 225)
    disc(c, x, y, R * 0.4, 0)
  },
}

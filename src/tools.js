export const TAU = Math.PI * 2
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
export const mix = (a, b, k) => a + (b - a) * k
export const smooth = (a, b, v) => { const k = clamp((v - a) / (b - a), 0, 1); return k * k * (3 - 2 * k) }
export const hash = (x, y = 0) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s) }
export const grey = (v) => { v = clamp(v | 0, 0, 255); return `rgb(${v},${v},${v})` }

export const ramp = (gradient, ...stops) => {
  for (const [at, v] of stops) gradient.addColorStop(at, grey(v))
  return gradient
}

export const fade = (c, x0, y0, x1, y1, W, H) => {
  const g = c.createLinearGradient(x0, y0, x1, y1)
  g.addColorStop(0, '#000')
  g.addColorStop(1, 'rgba(0,0,0,0)')
  c.fillStyle = g
  c.fillRect(0, 0, W + 20, H + 20)
}

export const glow = (c, x, y, from, to, v) => {
  const g = c.createRadialGradient(x, y, from, x, y, to)
  g.addColorStop(0, grey(v))
  g.addColorStop(1, 'rgba(0,0,0,0)')
  c.fillStyle = g
  c.fillRect(x - to, y - to, to * 2, to * 2)
}

export const disc = (c, x, y, r, v) => {
  c.fillStyle = grey(v)
  c.beginPath()
  c.arc(x, y, r, 0, TAU)
  c.fill()
}

export const oval = (c, x, y, rx, ry, v) => {
  c.fillStyle = grey(v)
  c.beginPath()
  c.ellipse(x, y, rx, ry, 0, 0, TAU)
  c.fill()
}

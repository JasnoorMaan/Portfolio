import { clamp, hash, smooth } from './tools.js'

const CHARS = ' .,:;-=+*oxOX#%@'
const LAST = CHARS.length - 1
const INK = '#f0ebe1'
const LEVELS = Float32Array.from({ length: 4097 }, (_, i) => (i / 4096) ** 0.72 * LAST)
const SETTLED = 0.001
const FRAME_MS = 14

export const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const font = document.fonts.load('12px "Xanh Mono"')
const screens = new Set()
let paused = false
let raf = 0
let last = 0

export const isPaused = () => paused || reduced.matches

const loop = (now) => {
  raf = 0
  const live = [...screens].filter((s) => s.visible)
  if (!live.length || isPaused() || document.hidden) { last = 0; return }
  raf = requestAnimationFrame(loop)
  if (last && now - last < FRAME_MS) return
  const dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016
  last = now
  for (const s of live) s.step(dt)
}
const wake = () => { raf ||= requestAnimationFrame(loop) }

export const setPaused = (on) => {
  paused = on
  if (on) for (const s of screens) s.settle()
  wake()
}
document.addEventListener('visibilitychange', wake)
reduced.addEventListener('change', () => { for (const s of screens) s.fit(); wake() })

const drawAtlas = (atlas, cw, ch, px) => {
  atlas.width = cw * CHARS.length
  atlas.height = ch
  const a = atlas.getContext('2d')
  a.font = `${px}px "Xanh Mono", ui-monospace, Menlo, monospace`
  a.textAlign = 'center'
  a.textBaseline = 'middle'
  a.fillStyle = a.strokeStyle = INK
  a.lineWidth = px * 0.035
  ;[...CHARS].forEach((char, i) => {
    a.globalAlpha = 0.34 + 0.66 * (i / LAST)
    a.fillText(char, (i + 0.5) * cw, ch / 2)
    a.strokeText(char, (i + 0.5) * cw, ch / 2)
  })
}

export function mount(canvas, scene, { size, develop, ease = 9 }) {
  const out = canvas.getContext('2d')
  const tiny = document.createElement('canvas')
  const pen = tiny.getContext('2d', { willReadFrequently: true })
  const atlas = document.createElement('canvas')
  let W, H, d, cw, ch, nx, ny, want, have, shown, noise
  let ready = false, t = 0, age = 0, cost = 0, frames = 0

  const paint = (dt) => {
    pen.setTransform(1, 0, 0, 1, 0, 0)
    pen.fillStyle = '#000'
    pen.fillRect(0, 0, nx, ny)
    pen.setTransform(d / cw, 0, 0, d / ch, 0, 0)
    pen.lineCap = 'round'
    scene.paint(pen, W, H, t, dt)
    const { data } = pen.getImageData(0, 0, nx, ny)
    for (let i = 0; i < want.length; i++) want[i] = data[i * 4] / 255
  }

  const print = (dt, snap) => {
    const k = snap ? 1 : 1 - Math.exp(-dt * ease)
    const growing = !snap && age < develop
    const front = (age / develop) * 1.25
    for (let i = 0; i < want.length; i++) {
      const to = growing ? want[i] * smooth(0, 0.25, front - noise[i]) : want[i]
      const gap = to - have[i]
      if (gap < SETTLED && gap > -SETTLED) continue
      const level = LEVELS[((have[i] += gap * k) * 4096 + 0.5) | 0]
      if (Math.abs(level - shown[i]) < 0.62) continue
      const n = (shown[i] = Math.round(level))
      const x = (i % nx) * cw, y = ((i / nx) | 0) * ch
      out.clearRect(x, y, cw, ch)
      if (n) out.drawImage(atlas, n * cw, 0, cw, ch, x, y, cw, ch)
    }
  }

  const frame = (dt, snap) => {
    const start = performance.now()
    if (scene.paint) paint(dt)
    scene.post?.(want, nx, ny, t, dt, cw / d, ch / d)
    print(dt, snap)
    const ms = performance.now() - start
    if (++frames > 10) cost = cost ? cost + (ms - cost) * 0.02 : ms
  }

  const settle = () => {
    if (!ready) return
    age = develop
    const now = t
    if (reduced.matches) t = scene.still
    frame(0, true)
    t = now
  }

  const fit = () => {
    const box = canvas.getBoundingClientRect()
    if (!box.width || !box.height) return
    W = box.width
    H = box.height
    d = Math.min(devicePixelRatio || 1, 2)
    canvas.width = W * d
    canvas.height = H * d
    const px = size(W) * d
    cw = Math.round(px * 0.62)
    ch = Math.round(px * 1.08)
    nx = tiny.width = Math.ceil(canvas.width / cw)
    ny = tiny.height = Math.ceil(canvas.height / ch)
    drawAtlas(atlas, cw, ch, px)
    want = new Float32Array(nx * ny)
    have = new Float32Array(nx * ny)
    shown = new Uint8Array(nx * ny)
    noise = Float32Array.from(want, (_, i) => hash(i % nx, (i / nx) | 0))
    ready = true
    scene.fit?.(W, H)
    if (isPaused()) settle()
    else if (age) frame(0, true)
  }

  const screen = {
    visible: false,
    fit: () => ready && fit(),
    settle,
    step(dt) {
      if (!ready) return
      t += dt
      age += dt
      frame(dt, false)
    },
    get cost() { return cost },
  }
  const sight = new IntersectionObserver((e) => { screen.visible = e.at(-1).isIntersecting; if (screen.visible) wake() }, { threshold: 0.08 })
  const near = new IntersectionObserver((e) => {
    if (!e.at(-1).isIntersecting) return
    near.disconnect()
    new ResizeObserver(fit).observe(canvas)
  }, { rootMargin: '50%' })
  screens.add(screen)
  sight.observe(canvas)
  font.catch(() => {}).then(() => near.observe(canvas))
  return screen
}

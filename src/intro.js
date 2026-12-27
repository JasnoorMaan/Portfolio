import { isPaused } from './ascii.js'

const EM = 100, SHEET = 200, LEFT = 20, BASE = 120
const WAIT = 1500, FLIGHT = 1250, REFILL = 900, STEPS = 40

const measureDot = () => {
  const c = Object.assign(document.createElement('canvas'), { width: SHEET, height: SHEET }).getContext('2d', { willReadFrequently: true })
  c.font = `${EM}px "Xanh Mono"`
  c.fillText('i', LEFT, BASE)
  const { data } = c.getImageData(0, 0, SHEET, SHEET)
  const { fontBoundingBoxAscent: ascent, fontBoundingBoxDescent: descent } = c.measureText('i')
  let top = -1, left = SHEET, right = 0
  for (let y = 0; y < SHEET; y++) {
    let ink = false
    for (let x = 0; x < SHEET; x++) {
      if (data[(y * SHEET + x) * 4 + 3] <= 90) continue
      ink = true
      left = Math.min(left, x)
      right = Math.max(right, x)
    }
    if (ink && top < 0) top = y
    if (!ink && top >= 0) return { ascent, descent, bottom: y - BASE, x: (left + right + 1) / 2 - LEFT, y: (top + y) / 2 - BASE, r: (right - left + 1) / 2 }
  }
}

const arc = (from, to) => {
  const peak = Math.min(from.y, to.y) - Math.min(130, innerHeight * 0.14)
  const bend = 4 * (peak - (from.y + to.y) / 2), size = from.r * 0.8
  return Array.from({ length: STEPS + 1 }, (_, n) => {
    const k = n / STEPS
    const x = from.x + (to.x - from.x) * k
    const y = from.y + (to.y - from.y) * k + bend * k * (1 - k)
    const r = size + (to.r - size) * (1 - (1 - k) ** 2)
    return { transform: `translate(${x}px,${y}px) scale(${r / 50})` }
  })
}

export async function dotTheI(hero, letter, arm) {
  await document.fonts.load(`${EM}px "Xanh Mono"`)
  const dot = measureDot()
  if (!dot) return
  const scale = parseFloat(getComputedStyle(letter).fontSize) / EM
  const baseline = (box) => box.top + (box.height + (dot.ascent - dot.descent) * scale) / 2
  const start = letter.getBoundingClientRect()
  letter.style.clipPath = `inset(${baseline(start) - start.top + (dot.bottom + 3) * scale}px -20px -20px -20px)`
  const reveal = () => { letter.style.clipPath = '' }

  await new Promise((r) => setTimeout(r, WAIT))
  if (scrollY > 200 || document.hidden || isPaused() || document.documentElement.dataset.hero !== 'arm') return reveal()

  const h = hero.getBoundingClientRect(), box = letter.getBoundingClientRect()
  const ball = document.createElement('i')
  ball.className = 'dot'
  hero.append(ball)
  const steps = arc(arm.ball(), { x: box.left - h.left + dot.x * scale, y: baseline(box) - h.top + dot.y * scale, r: dot.r * scale })
  arm.rig.release()
  setTimeout(() => arm.rig.refill(), REFILL)
  await ball.animate(steps, { duration: FLIGHT, easing: 'cubic-bezier(.35,.1,.55,1)', fill: 'both' }).finished.catch(() => {})
  reveal()
  ball.remove()
}

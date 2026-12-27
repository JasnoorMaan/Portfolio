import { reduced } from './ascii.js'
import { clamp, hash } from './tools.js'

const CELL = 12, LEAVE = 620, ARRIVE = 640
const INK = '#f0ebe1', BG = '#131211', MARKS = '.:;=+*oxOX#%@'
const root = document.documentElement
let cover = null

const close = () => {
  cover?.remove()
  cover = null
  root.classList.remove('arriving')
}

const open = () => {
  close()
  const cols = Math.ceil(innerWidth / CELL), rows = Math.ceil(innerHeight / CELL), d = Math.min(devicePixelRatio || 1, 2)
  cover = document.createElement('canvas')
  cover.className = 'cover'
  cover.setAttribute('aria-hidden', 'true')
  cover.width = cols * CELL * d
  cover.height = rows * CELL * d
  cover.style.cssText = `width:${cols * CELL}px;height:${rows * CELL}px`
  const pen = cover.getContext('2d')
  pen.scale(d, d)
  pen.font = '14px "Xanh Mono", ui-monospace, monospace'
  pen.textAlign = 'center'
  pen.textBaseline = 'middle'
  document.body.append(cover)
  return { pen, cols, rows }
}

const drawCell = (pen, x, y, k) => {
  if (k <= 0) return
  const left = x * CELL, top = y * CELL, n = hash(x, y)
  pen.fillStyle = BG
  pen.fillRect(left, top, CELL, CELL)
  if (k >= 1) return
  pen.fillStyle = INK
  if (k < 0.5) {
    pen.globalAlpha = 0.35 + k
    pen.fillText(MARKS[Math.floor((n * 0.4 + k * 1.2) * (MARKS.length - 1))], left + CELL / 2, top + CELL / 2 + 1)
    pen.globalAlpha = 1
  } else if (n > k) {
    const side = n > 0.8 ? CELL : CELL / 2
    pen.fillRect(left, top, side, side)
  }
}

const play = (ms, level, done) => {
  const { pen, cols, rows } = open()
  const mine = cover, start = performance.now()
  const frame = (now) => {
    if (cover !== mine) return
    const p = clamp((now - start) / ms, 0, 1)
    pen.clearRect(0, 0, cols * CELL, rows * CELL)
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) drawCell(pen, x, y, level(p, x, y, cols, rows))
    if (p < 1) requestAnimationFrame(frame)
    else done()
  }
  frame(start)
}

export function leaveThrough(link) {
  link.addEventListener('click', (e) => {
    if (e.defaultPrevented || reduced.matches || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    e.preventDefault()
    const box = link.getBoundingClientRect(), cx = (box.left + box.width / 2) / CELL, cy = (box.top + box.height / 2) / CELL
    const level = (p, x, y, cols, rows) => p >= 1 ? 1 : (p * 1.75 - Math.hypot(x - cx, y - cy) / Math.hypot(cols, rows) - hash(x, y) * 0.12) * 1.7
    play(LEAVE, level, () => { location.href = link.href })
  })
}

export function arrive() {
  const url = new URL(location.href)
  if (url.searchParams.get('from') !== 'asymptotics') return
  url.searchParams.delete('from')
  history.replaceState(history.state, '', url)
  if (reduced.matches) return close()
  play(ARRIVE, (p, x, y, cols, rows) => 1 - (p * 1.9 - (y / rows) * 0.6 - hash(x, y) * 0.2) * 1.4, close)
  root.classList.remove('arriving')
}

addEventListener('pageshow', (e) => { if (e.persisted) close() })

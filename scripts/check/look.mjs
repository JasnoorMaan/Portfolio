import { join } from 'node:path'
import { contrast, decodePng, lum } from './image.mjs'
import { MAX_CLS, OUT, SECTIONS } from './options.mjs'
import { open } from './page.mjs'
import { r2 } from './report.mjs'
import { links, refs, structure } from './content.mjs'
import { touch } from './touch.mjs'

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

export async function shots(hero, width, height) {
  const phone = width < 500
  const s = await open(hero, { width, height, deviceScaleFactor: 2, hasTouch: phone })
  const { page, to } = s
  const t0 = Date.now()
  try {
    const o = await page.evaluate(() => ck.overflow())
    reportOverflow(to, `${width} fresh load`, o)
    await sleep(Math.max(0, 4500 - (Date.now() - t0)))
    await page.screenshot({ path: join(OUT, `${hero}-${width}-hero.png`) })
    to(2).measure(`${width}-hero`)
    await heroPixels(page, to, width)
    await page.evaluate(() => ck.walk(3000))
    await fullShot(page, to, hero, width, 'full')

    const c = await page.evaluate(() => ck.contrast())
    const low = c.rows[0]
    if (!low) to(4).fail(`${width}: no visible text found`)
    else to(4).measure(`${width} lowest ${r2(low.ratio)}:1 of ${c.rows.length}`)
    if (low) to(4).info(`${width}: closest to its limit is ${low.el} at ${r2(low.ratio)}:1, needs ${low.need}`)
    for (const r of c.rows) if (r.ratio < r.need) to(4).fail(`${r.el} ${r.size}: ${r2(r.ratio)}:1, needs ${r.need} (${width})`)
    const pics = c.rows.filter((r) => r.picture)
    if (pics.length) to(4).warn(`${width}: ${pics.length} texts sit on a background image or gradient, which the colour check ignores, e.g. ${pics[0].el}`)
    if (c.hidden.length) to(4).warn(`${width}: ${c.hidden.length} texts still at opacity 0 after scrolling: ${c.hidden.slice(0, 4).join(', ')}`)

    if (phone) await touch(page, to)
    if (width === 1440) { await links(page, to); await structure(page, to); refs[hero].resolve(await page.evaluate((ids) => ck.words(ids), SECTIONS)) }
    reportShift(to, `${width}`, await page.evaluate(() => ({ cls: __m.cls, shifts: __m.shifts })))
  } finally { if (width === 1440) refs[hero].resolve(null); await s.close() }
}

export async function fullShot(page, to, hero, width, kind) {
  const h = await page.evaluate(() => document.documentElement.scrollHeight)
  const path = (suffix) => join(OUT, `${hero}-${width}-${suffix}.png`)
  if (h * 2 <= 16000) await page.screenshot({ path: path(kind), fullPage: true })
  else {
    await page.screenshot({ path: path(kind), fullPage: true, scale: 'css' })
    for (let i = 0; i * 7500 < h; i++) await page.screenshot({ path: path(`${kind}-part${i + 1}`), fullPage: true, clip: { x: 0, y: i * 7500, width, height: Math.min(7500, h - i * 7500) } })
    to(2).info(`${width}-${kind} is ${h}px tall: ${width}-${kind}.png is 1x, the -partN files are 2x`)
  }
  to(2).measure(`${width}-${kind}`)
}

async function heroPixels(page, to, width) {
  const texts = await page.evaluate(() => {
    const root = document.getElementById('top')
    if (!root) return []
    const boxes = ck.canvases().map((c) => c.getBoundingClientRect()), out = []
    for (const n of ck.texts(root)) {
      const el = n.parentElement
      if (!ck.shown(el) || ck.srOnly(el)) continue
      const rects = ck.rects(n).filter((r) => r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth && boxes.some((b) => r.left < b.right && r.right > b.left && r.top < b.bottom && r.bottom > b.top))
      if (!rects.length) continue
      el.setAttribute('data-ck-hide', '')
      out.push({ el: ck.name(el), ink: ck.ink(el), o: ck.opacity(el), need: ck.large(getComputedStyle(el)) ? 3 : 4.5, rects: rects.map((r) => [r.left, r.top, r.right, r.bottom]) })
    }
    const st = document.createElement('style'); st.id = 'ck-hide'
    st.textContent = '[data-ck-hide]{color:transparent!important;-webkit-text-fill-color:transparent!important;-webkit-text-stroke-color:transparent!important;text-decoration-color:transparent!important;transition:none!important}'
    document.head.append(st)
    return out
  })
  try {
    if (!texts.length) return to(4).info(`${width}: no hero text sits over a canvas`)
    const all = texts.flatMap((t) => t.rects)
    const x = Math.floor(Math.min(...all.map((r) => r[0]))), y = Math.floor(Math.min(...all.map((r) => r[1])))
    const clip = { x, y, width: Math.ceil(Math.max(...all.map((r) => r[2]))) - x, height: Math.ceil(Math.max(...all.map((r) => r[3]))) - y }
    for (let shot = 0; shot < 2; shot++) {
      const img = decodePng(await page.screenshot({ clip }))
      const k = img.w / clip.width
      for (const t of texts) {
        const px = []
        for (const [l, top, r, b] of t.rects) {
          for (let j = Math.max(0, Math.floor((top - y) * k)); j < Math.min(img.h, (b - y) * k); j++) {
            for (let i = Math.max(0, Math.floor((l - x) * k)); i < Math.min(img.w, (r - x) * k); i++) {
              const q = (j * img.w + i) * img.bpp, R = img.px[q], G = img.px[q + 1], B = img.px[q + 2]
              px.push([lum(R, G, B), R, G, B])
            }
          }
        }
        px.sort((a, b) => b[0] - a[0])
        const light = lum(...t.ink) > px[px.length >> 1][0], n = Math.max(1, Math.round(px.length / 100))
        const worst = light ? px.slice(0, n) : px.slice(-n)
        const bg = [1, 2, 3].map((c) => worst.reduce((s, p) => s + p[c], 0) / n)
        const a = t.ink[3] * t.o, fg = bg.map((v, c) => t.ink[c] * a + v * (1 - a))
        const ratio = contrast(lum(...fg), lum(...bg))
        if (!(t.ratio < ratio)) { t.ratio = ratio; t.bg = bg.map(Math.round) }
      }
    }
    texts.sort((a, b) => a.ratio - b.ratio)
    to(4).measure(`${width} over canvas ${r2(texts[0].ratio)}:1`)
    for (const t of texts) if (t.ratio < 4.5) to(4).warn(`${width}: over the canvas, ${t.el} drops to ${r2(t.ratio)}:1 against its brightest 1% rgb(${t.bg})${t.need === 3 ? ' (large text, 3:1 is enough)' : ''}`)
  } finally {
    await page.evaluate(() => { document.getElementById('ck-hide')?.remove(); document.querySelectorAll('[data-ck-hide]').forEach((e) => e.removeAttribute('data-ck-hide')) })
  }
}

export function reportOverflow(to, label, o) {
  to(3).measure(`${label} +${o.by}`)
  if (o.by > 0) to(3).fail(`${label}: page is ${o.by}px wider than the ${o.W}px viewport`)
  for (const e of o.out.slice(0, 8)) to(3).fail(`${label}: sticks out: ${e}`)
  for (const e of o.cut.slice(0, 4)) to(3).warn(`${label}: text cut off at the page edge: ${e}`)
}

export function reportShift(to, label, m) {
  to(9).measure(`CLS@${label} ${m.cls.toFixed(4)}`)
  if (m.cls >= MAX_CLS) to(9).fail(`layout shift ${m.cls.toFixed(4)} at ${label}, limit ${MAX_CLS}: ${m.shifts.slice(0, 5).join(' | ')}`)
}

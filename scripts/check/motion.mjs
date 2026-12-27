import { fullShot } from './look.mjs'
import { open } from './page.mjs'

export async function reduced(hero, width, height) {
  const s = await open(hero, { width, height, deviceScaleFactor: 2, reducedMotion: 'reduce' })
  const { page, to } = s
  try {
    await page.evaluate(() => ck.walk(1000))
    await fullShot(page, to, hero, width, 'reduced')
    if (width === 1440) await still(page, to, 'reduced motion')
    const running = await page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running').map((a) => ck.name(a.effect.target)))
    if (running.length) to(10).fail(`reduced motion at ${width}: ${running.length} CSS animations still run: ${[...new Set(running)].slice(0, 4).join(', ')}`)
  } finally { await s.close() }
}

async function still(page, to, label) {
  const rows = await page.evaluate(async () => {
    const left = new Set(ck.canvases()), out = []
    for (const c of ck.canvases()) {
      if (!left.has(c)) continue
      c.scrollIntoView({ block: 'center', behavior: 'instant' })
      await ck.wait(300)
      const now = [...left].filter((k) => k === c || ck.inView(k))
      const a = now.map(ck.pixels)
      await ck.wait(1000)
      now.forEach((k, i) => { const b = ck.pixels(k); left.delete(k); out.push({ name: ck.canvasName(k), same: a[i].hash === b.hash, ink: b.ink }) })
    }
    ck.to(0)
    return out
  })
  if (!rows.length) to(10).fail(`${label}: no canvas on the page`)
  for (const r of rows) {
    if (!r.same) to(10).fail(`${label}: ${r.name} still changes`)
    if (r.ink < 0.001) to(10).fail(`${label}: ${r.name} is blank`)
  }
  to(10).measure(`${label} ${rows.filter((r) => r.same).length}/${rows.length} still`)
  to(10).info(`${label}, share of each canvas drawn: ${rows.map((r) => `${r.name} ${(r.ink * 100).toFixed(1)}%`).join(', ')}`)
}

export async function motion(hero) {
  const s = await open(hero, {})
  const { page, to } = s
  const heroCanvas = () => page.evaluate(() => { window.hc = document.querySelector('#top canvas') || ck.canvases()[0]; return !!hc })
  const moves = () => page.evaluate(async () => { const a = ck.pixels(hc).hash; for (let i = 0; i < 20; i++) { await ck.wait(100); if (ck.pixels(hc).hash !== a) return true } return false })
  const holds = () => page.evaluate(async () => { await ck.wait(300); const c = ck.canvases(), a = c.map((k) => ck.pixels(k).hash), h = ck.pixels(hc).hash; await ck.wait(1000); return { hero: ck.pixels(hc).hash === h, moved: c.filter((k, i) => ck.pixels(k).hash !== a[i]).map(ck.canvasName) } })
  try {
    if (!(await heroCanvas())) return to(10).fail('no hero canvas')
    if (!(await moves())) to(10).fail('the hero canvas does not move to begin with, so the pause checks prove nothing')

    const hide = (h) => page.evaluate((v) => {
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => v })
      Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => (v ? 'hidden' : 'visible') })
      document.dispatchEvent(new Event('visibilitychange', { bubbles: true }))
    }, h)
    await hide(true)
    const hid = await holds()
    if (hid.moved.length) to(10).fail(`tab hidden: still changing: ${hid.moved.join(', ')}`)
    await hide(false)
    if (!(await moves())) to(10).fail('the hero does not start again when the tab is shown')

    const away = await page.evaluate(async () => { ck.to(document.documentElement.scrollHeight); await ck.wait(100); const r = hc.getBoundingClientRect(); return r.bottom <= 0 || r.top >= innerHeight })
    if (!away) to(10).fail('the hero canvas cannot be scrolled off screen')
    const off = await holds()
    if (away && !off.hero) to(10).fail('off screen: the hero canvas keeps drawing')
    await page.evaluate(() => ck.to(0))

    const btn = page.locator('#pause')
    if (!(await btn.count())) return to(10).fail('no #pause button')
    const before = await btn.getAttribute('aria-pressed')
    if (before !== 'false') to(10).fail(`#pause starts with aria-pressed="${before}"`)
    await btn.click({ timeout: 3000 })
    const after = await btn.getAttribute('aria-pressed')
    if (after !== 'true') to(10).fail(`#pause has aria-pressed="${after}" after a click`)
    await still(page, to, 'paused')
    const css = await page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running' && a.effect.getComputedTiming().endTime === Infinity).map((a) => ck.name(a.effect.target)))
    if (css.length) to(10).fail(`paused: endless CSS animations still run: ${css.slice(0, 4).join(', ')}`)
    await btn.click({ timeout: 3000 })
    await page.evaluate(() => ck.to(0))
    if (!(await moves())) to(10).fail('the hero does not start again after a second click on #pause')
    to(10).measure(`hidden tab ${hid.moved.length ? 'moves' : 'still'}, off screen ${off.hero ? 'still' : 'moves'}`)
  } finally { await s.close() }
}

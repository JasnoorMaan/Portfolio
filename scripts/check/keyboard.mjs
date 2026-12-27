import { decodePng } from './image.mjs'
import { open } from './page.mjs'

export async function keyboard(hero) {
  const s = await open(hero, { reducedMotion: 'reduce' })
  const { page, to, load } = s
  try {
    const total = await page.evaluate(() => { window.stops = []; window.want = ck.targets(); window.plain = new Map(want.map((el) => [el, ck.focusStyle(el)])); return want.length })
    const list = []
    let end = ''
    for (let i = 0; i < total * 2 + 10; i++) {
      await page.keyboard.press('Tab')
      const at = await page.evaluate(async () => {
        const el = document.activeElement
        if (!el || el === document.body || el === document.documentElement) return { end: 'left the page' }
        if (stops.includes(el)) return { end: el === stops[0] ? 'wrapped to the start' : `trap: focus returned to ${ck.name(el)}`, trap: el !== stops[0] || stops.length === 1 && want.length > 1 }
        await Promise.race([Promise.all(el.getAnimations({ subtree: true }).map((a) => a.finished.catch(() => {}))), ck.wait(400)])
        await new Promise((r) => __m.raf(() => __m.raf(r)))
        const prev = stops.at(-1)
        stops.push(el)
        const q = [...el.getClientRects()].find((r) => r.width && r.height) || el.getBoundingClientRect()
        const cx = q.left + q.width / 2, cy = q.top + q.height / 2, inside = cx > 0 && cy > 0 && cx < innerWidth && cy < innerHeight
        const top = inside && document.elementFromPoint(cx, cy)
        const st = ck.focusStyle(el), was = plain.get(el) || { outline: '', shadow: '' }, b = el.getBoundingClientRect()
        return {
          name: ck.name(el), inside, size: [q.width, q.height],
          covered: inside && top && !(top === el || el.contains(top) || top.contains(el)) ? ck.name(top) : '',
          order: !prev || !!(prev.compareDocumentPosition(el) & 4), prev: prev && ck.name(prev),
          style: st.outline && st.outline !== was.outline ? `outline ${st.outline}` : st.shadow && st.shadow !== was.shadow ? 'box-shadow' : '',
          box: [b.left, b.top, b.right, b.bottom], vp: [innerWidth, innerHeight],
        }
      })
      if (at.end) { end = at.end; if (at.trap) to(5).fail(at.end); break }
      list.push(at.name)
      if (!at.inside) { to(5).fail(`focus on ${at.name} is outside the viewport`); continue }
      if (!at.order) to(5).fail(`${at.name} comes before ${at.prev} in the document but after it in tab order`)
      if (at.covered) to(5).fail(`${at.name} is covered by ${at.covered} when focused`)
      const [vw, vh] = at.vp, x = Math.max(0, Math.floor(at.box[0] - 8)), y = Math.max(0, Math.floor(at.box[1] - 8))
      const clip = { x, y, width: Math.min(vw, Math.ceil(at.box[2] + 8)) - x, height: Math.min(vh, Math.ceil(at.box[3] + 8)) - y }
      const lit = decodePng(await page.screenshot({ clip }))
      await page.evaluate(async () => { stops.at(-1).blur(); await ck.wait(30); await Promise.race([Promise.all(stops.at(-1).getAnimations({ subtree: true }).map((a) => a.finished.catch(() => {}))), ck.wait(400)]) })
      const dim = decodePng(await page.screenshot({ clip }))
      await page.evaluate(() => stops.at(-1).focus({ preventScroll: true }))
      let changed = 0
      for (let p = 0; p < lit.px.length; p += lit.bpp) if (Math.max(Math.abs(lit.px[p] - dim.px[p]), Math.abs(lit.px[p + 1] - dim.px[p + 1]), Math.abs(lit.px[p + 2] - dim.px[p + 2])) > 60) changed++
      if (changed < Math.max(20, at.size[0] * 0.6)) to(5).fail(`no visible focus indicator on ${at.name} (${changed} pixels change; computed ${at.style || 'no outline or box-shadow'})`)
    }
    if (!end) to(5).fail('Tab never reached the end of the page')
    const missed = await page.evaluate(() => want.filter((el) => !stops.includes(el) && !(el.type === 'radio')).map(ck.name))
    for (const m of missed) to(5).fail(`Tab never reaches ${m}`)
    to(5).measure(`${list.length} stops, ${end || 'no end'}`)
    to(5).info(`stops: ${list.join(' > ')}`)

    await load()
    await page.keyboard.press('Tab')
    const skip = await page.evaluate(() => { const a = document.activeElement, h = a?.getAttribute?.('href') || ''; return { name: a ? ck.name(a) : 'nothing', id: h.startsWith('#') && h.length > 1 ? h.slice(1) : '', there: h.length > 1 && !!document.getElementById(h.slice(1)), skip: /skip/i.test(a?.textContent || '') } })
    if (!skip.id || !skip.skip) to(5).fail(`the first stop is not a skip link: ${skip.name}`)
    else if (!skip.there) to(5).fail(`the skip link points to #${skip.id}, which does not exist`)
    else {
      await page.keyboard.press('Enter')
      await page.waitForFunction((id) => location.hash === `#${id}` || document.activeElement?.id === id, skip.id, { timeout: 2000 }).catch(() => to(5).fail('pressing Enter on the skip link does nothing'))
      await page.keyboard.press('Tab')
      const r = await page.evaluate((id) => { const t = document.getElementById(id), a = document.activeElement; return { ok: a !== t && !!(t.compareDocumentPosition(a) & 4), at: ck.name(a), skipped: want0(a) }; function want0(a) { return ck.targets().indexOf(a) - 1 } }, skip.id)
      if (!r.ok) to(5).fail(`after the skip link, Tab goes to ${r.at}, which is not in #${skip.id}`)
      else to(5).info(`skip link jumps over ${r.skipped} stops to ${r.at}`)
      if (r.ok && r.skipped < 1) to(5).warn('the skip link skips nothing')
    }
  } finally { await s.close() }
}

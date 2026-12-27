import { r2 } from './report.mjs'

export async function touch(page, to) {
  const rows = await page.evaluate(async () => {
    const out = []
    for (const el of ck.targets()) {
      const name = ck.name(el)
      el.scrollIntoView({ block: 'center', behavior: 'instant' })
      let r = el.getBoundingClientRect(), focused = false
      if (r.right <= 0 || r.bottom <= 0 || ck.srOnly(el) || !ck.shown(el)) { el.focus(); focused = true; await ck.wait(300); r = el.getBoundingClientRect() }
      const block = el.closest('p,li,dd,dt,blockquote,figcaption,td,div,section')
      let prose = false
      if (el.matches('a') && getComputedStyle(el).display === 'inline' && block) {
        const rest = block.cloneNode(true); rest.querySelectorAll('a,button').forEach((n) => n.remove())
        prose = ck.norm(rest.textContent).length >= 20
      }
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2
      const hit = (x, y) => { const h = document.elementFromPoint(x, y); return !!h && (h === el || el.contains(h)) }
      const w = r.width >= 43.5 || (hit(cx - 21.5, cy) && hit(cx + 21.5, cy)) ? Math.max(r.width, 44) : r.width
      const h = r.height >= 43.5 || (hit(cx, cy - 21.5) && hit(cx, cy + 21.5)) ? Math.max(r.height, 44) : r.height
      if (focused) el.blur()
      out.push({ name, w, h, prose })
    }
    ck.to(0)
    return out
  })
  const small = rows.filter((r) => !r.prose && (r.w < 43.5 || r.h < 43.5)), prose = rows.filter((r) => r.prose)
  to(6).measure(`${rows.length} targets, ${small.length} too small, ${prose.length} exempt in running text`)
  if (!rows.length) to(6).fail('no interactive elements found')
  for (const r of small) to(6).fail(`${r.name}: ${r2(r.w)}x${r2(r.h)}, needs 44x44`)
  if (prose.length) to(6).info(`exempt as running text: ${prose.map((r) => r.name).join(', ')}`)
}

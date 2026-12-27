import { reportOverflow } from './look.mjs'
import { NAME, WIDTHS } from './options.mjs'
import { open } from './page.mjs'

export async function widths(hero) {
  const s = await open(hero, {})
  const { page, to } = s
  try {
    const seen = []
    for (const [width, height] of WIDTHS) {
      await page.setViewportSize({ width, height })
      await page.evaluate(async () => { ck.to(0); await new Promise((r) => __m.raf(() => __m.raf(r))); await ck.wait(250) })
      reportOverflow(to, `${width}`, await page.evaluate(() => ck.overflow()))
      const ok = await page.waitForFunction((name) => [...document.body.querySelectorAll('*')].some((el) => {
        if (el.closest('script,style,noscript') || !ck.norm(el.textContent).includes(name) || [...el.children].some((c) => ck.norm(c.textContent).includes(name))) return false
        const r = el.getBoundingClientRect()
        return ck.shown(el) && !ck.srOnly(el) && r.width > 1 && r.top >= 0 && r.left >= 0 && r.right <= innerWidth + 0.5 && Math.min(r.bottom, r.top + 40) <= innerHeight
      }), NAME, { timeout: 5000, polling: 100 }).catch(() => null)
      if (ok) seen.push(width)
      else to(8).fail(`"${NAME}" is not visible in the first viewport at ${width}x${height}`)
    }
    to(8).measure(`name visible at ${seen.join('/') || 'no width'}`)
  } finally { await s.close() }
}

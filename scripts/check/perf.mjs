import { reportShift } from './look.mjs'
import { MAX_BYTES } from './options.mjs'
import { open } from './page.mjs'
import { kb, r2 } from './report.mjs'

export async function perf(hero) {
  const types = {}, kind = new Map()
  let bytes = 0, vite = false
  const s = await open(hero, {
    prep: async (page, context) => {
      const cdp = await context.newCDPSession(page)
      await cdp.send('Network.enable')
      cdp.on('Network.responseReceived', (e) => { kind.set(e.requestId, e.type); if (e.response.url.includes('/@vite/client')) vite = true })
      cdp.on('Network.loadingFinished', (e) => { const t = kind.get(e.requestId) || 'Other'; types[t] = (types[t] || 0) + e.encodedDataLength; bytes += e.encodedDataLength })
    },
  })
  const { page, to } = s
  try {
    const f = await page.evaluate(async () => {
      const gaps = []
      __m.long.length = 0
      __m.on = true
      await new Promise((done) => { let first, prev; const tick = (t) => { first ??= t; if (prev) gaps.push(t - prev); prev = t; t - first < 3000 ? __m.raf(tick) : done() }; __m.raf(tick) })
      __m.on = false
      return { gaps, work: [...__m.work.values()], long: [...__m.long] }
    })
    await page.evaluate(() => ck.walk(300))
    const m = await page.evaluate(() => ({ cls: __m.cls, shifts: __m.shifts, lcp: __m.lcp }))
    const stat = (a) => { if (!a.length) return 'none'; const b = [...a].sort((x, y) => x - y); return `${r2(a.reduce((x, y) => x + y, 0) / a.length)}/${r2(b[Math.min(b.length - 1, Math.floor(b.length * 0.95))])}ms` }
    to(9).measure(`${kb(bytes)} cold`)
    reportShift(to, '1440 with scroll', m)
    to(9).measure(`LCP ${m.lcp ? `${Math.round(m.lcp.ms)}ms (${m.lcp.el})` : 'none'}`)
    to(9).info('headless, indicative only')
    to(9).info(`bytes: ${Object.entries(types).sort((a, b) => b[1] - a[1]).map(([t, b]) => `${t} ${kb(b)}`).join(', ')}`)
    to(9).info(`hero over 3s, mean/p95: frame work ${stat(f.work)}, frame interval ${stat(f.gaps)}, long tasks ${f.long.length}${f.long.length ? ` (${f.long.join(', ')}ms)` : ''}`)
    if (vite) to(9).warn('this is the Vite dev server: sizes are unminified; run against the built site for real ones')
    if (bytes > MAX_BYTES) to(9).fail(`cold load transfers ${kb(bytes)}, limit ${kb(MAX_BYTES)}`)
  } finally { await s.close() }
}

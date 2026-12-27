import { createRequire } from 'node:module'
import { helpers, early } from './inpage.mjs'
import { BASE, ORIGIN } from './options.mjs'
import { on } from './report.mjs'

const { chromium } = createRequire(`${process.env.PW_DIR || process.cwd()}/`)('playwright')
export const browser = await chromium.launch({ args: [`--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE ${new URL(BASE).hostname}`] })

export async function open(hero, { width = 1440, height = 900, prep, ...ctx } = {}) {
  const to = on(hero)
  const context = await browser.newContext({ viewport: { width, height }, reducedMotion: 'no-preference', ...ctx })
  await context.addInitScript(early)
  const page = await context.newPage()
  let closing = false
  const local = (u) => /^(data|blob|about):/.test(u) || new URL(u).origin === ORIGIN
  page.on('console', (m) => {
    if (!['error', 'warning'].includes(m.type()) || /ReadPixels|willReadFrequently/.test(m.text())) return
    if (/ERR_NAME_NOT_RESOLVED|ERR_BLOCKED|Failed to load resource/.test(m.text())) return
    to(1).fail(`console ${m.type()}: ${m.text().slice(0, 300)}`)
  })
  page.on('pageerror', (e) => to(1).fail(`page error: ${String(e.stack || e).split('\n').slice(0, 2).join(' ')}`))
  page.on('request', (r) => { if (!local(r.url())) to(1).fail(`request to another origin: ${r.url()}`) })
  page.on('requestfailed', (r) => { if (!closing && local(r.url())) to(1).fail(`request failed: ${r.url()} (${r.failure()?.errorText})`) })
  page.on('response', (r) => { if (r.status() >= 400) to(1).fail(`HTTP ${r.status()}: ${r.url()}`) })
  const url = new URL(BASE); url.searchParams.set('hero', hero)
  const load = async (until = 'load') => {
    const res = await page.goto(url.href, { waitUntil: until, timeout: 15000 })
    if (!res.ok()) throw new Error(`${url.href} answered ${res.status()}`)
    if (ctx.javaScriptEnabled !== false) {
      await page.evaluate(() => document.fonts.ready.then(() => 0))
    }
    await page.evaluate(helpers)
  }
  await prep?.(page, context)
  await load(ctx.javaScriptEnabled === false ? 'load' : prep ? 'networkidle' : 'load')
  return { page, context, to, load, close: async () => { closing = true; await context.close() } }
}

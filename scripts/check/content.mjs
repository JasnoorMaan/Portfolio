import { pngSize } from './image.mjs'
import { BASE, H1, HEROES, LINKS, ORIGIN, SECTIONS, TWIN } from './options.mjs'
import { open } from './page.mjs'

export const refs = Object.fromEntries(HEROES.map((h) => { let resolve; const p = new Promise((r) => (resolve = r)); return [h, { p, resolve }] }))

export async function links(page, to) {
  const rows = await page.evaluate(() => [...document.querySelectorAll('a[href],area[href]')].map((a) => ({ href: a.getAttribute('href'), name: ck.name(a) })))
  const found = new Set()
  for (const { href, name } of rows) {
    if (href.startsWith('#')) {
      if (href === '#' || !(await page.evaluate((id) => !!document.getElementById(id), decodeURIComponent(href.slice(1))))) to(7).fail(`${name}: no element with id "${href.slice(1)}"`)
      continue
    }
    let u
    try { u = new URL(href, BASE) } catch { to(7).fail(`${name}: does not parse: ${href}`); continue }
    if (u.protocol === 'mailto:') {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(decodeURIComponent(u.pathname))) to(7).fail(`${name}: bad address: ${href}`)
    } else if (u.origin === ORIGIN) {
      const res = await fetch(u)
      await res.body?.cancel()
      if (!res.ok) to(7).fail(`${name}: ${href} answers ${res.status}`)
      continue
    } else if (u.protocol !== 'https:' && href !== TWIN) to(7).fail(`${name}: not https: ${href}`)
    found.add(href)
    if (!LINKS.includes(href)) to(7).fail(`unexpected link: ${href} (${name})`)
  }
  for (const l of LINKS) if (!found.has(l)) to(7).fail(`missing link: ${l}`)
  to(7).measure(`${rows.length} links, ${LINKS.filter((l) => found.has(l)).length}/${LINKS.length} expected ones present`)
  to(7).info(`hrefs: ${[...new Set(rows.map((r) => r.href))].join('  ')}`)
}

export async function structure(page, to) {
  const s = await page.evaluate((ids) => {
    const meta = (n) => document.querySelector(`meta[name="${n}"],meta[property="${n}"]`)?.content?.trim() || ''
    const named = (el) => !!(el.getAttribute('aria-label')?.trim() || (el.getAttribute('aria-labelledby') || '').split(/\s+/).some((i) => i && ck.norm(document.getElementById(i)?.textContent)))
    return {
      h1: [...document.querySelectorAll('h1')].map((h) => [ck.norm(h.textContent), ck.norm(h.innerText)]),
      heads: [...document.querySelectorAll('h1,h2,h3,h4,h5,h6')].map((h) => [+h.nodeName[1], ck.name(h)]),
      missing: ids.filter((i) => !document.getElementById(i)),
      hero: document.documentElement.dataset.hero,
      lang: document.documentElement.lang, title: document.title.trim(),
      canonical: document.querySelector('link[rel=canonical]')?.href || '',
      metas: Object.fromEntries(['description', 'og:title', 'og:description', 'og:image', 'viewport', 'theme-color'].map((n) => [n, meta(n)])),
      canvases: [...document.querySelectorAll('canvas')].filter((c) => !c.closest('[aria-hidden=true]') && !(c.getAttribute('role') && named(c))).map((c) => `${ck.canvasName(c)} (role ${c.getAttribute('role') || 'none'}, ${named(c) ? 'named' : 'no name'})`),
      total: document.querySelectorAll('canvas').length,
    }
  }, SECTIONS)
  const bad = (m) => to(8).fail(m)
  if (s.h1.length !== 1) bad(`${s.h1.length} h1 elements`)
  else if (!s.h1[0].includes(H1)) bad(`h1 reads "${s.h1[0][0]}"`)
  if (s.hero !== new URL(page.url()).searchParams.get('hero')) bad(`html data-hero is "${s.hero}"`)
  for (const id of s.missing) bad(`no section #${id}`)
  s.heads.forEach(([l, name], i) => { const was = i ? s.heads[i - 1][0] : 0; if (l > was + 1) bad(`heading level jumps from h${was} to h${l} at ${name}`) })
  if (!s.lang) bad('html has no lang')
  if (!s.title) bad('no title')
  for (const [k, v] of Object.entries(s.metas)) if (!v) bad(`no ${k}`)
  for (const c of s.canvases) bad(`canvas needs a role and label, or aria-hidden: ${c}`)
  let size = null
  if (s.metas['og:image']) {
    const u = new URL(s.metas['og:image'], page.url())
    const res = await fetch(new URL(u.pathname, ORIGIN))
    size = res.ok ? pngSize(Buffer.from(await res.arrayBuffer())) : null
    if (!size) bad(`og:image ${u.pathname} is not a PNG on this server (HTTP ${res.status})`)
    else if (size[0] !== 1200 || size[1] !== 630) bad(`og:image is ${size.join('x')}, needs 1200x630`)
  }
  to(8).measure(`h1 "${s.h1[0]?.[0] ?? ''}", ${s.heads.length} headings, ${s.total} canvases, og:image ${size ? size.join('x') : 'missing'}`)
  to(8).info(`canonical: ${s.canonical || 'none'}; title: ${s.title}`)
}

export async function noScript(hero) {
  const s = await open(hero, { javaScriptEnabled: false })
  const { page, to } = s
  let have, bad, h1
  try {
    ({ have, bad, h1 } = await page.evaluate(([ids, links]) => ({
      have: ck.words(ids),
      h1: [...document.querySelectorAll('h1')].filter((h) => ck.shown(h)).map((h) => ck.norm(h.textContent)),
      bad: links.filter((l) => ![...document.querySelectorAll('a[href]')].some((a) => a.getAttribute('href') === l && ck.shown(a) && a.getClientRects().length)),
    }), [SECTIONS, LINKS]))
  } finally { await s.close() }
  if (!h1.includes(H1)) to(11).fail(`h1 is not visible or differs: "${h1.join('", "')}"`)
  for (const l of bad) to(11).fail(`link missing or invisible: ${l}`)
  return async () => {
    const ref = await refs[hero].p
    let total = 0
    for (const id of SECTIONS) {
      total += have[id]?.length || 0
      if (!have[id]?.length) { to(11).fail(`#${id} shows no text`); continue }
      if (!ref?.[id]) continue
      const left = [...have[id]], gone = ref[id].filter((w) => { const i = left.indexOf(w); if (i < 0) return true; left.splice(i, 1); return false })
      if (gone.length > ref[id].length * 0.1) to(11).fail(`#${id} loses ${gone.length} of ${ref[id].length} words: "${gone.slice(0, 12).join(' ')}"`)
      else if (gone.length) to(11).warn(`#${id} loses ${gone.length} words: "${gone.slice(0, 12).join(' ')}"`)
    }
    if (!ref) to(11).warn('not compared with the scripted page (that task did not run)')
    to(11).measure(`${total} words visible, ${LINKS.length - bad.length}/${LINKS.length} links visible`)
  }
}

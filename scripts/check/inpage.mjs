export function early() {
  const m = (window.__m = { cls: 0, shifts: [], lcp: null, long: [], work: new Map(), on: false })
  const watch = (type, fn) => { try { new PerformanceObserver((l) => l.getEntries().forEach(fn)).observe({ type, buffered: true }) } catch {} }
  watch('layout-shift', (e) => {
    if (e.hadRecentInput) return
    m.cls += e.value
    m.shifts.push(`${e.value.toFixed(4)} at ${Math.round(e.startTime)}ms: ${e.sources.map((s) => { const n = s.node; return n ? (n.id ? `#${n.id}` : n.nodeName.toLowerCase() + (n.className && n.className.split ? `.${n.className.split(' ')[0]}` : '')) : '?' }).slice(0, 3).join(', ')}`)
  })
  watch('largest-contentful-paint', (e) => { m.lcp = { ms: e.startTime, el: e.element ? e.element.nodeName.toLowerCase() : '?' } })
  watch('longtask', (e) => m.long.push(Math.round(e.duration)))
  const raf = window.requestAnimationFrame.bind(window)
  m.raf = raf
  window.requestAnimationFrame = (cb) => raf((t) => {
    if (!m.on) return cb(t)
    const s = performance.now()
    try { cb(t) } finally { m.work.set(t, (m.work.get(t) || 0) + performance.now() - s) }
  })
}

export function helpers() {
  if (window.ck) return
  const ck = (window.ck = {})
  const norm = (ck.norm = (s) => (s || '').replace(/\s+/g, ' ').trim())
  ck.name = (el) => {
    const t = norm(el.textContent || el.getAttribute('aria-label')).slice(0, 32)
    return el.nodeName.toLowerCase() + (el.id ? `#${el.id}` : el.classList[0] ? `.${el.classList[0]}` : '') + (t ? ` "${t}"` : '')
  }
  ck.opacity = (el) => { let o = 1; for (; el; el = el.parentElement) o *= parseFloat(getComputedStyle(el).opacity); return o }
  ck.shown = (el) => el.checkVisibility({ visibilityProperty: true, contentVisibilityAuto: true }) && ck.opacity(el) > 0.1
  ck.srOnly = (el) => {
    for (; el && el !== document.body; el = el.parentElement) {
      const c = getComputedStyle(el), r = el.getBoundingClientRect()
      if (/inset\((50|100)%/.test(c.clipPath) || (c.position === 'absolute' && /^rect\((0|1)px,? (0|1)px,? (0|1)px,? (0|1)px\)$/.test(c.clip))) return true
      if (c.overflow !== 'visible' && c.display !== 'inline' && (r.width <= 1 || r.height <= 1)) return true
    }
    return false
  }
  ck.texts = (root, skip = 'script,style,noscript,canvas,template,title') => {
    const out = [], w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
    for (let n; (n = w.nextNode());) if (norm(n.data) && !n.parentElement.closest(skip)) out.push(n)
    return out
  }
  ck.rects = (node) => { const r = document.createRange(); r.selectNodeContents(node); return [...r.getClientRects()].filter((q) => q.width > 0.5 && q.height > 0.5) }
  const dot = document.createElement('canvas'); dot.width = dot.height = 1
  const pen = dot.getContext('2d', { willReadFrequently: true })
  ck.rgba = (css) => { pen.clearRect(0, 0, 1, 1); pen.fillStyle = '#000'; pen.fillStyle = css; pen.fillRect(0, 0, 1, 1); const d = pen.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255] }
  ck.over = (a, b, o = 1) => { const k = a[3] * o; return [0, 1, 2].map((i) => a[i] * k + b[i] * (1 - k)).concat(1) }
  ck.ground = (el) => {
    const layers = []
    let picture = false, base = [255, 255, 255, 1]
    for (; el; el = el.parentElement) {
      const c = getComputedStyle(el), b = ck.rgba(c.backgroundColor)
      if (c.backgroundImage !== 'none') picture = true
      if (b[3] > 0.99) { base = b; break }
      if (b[3] > 0) layers.push(b)
    }
    return { color: layers.reverse().reduce((under, l) => ck.over(l, under), base), picture }
  }
  const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 }
  const lum = (c) => 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2])
  ck.ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05) }
  ck.ink = (el) => { const c = getComputedStyle(el); return ck.rgba(c.webkitTextFillColor || c.color) }
  ck.large = (c) => { const s = parseFloat(c.fontSize); return s >= 24 || (s >= 18.66 && +c.fontWeight >= 700) }

  ck.contrast = () => {
    const rows = [], hidden = [], seen = new Set()
    for (const n of ck.texts(document.body)) {
      const el = n.parentElement
      if (seen.has(el)) continue
      seen.add(el)
      if (!el.checkVisibility({ visibilityProperty: true }) || ck.srOnly(el) || !ck.rects(n).length) continue
      const o = ck.opacity(el)
      if (o < 0.02) { hidden.push(ck.name(el)); continue }
      const c = getComputedStyle(el), bg = ck.ground(el), fg = ck.over(ck.ink(el), bg.color, o)
      rows.push({ el: ck.name(el), ratio: ck.ratio(fg, bg.color), need: ck.large(c) ? 3 : 4.5, size: c.fontSize, picture: bg.picture })
    }
    return { rows: rows.sort((a, b) => a.ratio / a.need - b.ratio / b.need), hidden }
  }

  ck.overflow = () => {
    const root = document.documentElement, W = root.clientWidth, out = [], cut = []
    for (const el of document.body.querySelectorAll('*')) {
      const r = el.getBoundingClientRect()
      if (!r.width || !r.height || r.right <= 0 || (r.right <= W + 0.5 && r.left >= -0.5)) continue
      if (!el.checkVisibility()) continue
      let clip = null
      for (let p = el.parentElement, fixed = getComputedStyle(el).position === 'fixed'; p && !fixed; p = p.parentElement) {
        const c = getComputedStyle(p)
        if (c.overflowX !== 'visible' && (p === document.body || p === root || p.getBoundingClientRect().right <= W + 0.5)) { clip = p; break }
        fixed = c.position === 'fixed'
      }
      const label = `${ck.name(el)} spans ${Math.round(r.left)}..${Math.round(r.right)}`
      if (!clip) out.push(label)
      else if ((clip === document.body || clip === root) && [...el.childNodes].some((n) => n.nodeType === 3 && norm(n.data))) cut.push(label)
    }
    return { by: root.scrollWidth - W, out, cut, W }
  }

  ck.TARGETS = 'a[href],area[href],button,input:not([type=hidden]),select,textarea,summary,[tabindex],[role=button],[role=link],[contenteditable=true]'
  ck.targets = () => [...document.querySelectorAll(ck.TARGETS)].filter((el) => !el.disabled && !el.closest('[inert]') && el.tabIndex >= 0 && el.checkVisibility({ visibilityProperty: true }))

  ck.focusStyle = (el) => {
    const c = getComputedStyle(el)
    const outline = c.outlineStyle !== 'none' && parseFloat(c.outlineWidth) > 0 && ck.rgba(c.outlineColor)[3] > 0.05
    return { outline: outline ? `${c.outlineStyle} ${c.outlineWidth} ${c.outlineColor}` : '', shadow: c.boxShadow === 'none' ? '' : c.boxShadow }
  }

  const copy = document.createElement('canvas'), cc = copy.getContext('2d', { willReadFrequently: true })
  ck.pixels = (c) => {
    if (!c.width || !c.height) return { hash: 0, ink: 0 }
    copy.width = c.width; copy.height = c.height
    cc.drawImage(c, 0, 0)
    const d = new Uint32Array(cc.getImageData(0, 0, c.width, c.height).data.buffer)
    let h = 2166136261, diff = 0
    for (let i = 0; i < d.length; i++) { h = Math.imul(h ^ d[i], 16777619); if (d[i] !== d[0]) diff++ }
    return { hash: h >>> 0, ink: diff / d.length }
  }
  const small = document.createElement('canvas'); small.width = small.height = 48
  const sc = small.getContext('2d', { willReadFrequently: true })
  ck.weight = (c) => {
    if (!c.width || !c.height) return 0
    sc.clearRect(0, 0, 48, 48); sc.drawImage(c, 0, 0, 48, 48)
    const d = sc.getImageData(0, 0, 48, 48).data
    let s = 0
    for (let i = 0; i < d.length; i += 4) s += (d[i] + d[i + 1] + d[i + 2]) * d[i + 3]
    return s / (48 * 48 * 765 * 255)
  }
  ck.canvases = () => [...document.querySelectorAll('canvas')].filter((c) => { const r = c.getBoundingClientRect(); return r.width && r.height && c.checkVisibility({ visibilityProperty: true }) })
  ck.inView = (el) => { const r = el.getBoundingClientRect(); return Math.min(r.bottom, innerHeight) - Math.max(r.top, 0) > Math.min(r.height, innerHeight) * 0.15 }
  ck.canvasName = (c) => { const all = [...document.querySelectorAll('canvas')]; return c.id ? `#${c.id}` : `canvas ${all.indexOf(c) + 1} in #${c.closest('section[id],header[id],main[id],[id]')?.id || '?'}` }
  const wait = (ck.wait = (ms) => new Promise((r) => setTimeout(r, ms)))

  const done = new Set()
  ck.settle = async (cap = 3000) => {
    const fresh = ck.canvases().filter((c) => ck.inView(c) && !done.has(c))
    const t0 = performance.now(), hist = []
    while (fresh.length && performance.now() - t0 < cap) {
      await wait(150)
      hist.push(fresh.map(ck.weight))
      if (performance.now() - t0 < 1000 || hist.length < 5) continue
      const last = hist.slice(-5)
      if (fresh.every((_, i) => { const v = last.map((h) => h[i]), hi = Math.max(...v); return hi > 0 && (hi - Math.min(...v)) / hi < 0.04 })) break
    }
    fresh.forEach((c) => done.add(c))
    const ends = document.getAnimations().filter((a) => a.playState === 'running' && a.effect?.getComputedTiming().endTime < 3000).map((a) => a.finished.catch(() => {}))
    await Promise.race([Promise.all(ends), wait(1500)])
  }
  ck.to = (y) => scrollTo({ top: y, behavior: 'instant' })
  ck.walk = async (cap) => {
    for (let y = 0; ; y += innerHeight * 0.6) {
      ck.to(y)
      await wait(80)
      await ck.settle(cap)
      if (y + innerHeight >= document.documentElement.scrollHeight) break
    }
    ck.to(0)
    await wait(150)
  }
  ck.words = (ids) => Object.fromEntries(ids.map((id) => {
    const root = document.getElementById(id)
    return [id, root && ck.texts(root, 'script,style,noscript,canvas,template,button,#meter').filter((n) => ck.shown(n.parentElement) && ck.rects(n).length).map((n) => norm(n.data)).join(' ').split(' ').filter(Boolean)]
  }))
}

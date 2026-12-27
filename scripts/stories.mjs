import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const source = fileURLToPath(new URL('../content/stories/', import.meta.url))
const target = fileURLToPath(new URL('../stories/', import.meta.url))

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

const inline = (s) => s.split(/(`[^`]+`)/).map((x) => x.startsWith('`') && x.length > 2
  ? `<code>${esc(x.slice(1, -1))}</code>`
  : esc(x).replace(/\*([^*]+)\*/g, '<em>$1</em>')).join('')

const render = (body, h) => body.trim().split(/\n{2,}/).map((b) => {
  if (b.startsWith('## ')) return `<h${h}>${inline(b.slice(3))}</h${h}>`
  if (b.startsWith('- ')) return `<ul>${b.split(/\n(?=- )/).map((l) => `<li>${inline(l.slice(2))}</li>`).join('')}</ul>`
  return `<p>${inline(b)}</p>`
}).join('\n')

const parse = (file) => {
  const [, head, body] = readFileSync(source + file, 'utf8').match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/)
  const meta = Object.fromEntries(head.split('\n').map((l) => [l.slice(0, l.indexOf(':')).trim(), l.slice(l.indexOf(':') + 1).trim()]))
  return { slug: file.slice(0, -3), ...meta, draft: meta.status !== 'published', body }
}

export const readStories = (drafts) => (existsSync(source) ? readdirSync(source) : []).filter((f) => f.endsWith('.md')).map(parse)
  .filter((s) => drafts || !s.draft).sort((a, b) => a.order - b.order)

export const storyList = (stories) => stories.map((s) => `<li><a href="./stories/${s.slug}.html"><h3>${esc(s.title)}</h3><p>${esc(s.summary)}</p><p class="note">${esc(s.kind)}${s.draft ? '. Draft.' : ''}</p></a></li>`).join('\n')

export const article = (s, h = 1) => `<h${h}>${esc(s.title)}</h${h}>
<p class="note">${esc(s.kind)}${s.draft ? '. Draft, still being edited.' : ''}</p>
${render(s.body, h + 1)}`

const page = (s) => `<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<title>${esc(s.title)}</title>
<meta name="description" content="${esc(s.summary)}">
${s.draft ? '<meta name="robots" content="noindex">\n' : ''}<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="theme-color" content="#131211">
<link rel="icon" href="../favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="../src/style.css">
</head><body>
<nav class="wrap" aria-label="Main"><a class="name" href="../index.html">Jasnoor Singh Maan</a><div><a href="../index.html#stories">All stories</a></div></nav>
<main class="wrap"><article class="story">${article(s)}</article></main>
</body></html>
`

export function writeStories(drafts) {
  const stories = readStories(drafts)
  rmSync(target, { recursive: true, force: true })
  mkdirSync(target)
  for (const s of stories) writeFileSync(`${target}${s.slug}.html`, page(s))
  return { stories, pages: stories.map((s) => `${target}${s.slug}.html`) }
}

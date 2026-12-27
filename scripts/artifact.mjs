import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import settings from '../site.config.js'
import { article, readStories } from './stories.mjs'

const root = fileURLToPath(new URL('..', import.meta.url))
const site = `${root}dist-local/`, out = `${root}.run/artifact.html`
const script = readFileSync(site + 'assets/' + readdirSync(site + 'assets').find((f) => f.endsWith('.js')), 'utf8').replace(/<\/script/g, '<\\/script')
const fonts = '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Hanken+Grotesk:wght@400..500&family=Xanh+Mono&display=swap">'
const sheetCss = '<style>.sheet{display:none}.sheet:target{display:block;position:fixed;inset:0;z-index:30;overflow:auto;background:var(--bg)}</style>'
const sheets = readStories(true).map((s) => `<div class="sheet" id="story-${s.slug}"><nav class="wrap" aria-label="Story"><a class="name" href="#stories">Back to stories</a></nav><div class="wrap"><article class="story">${article(s, 2)}</article></div></div>`).join('\n')

const html = readFileSync(site + 'index.html', 'utf8')
  .replace(/@font-face\s*\{[^}]*woff2[^}]*\}\s*/g, '')
  .replace(/<link rel="(preload|icon)"[^>]*>\n?/g, '')
  .replace(/<meta property="og:image[^>]*>\n?/g, '')
  .replace(/<script type="module"[^>]*><\/script>\n?/g, '')
  .replaceAll(settings.local.asymptotics, settings.production.asymptotics)
  .replace(/class="btn handover"/g, 'class="btn"').replace(/ ?class="handover"/g, '')
  .replace(/href="\.\/stories\/([\w-]+)\.html"/g, 'href="#story-$1"')
  .replace('</head>', () => `${fonts}\n${sheetCss}\n</head>`)
  .replace('</body>', () => `${sheets}\n<script type="module">\n${script}\n</script>\n</body>`)
writeFileSync(out, html)
console.log(`${out} ${Math.round(html.length / 1024)} KB`)

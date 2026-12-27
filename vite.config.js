import { fileURLToPath } from 'node:url'
import { storyList, writeStories } from './scripts/stories.mjs'
import settings from './site.config.js'

const fill = (site, stories) => {
  const base = site.portfolio.replace(/\/+$/, '')
  const blocks = { stories: stories.length > 0, switcher: site.heroSwitcher }
  const values = {
    asymptotics: `${site.asymptotics}/?from=portfolio`,
    cluster: site.clusterText,
    stories: storyList(stories),
    hero: site.defaultHero,
    share: base ? `${base}/og.png` : './og.png',
    canonical: base ? `<link rel="canonical" href="${base}/">\n<meta property="og:url" content="${base}/">` : '',
  }
  return {
    name: 'fill',
    transformIndexHtml: {
      order: 'pre',
      handler: (html) => html
        .replace(/\{\{#(\w+)\}\}([\s\S]*?)\{\{\/\1\}\}\n?/g, (_, name, body) => blocks[name] ? body : '')
        .replace(/\{\{(\w+)\}\}/g, (_, name) => values[name]),
    },
  }
}

const inlineCss = {
  name: 'inline-css',
  enforce: 'post',
  generateBundle(_, bundle) {
    const page = bundle['index.html']
    page.source = page.source.replace(/<link rel="stylesheet"[^>]*href="\.\/([^"]+)">/, (_, file) => {
      const css = String(bundle[file].source).replaceAll('url(./', 'url(./assets/')
      return `<style>${css.trim()}</style>`
    })
  },
}

export default ({ mode }) => {
  const live = mode === 'production'
  const site = live ? settings.production : settings.local
  const { stories, pages } = writeStories(site.drafts)
  const address = { host: '127.0.0.1', port: 5331, strictPort: true }
  return {
    base: './',
    plugins: [fill(site, stories), inlineCss],
    server: address,
    preview: address,
    build: {
      target: 'es2022',
      outDir: live ? 'dist' : 'dist-local',
      emptyOutDir: true,
      assetsInlineLimit: 0,
      modulePreload: false,
      rolldownOptions: { input: [fileURLToPath(new URL('index.html', import.meta.url)), ...pages] },
    },
  }
}

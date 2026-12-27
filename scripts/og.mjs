import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'

const { chromium } = createRequire(`${process.env.PW_DIR || process.cwd()}/`)('playwright')
const layout = '.switch,.tools,.acts,nav div{display:none!important}.hero{min-height:630px!important}[data-hero=arm] h1{font-size:128px!important}[data-hero=arm] .stage{padding-block:0 40px!important}.intro{margin-top:26px!important}.name{font-size:34px!important}nav{padding-top:28px!important}'

const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 })
await page.goto('http://127.0.0.1:5331/?hero=arm')
await page.addStyleTag({ content: layout })
await page.waitForTimeout(5200)
await page.screenshot({ path: fileURLToPath(new URL('../public/og.png', import.meta.url)) })
await browser.close()

import { mkdirSync } from 'node:fs'
import { noScript, refs } from './check/content.mjs'
import { keyboard } from './check/keyboard.mjs'
import { shots } from './check/look.mjs'
import { motion, reduced } from './check/motion.mjs'
import { BASE, HEROES, MAX_PAGES, ONLY, OUT } from './check/options.mjs'
import { browser } from './check/page.mjs'
import { perf } from './check/perf.mjs'
import { on, report } from './check/report.mjs'
import { widths } from './check/widths.mjs'

const wanted = (list) => !ONLY || list.some((n) => ONLY.includes(n))
const start = Date.now()
mkdirSync(OUT, { recursive: true })
const answers = await fetch(BASE).then((r) => r.body?.cancel()).then(() => true, () => false)
if (!answers) {
  console.error(`Nothing answers at ${BASE}. Start the site first.`)
  await browser.close()
  process.exit(1)
}

async function run(task) {
  if (process.env.TIMES) task.t = Date.now()
  try { const later = await task.run(); if (later) after.push(later) } catch (e) {
    for (const n of task.checks) on(task.hero)(n).fail(`"${task.name}" stopped: ${String(e.message || e).split('\n')[0]}`)
  }
  if (process.env.TIMES) console.log(`  ${task.hero} ${task.name}: ${((Date.now() - task.t) / 1000).toFixed(1)}s`)
}
const after = []
const solo = [], queue = []
for (const hero of HEROES) {
  const add = (to, name, checks, fn) => { if (wanted(checks)) to.push({ hero, name, checks, run: fn }) }
  add(solo, 'performance', [1, 9], () => perf(hero))
  add(queue, 'shots 1440', [1, 2, 3, 4, 7, 8, 9, 11], () => shots(hero, 1440, 900))
  add(queue, 'shots 375', [1, 2, 3, 4, 6, 9], () => shots(hero, 375, 812))
  add(queue, 'shots 1024', [1, 2, 3, 4, 9], () => shots(hero, 1024, 768))
  add(queue, 'motion', [1, 10], () => motion(hero))
  add(queue, 'reduced 1440', [1, 2, 10], () => reduced(hero, 1440, 900))
  add(queue, 'keyboard', [1, 5], () => keyboard(hero))
  add(queue, 'widths', [1, 3, 8], () => widths(hero))
  add(queue, 'reduced 375', [1, 2, 10], () => reduced(hero, 375, 812))
  add(queue, 'no JavaScript', [1, 11], () => noScript(hero))
}
try {
  for (const t of solo) await run(t)
  await Promise.all(Array.from({ length: MAX_PAGES }, async () => { for (let t; (t = queue.shift());) await run(t) }))
  for (const hero of HEROES) refs[hero].resolve(null)
  for (const fn of after) await fn()
} finally { await browser.close() }

const failed = report()
console.log(`\n${failed ? `${failed} failed` : 'all passed'} in ${((Date.now() - start) / 1000).toFixed(1)}s; screenshots in ${OUT}`)
process.exit(failed ? 1 : 0)

import { CHECKS, HEROES, ONLY } from './options.mjs'

export const kb = (b) => `${(b / 1024).toFixed(1)}KB`
export const r2 = (n) => Math.round(n * 100) / 100

const book = new Map()
const entry = (n, hero) => {
  const k = `${n}/${hero}`
  if (!book.has(k)) book.set(k, { fails: new Map(), warns: new Map(), info: [], measured: [] })
  return book.get(k)
}
const count = (map, msg) => map.set(msg, (map.get(msg) || 0) + 1)
export const on = (hero) => (n) => ({
  fail: (m) => count(entry(n, hero).fails, m),
  warn: (m) => count(entry(n, hero).warns, m),
  info: (m) => entry(n, hero).info.push(m),
  measure: (m) => entry(n, hero).measured.push(m),
})

export function report() {
  let failed = 0
  for (const n of Object.keys(CHECKS).map(Number)) {
    if (ONLY && !ONLY.includes(n)) continue
    for (const hero of HEROES) {
      const r = entry(n, hero)
      if (n === 1 && !r.fails.size) r.measured.push('0 problems')
      if (!r.measured.length && !r.fails.size) r.fails.set('nothing was measured', 1)
      if (r.fails.size) failed++
      console.log(`${r.fails.size ? 'FAIL' : 'PASS'}  ${n}. ${CHECKS[n]} [${hero}]: ${r.measured.join(', ') || `${r.fails.size} problems`}`)
      const say = (tag, map) => { for (const [m, c] of map) console.log(`      ${tag} ${m}${c > 1 ? ` (x${c})` : ''}`) }
      say('x', r.fails)
      say('warn', r.warns)
      for (const m of r.info) console.log(`      - ${m}`)
    }
  }
  return failed
}

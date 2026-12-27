import { isPaused, mount, setPaused } from './ascii.js'
import { showMeter } from './meter.js'
import armScene from './scenes/arm.js'
import waterScene from './scenes/water.js'

const METER_EVERY = 2
const root = document.documentElement
const $ = (s) => document.querySelector(s)
const hero = $('.hero'), field = $('#field'), toss = $('#toss'), picks = document.querySelectorAll('[data-pick]')
const variants = {
  arm: {
    scene: armScene(hero, $('#slot')),
    toss: 'Toss the ball',
    label: 'A robotic arm balancing a ball, drawn in text characters. It follows the cursor, and a click tosses the ball.',
  },
  water: {
    scene: waterScene(hero, $('#slot')),
    toss: 'Toss the moon',
    label: 'A small robotic arm on the horizon holding up the moon over still water, drawn in text characters. It follows the cursor, and the water ripples.',
  },
}
const scene = () => variants[root.dataset.hero].scene
let clock = 0, metered = 0

const view = mount(field, {
  get still() { return scene().still },
  fit: (W, H) => scene().fit(W, H),
  paint(c, W, H, t, dt) {
    clock = t
    if (view.cost && dt && t - metered > METER_EVERY) {
      metered = t
      showMeter($('#meter'), view.cost)
    }
    scene().paint(c, W, H, t, dt)
  },
  post: (...grid) => scene().post?.(...grid),
}, { size: (W) => (W < 600 ? 7 : W < 1000 ? 8 : 10), develop: 1.8 })

const choose = (name) => {
  root.dataset.hero = name
  field.setAttribute('aria-label', variants[name].label)
  toss.textContent = variants[name].toss
  for (const b of picks) b.setAttribute('aria-pressed', b.dataset.pick === name)
  view.fit()
}

const pick = (e) => {
  const name = e.currentTarget.dataset.pick
  choose(name)
  const url = new URL(location.href)
  url.searchParams.set('hero', name)
  try { history.replaceState(null, '', url) } catch {}
}

const at = (e) => {
  const box = field.getBoundingClientRect()
  return [e.clientX - box.left, e.clientY - box.top]
}

export const arm = variants.arm.scene

export const startHero = () => {
  choose(root.dataset.hero)
  for (const b of picks) b.addEventListener('click', pick)
  hero.addEventListener('pointermove', (e) => { if (!isPaused()) scene().point(...at(e), clock) }, { passive: true })
  hero.addEventListener('pointerleave', () => scene().leave())
  hero.addEventListener('click', (e) => { if (!isPaused() && !e.target.closest('a,button')) scene().toss(...at(e)) })
  toss.addEventListener('click', () => { if (!isPaused()) scene().toss(0, 0) })
  $('#pause').addEventListener('click', (e) => {
    const on = !isPaused()
    e.currentTarget.setAttribute('aria-pressed', on)
    toss.disabled = on
    setPaused(on)
  })
}

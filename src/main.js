import { mount, reduced } from './ascii.js'
import { arrive, leaveThrough } from './handover.js'
import { arm, startHero } from './hero.js'
import { dotTheI } from './intro.js'
import coin from './scenes/coin.js'
import dawn from './scenes/dawn.js'
import pin from './scenes/pin.js'
import rack from './scenes/rack.js'

const $ = (s) => document.querySelector(s)
const pictures = { pin, coin, rack }

arrive()
document.querySelectorAll('a.handover').forEach(leaveThrough)
startHero()
if (!reduced.matches && document.documentElement.dataset.hero === 'arm') dotTheI($('.hero'), $('#i'), arm)

for (const c of document.querySelectorAll('[data-scene]')) mount(c, pictures[c.dataset.scene], { size: (W) => (W < 500 ? 7 : W < 800 ? 8.5 : 10), develop: 2.4 })
mount($('#dawn'), dawn, { size: (W) => (W < 600 ? 8 : 11), develop: 2, ease: 4 })

$('#copy').addEventListener('click', async ({ currentTarget: button }) => {
  const copied = await navigator.clipboard.writeText('jasnoormwork@gmail.com').then(() => true, () => false)
  button.textContent = copied ? 'Email copied' : 'Select the address to copy'
  setTimeout(() => { button.textContent = 'Copy email' }, 2200)
})

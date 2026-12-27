import { fileURLToPath } from 'node:url'

const argv = process.argv.slice(2)
const take = (name, size) => {
  const i = argv.indexOf(name)
  return i < 0 ? null : argv.splice(i, size).at(-1)
}

export const OUT = take('--out', 2) || fileURLToPath(new URL('../../.run/shots', import.meta.url))
export const ONLY = take('--only', 2)?.split(',').map(Number)
export const HEROES = take('--hero', 2)?.split(',') || ['arm', 'water']
const LOCAL = !take('--production', 1)
export const BASE = new URL(argv[0] || 'http://127.0.0.1:5331/').href
export const ORIGIN = new URL(BASE).origin
export const MAX_PAGES = 3
export const SECTIONS = ['top', 'work', 'wiingy', 'projects', 'skills', 'contact']
export const H1 = 'i build performant systems'
export const NAME = 'Jasnoor Singh Maan'
export const WIDTHS = [[320, 568], [375, 812], [768, 1024], [1024, 768], [1440, 900]]
export const MAX_BYTES = 300 * 1024
export const MAX_CLS = 0.02
export const TWIN = 'http://localhost:5301/?from=portfolio'
export const LINKS = [
  'https://scenes.asymptotics.tech',
  'https://ripl.asymptotics.tech',
  LOCAL ? TWIN : 'https://asymptotics.tech/?from=portfolio',
  'https://leetcode.com/u/jasnoormxxn/',
  'https://codeforces.com/profile/jayden1000',
  'https://atcoder.jp/users/electric1',
  'https://github.com/JasnoorMaan',
  'https://www.linkedin.com/in/jasnoormaan/',
  'https://x.com/mxxnJasnoor',
  'https://drive.google.com/drive/folders/1IFp6BQH80ZFqRxpmrogoRPPSiBK94Pjj?usp=drive_link',
  'https://www.linkedin.com/posts/jasnoormaan_exciting-news-i-am-thrilled-to-share-activity-7112457586146222080-0BGU',
  'https://www.linkedin.com/posts/jasnoormaan_robotics-winners-technology-activity-7041029077217992704-WgTB',
  'mailto:jasnoormwork@gmail.com',
]
export const CHECKS = {
  1: 'console and network', 2: 'screenshots', 3: 'horizontal overflow', 4: 'text contrast', 5: 'keyboard',
  6: 'touch targets', 7: 'links', 8: 'structure', 9: 'performance', 10: 'motion control', 11: 'no JavaScript',
}

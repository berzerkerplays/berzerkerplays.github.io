import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const path = join(root, 'public/data/tracker.json')
const tracker = JSON.parse(readFileSync(path, 'utf8'))

const LOOKALIKE = {
  '\u039B': 'A',
  '\u0413': 'R',
  '\u039E': 'E',
  '\u03A6': 'O',
  '\u0418': 'N',
  '\u25CE': 'O',
}

function normalize(name) {
  return String(name)
    .replace(/^\s*\[?\s*BERZ\s*\]?\s*/i, '')
    .split('')
    .map((char) => LOOKALIKE[char] ?? char)
    .join('')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '')
}

const seeds = [
  { name: 'berzerkerplaysyt', month: 7, day: 7 },
  { name: 'berzerkerplaysbr', month: 7, day: 7 },
  { name: 'MegaSquid93', month: 12, day: 1, honorable: true },
  { name: 'Captain Cone', month: 12, day: 4 },
  { name: 'Daddy Squirrel', month: 12, day: 4, honorable: true },
  { name: 'Doge_Jab', month: 12, day: 8 },
  { name: 'Kirito (Rito)', month: 12, day: 10 },
  { name: 'VALCOR 2.0', month: 5, day: 15 },
  { name: 'ARDEX', month: 12, day: 22 },
  { name: 'Unkn0wn_Us3r', month: 12, day: 23, unconfirmed: true },
  { name: 'Destroyer2373', month: 12, day: 28 },
  { name: 'SInIsterAdamYT', month: 12, day: 28 },
  { name: 'DarkBot', month: 1, day: 1 },
  { name: 'Revived', month: 1, day: 8 },
  { name: 'Aspectros', month: 1, day: 13 },
  { name: 'D\u039B\u0413K \u25CE M\u039BTT\u039E\u0413', month: 1, day: 15 },
]

const aliases = {
  EPSILON: ['\u039EP V\u03A6\u0418 D\u03A6\u03A6M', 'EP Von Doom'],
  TRASH: ['Victor Von Doom'],
  'VALCOR 2.0': ['Valcor Von Doom'],
  LegoLover: ['Lego Von Doom'],
  'That Squirrel': ['That Nutcracker'],
  'Facility OP': ['Facility_Op'],
  'Mr.MACARONI': ['Mr. MACARONI'],
  'Lonely Reaper': ['Lonely Reaper'],
  Aspectros: ['Aspectoes'],
  Revived: ['Alex the Top Gamer'],
}

const members = [...tracker.rosters.champions, ...tracker.rosters.academy]
for (const member of members) {
  if (aliases[member.name]) member.aliases = aliases[member.name]
}

const birthdaysOnly = []
for (const seed of seeds) {
  const birthday = {
    month: seed.month,
    day: seed.day,
    ...(seed.unconfirmed ? { unconfirmed: true } : {}),
    ...(seed.note ? { note: seed.note } : {}),
    ...(seed.honorable ? { honorable: true } : {}),
  }
  const member = members.find((entry) => normalize(entry.name) === normalize(seed.name))
  if (member) member.birthday = birthday
  else birthdaysOnly.push({ name: seed.name, ...birthday })
}

tracker.birthdaysOnly = birthdaysOnly
writeFileSync(path, `${JSON.stringify(tracker, null, 2)}\n`)
console.log(`Seeded birthdays. birthdaysOnly: ${birthdaysOnly.map((entry) => entry.name).join(', ')}`)

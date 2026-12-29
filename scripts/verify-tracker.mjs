import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const tracker = JSON.parse(readFileSync(join(root, 'public/data/tracker.json'), 'utf8'))
const expectedNames = [
  'berzerkerplaysyt',
  'berzerkerplaysbr',
  'D\u039b\u0413K \u25ce M\u039bTT\u039e\u0413',
  'EPSILON',
  'Mordingi',
  'Aspectros',
  'TRASH',
  'VALCOR 2.0',
  'Kichi',
  'LegoLover',
  'That Squirrel',
  'Unkn0wn_Us3r',
  'Lonely Reaper',
  'Destroyer2373',
  'Mr.MACARONI',
  'Facility OP',
  'Doge_Jab',
  'Pilot 69L183',
  'SKULLCRUSHER',
  'Flawless Radiant',
  'FENEX',
  'Some1',
  '\u03a9IM OK:<',
  '[K-o-m-a]',
  'THEKING11',
  'DarkBot',
  'Phoenix',
  'kobeymew',
  'infinity9069',
  'Revived',
  'Aytugs',
  'ytfallenk1ng',
  'Luna!',
  'Rudeltaktik',
  'I Will Conquire',
]
const actualNames = tracker.rosters.champions.map((member) => member.name)

if (actualNames.length !== 35) {
  throw new Error(`Expected 35 champions, found ${actualNames.length}`)
}
if (JSON.stringify(actualNames) !== JSON.stringify(expectedNames)) {
  throw new Error(`Champion order mismatch:\n${actualNames.join(', ')}`)
}
if (tracker.rosters.champions.some((member) => member.name === 'Demeter')) {
  throw new Error('Demeter should be off the active CHOZEN roster')
}
const pending = tracker.pendingInvites ?? []
if (pending.length !== 1 || pending[0].name !== 'Demeter' || pending[0].pilotId !== 'UT87E4' || pending[0].status !== 'Pending invite') {
  throw new Error('Demeter should be in pendingInvites with Pending invite status')
}
if (!Array.isArray(tracker.rosters.academy)) {
  throw new Error('CHOZEN ACADEMY roster is missing')
}
if (tracker.creatorPilotId !== '1PNBLE') {
  throw new Error('Creator Pilot ID should be 1PNBLE')
}
const trackerText = JSON.stringify(tracker)
if (/giovani/i.test(trackerText)) {
  throw new Error('Tracker data must not contain a personal name')
}
const yt = tracker.rosters.champions.find((entry) => entry.pilotId === 'G348XD')
const br = tracker.rosters.champions.find((entry) => entry.pilotId === '1PNBLE')
if (!yt || yt.notes !== 'BERZ personal account') {
  throw new Error('G348XD notes should be BERZ personal account')
}
if (!br || br.notes !== 'BERZ mentor account') {
  throw new Error('1PNBLE notes should be BERZ mentor account')
}
const omega = tracker.rosters.champions.find((entry) => entry.pilotId === 'VDUYZ1')
if (!omega || omega.name !== '\u03a9IM OK:<' || omega.trophies !== 5013 || omega.rank !== 'Rookie') {
  throw new Error('Omega member seed is wrong')
}
const luna = tracker.rosters.champions.find((entry) => entry.name === 'Luna!')
if (!luna || luna.pilotId !== 'EO0SUS' || luna.trophies !== 7870 || luna.rank !== 'Rookie') {
  throw new Error('Luna seed is wrong')
}
const darkBot770 = tracker.rosters.academy.find((entry) => entry.name === 'DarkBot770')
if (!darkBot770 || darkBot770.altOf !== 'darkbot') {
  throw new Error('DarkBot770 should be an alt of DarkBot on CHOZEN ACADEMY')
}
if (darkBot770.birthday) {
  throw new Error('Alt accounts should not keep a separate birthday')
}
const darkMatter = tracker.rosters.champions.find((entry) => entry.id === 'd-k-m-tt')
if (darkMatter?.altOf) {
  throw new Error('DARK MATTER should not be marked as an alt')
}
const revived = tracker.rosters.champions.find((entry) => entry.name === 'Revived')
if (!revived?.aliases?.includes('Alex the Top Gamer')) {
  throw new Error('Revived should list Alex the Top Gamer as an alias')
}
if ((tracker.birthdaysOnly ?? []).some((entry) => entry.name === 'Alex the Top Gamer')) {
  throw new Error('Alex the Top Gamer should not remain in birthdaysOnly')
}

const pilots = {
  berzerkerplaysyt: 'G348XD',
  berzerkerplaysbr: '1PNBLE',
  'D\u039b\u0413K \u25ce M\u039bTT\u039e\u0413': 'GYA0X2',
  EPSILON: 'RCFGFE',
  Mordingi: 'LOLIR4',
  Aspectros: 'DJYVR2',
  TRASH: 'SXDUCE',
  'VALCOR 2.0': '3D9JAX',
  Kichi: '7OL5BC',
  LegoLover: '9ME9XP',
  'That Squirrel': 'AYFW9E',
  'Unkn0wn_Us3r': 'FUWKEE',
  'Lonely Reaper': 'P6DIKZ',
  Destroyer2373: 'N0MK4H',
  'Mr.MACARONI': 'J93GNX',
  'Facility OP': 'NUK78T',
  Doge_Jab: '1JHFDZ',
  'Pilot 69L183': '69L183',
  SKULLCRUSHER: '2GXOB1',
  'Flawless Radiant': 'SILPY7',
  FENEX: 'P3S0R1',
  Some1: '1NGTUJ',
  '\u03a9IM OK:<': 'VDUYZ1',
  '[K-o-m-a]': 'KZ7A3V',
  THEKING11: '1OFFON',
  DarkBot: '87QAO3',
  Phoenix: 'WZG9L8',
  kobeymew: 'ITMLJE',
  infinity9069: 'DIP91T',
  Revived: 'IT7LV3',
  Aytugs: 'MG3WH6',
  ytfallenk1ng: 'D4IFFZ',
  'Luna!': 'EO0SUS',
  Rudeltaktik: 'E2ZDUY',
  'I Will Conquire': '60OO57',
}
for (const [name, pilotId] of Object.entries(pilots)) {
  const member = tracker.rosters.champions.find((entry) => entry.name === name)
  if (!member || member.pilotId !== pilotId) {
    throw new Error(`Pilot ID mismatch for ${name}`)
  }
}

const phoenix = tracker.rosters.champions.find((entry) => entry.name === 'Phoenix')
if (phoenix.discordName !== 'phoenlwr_990100' || phoenix.discordUserId !== '1505187505664688189') {
  throw new Error('Phoenix Discord mapping is wrong')
}

const epsilon = tracker.rosters.champions.find((entry) => entry.name === 'EPSILON')
if (epsilon.thoriumContributed !== 4500 || epsilon.thoriumAdjustment !== 900 || epsilon.inGameThorium !== 3600) {
  throw new Error('EPSILON thorium formula was not parsed')
}

const season = tracker.season
if (
  season.seasonStart !== '2026-11-30' ||
  season.seasonEnd !== '2027-01-01' ||
  season.trophiesPerDay !== 58 ||
  season.thoriumPerDay !== 150 ||
  season.seasonTrophyTarget !== 1800 ||
  season.seasonThoriumTarget !== 3500
) {
  throw new Error('Season settings do not match clan defaults')
}

const DAY_MS = 86400000
function localMidnight(iso) {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d).getTime()
}
function todayIso(now = new Date()) {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
}
function daysInclusive(from, to) {
  return Math.floor((localMidnight(to) - localMidnight(from)) / DAY_MS) + 1
}

const today = todayIso()
const [startYear, startMonth, startDay] = season.seasonStart.split('-').map(Number)
const [endYear, endMonth, endDay] = season.seasonEnd.split('-').map(Number)
const seasonStartMs = Date.UTC(startYear, startMonth - 1, startDay + 1)
const seasonEndMs = Date.UTC(endYear, endMonth - 1, endDay)
const totalSeasonDays = Math.max(1, Math.round((seasonEndMs - seasonStartMs) / DAY_MS))
const nowMs = Date.now()
let seasonDaysPassed = 0
if (nowMs >= seasonEndMs) seasonDaysPassed = totalSeasonDays
else if (nowMs > seasonStartMs) seasonDaysPassed = Math.min(totalSeasonDays, Math.floor((nowMs - seasonStartMs) / DAY_MS) + 1)
const seasonDaysLeft = Math.max(0, totalSeasonDays - seasonDaysPassed)

console.log(`Today ${today} | season day ${seasonDaysPassed} | days left ${seasonDaysLeft}`)
for (const [index, member] of tracker.rosters.champions.entries()) {
  const daysInClan = daysInclusive(member.joinDate, today)
  const owedDaysTotal = Math.min(daysInClan + seasonDaysLeft, totalSeasonDays)
  const rawRequired = Math.min((owedDaysTotal * season.seasonThoriumTarget) / totalSeasonDays, season.seasonThoriumTarget)
  const totalRequired = Math.min(Math.ceil(rawRequired / 50) * 50, season.seasonThoriumTarget)
  const rawOwed = Math.max(0, totalRequired - member.thoriumContributed)
  const owed = rawOwed <= 0 ? 0 : Math.ceil(rawOwed / 50) * 50
  const years = Math.floor(daysInClan / 365)
  const badge = years <= 0 ? '⭐' : years === 1 ? '🔥 1Y' : years === 2 ? '💎 2Y' : `👑 ${years}Y`
  console.log(
    `${String(index + 1).padStart(2, '0')} ${member.name} | days ${daysInClan}${badge} | trophies ${member.trophies} | thorium ${member.thoriumContributed} | owed ${owed} | pilot ${member.pilotId || '-'}`,
  )
}

if (Object.keys(tracker.discordUserMap).length < 130) {
  throw new Error('Discord user map is incomplete')
}

console.log('Tracker seed verification passed.')

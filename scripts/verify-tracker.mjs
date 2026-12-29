import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const tracker = JSON.parse(readFileSync(join(root, 'public/data/tracker.json'), 'utf8'))
const champions = JSON.parse(readFileSync(join(root, 'scripts/champions_reorder_payload.json'), 'utf8'))

const expectedNames = champions.map((row) => row[2])
const actualNames = tracker.rosters.champions.map((member) => member.name)

if (actualNames.length !== 34) {
  throw new Error(`Expected 34 champions, found ${actualNames.length}`)
}
if (JSON.stringify(actualNames) !== JSON.stringify(expectedNames)) {
  throw new Error(`Champion order mismatch:\n${actualNames.join(', ')}`)
}
if (!Array.isArray(tracker.rosters.academy)) {
  throw new Error('CHOZEN ACADEMY roster is missing')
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
  berzerkerplaysyt: '1PNBLE',
  TRASH: 'SXDUCE',
  'VALCOR 2.0': '3D9JAX',
  'That Squirrel': 'AYFW9E',
  Phoenix: 'WZG9L8',
  Demeter: 'UT87E4',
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
  season.trophiesPerDay !== 60 ||
  season.thoriumPerDay !== 150 ||
  season.seasonTrophyTarget !== 1800 ||
  season.seasonThoriumTarget !== 4500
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
const seasonDaysPassed = Math.max(0, daysInclusive(season.seasonStart, today))
const totalSeasonDays = Math.ceil(season.seasonThoriumTarget / season.thoriumPerDay)
const seasonDaysLeft = Math.max(0, totalSeasonDays - seasonDaysPassed)

console.log(`Today ${today} | season day ${seasonDaysPassed} | days left ${seasonDaysLeft}`)
for (const [index, member] of tracker.rosters.champions.entries()) {
  const daysInClan = daysInclusive(member.joinDate, today)
  const owedDaysTotal = Math.min(daysInClan + seasonDaysLeft, totalSeasonDays)
  const totalRequired = Math.min(owedDaysTotal * season.thoriumPerDay, season.seasonThoriumTarget)
  const owed = Math.max(0, totalRequired - member.thoriumContributed)
  const badge = daysInClan > 730 ? '🔥' : daysInClan > 365 ? '🚀' : daysInClan > 100 ? '⭐️' : ''
  console.log(
    `${String(index + 1).padStart(2, '0')} ${member.name} | days ${daysInClan}${badge} | trophies ${member.trophies} | thorium ${member.thoriumContributed} | owed ${owed} | pilot ${member.pilotId || '-'}`,
  )
}

if (Object.keys(tracker.discordUserMap).length < 130) {
  throw new Error('Discord user map is incomplete')
}

console.log('Tracker seed verification passed.')

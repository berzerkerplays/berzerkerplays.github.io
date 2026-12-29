import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const champions = JSON.parse(readFileSync(join(root, 'scripts/champions_reorder_payload.json'), 'utf8'))
const discordUserMap = JSON.parse(readFileSync(join(root, 'scripts/discord_usermap.json'), 'utf8'))

const PILOT_IDS = {
  berzerkerplaysyt: '1PNBLE',
  TRASH: 'SXDUCE',
  'VALCOR 2.0': '3D9JAX',
  'That Squirrel': 'AYFW9E',
  Phoenix: 'WZG9L8',
  Demeter: 'UT87E4',
}

function toIsoDate(mdy) {
  const [month, day, year] = String(mdy).split('/').map(Number)
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

function slugify(name) {
  return String(name)
    .normalize('NFKD')
    .replace(/[^\w]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .toLowerCase() || 'member'
}

function parseThorium(raw) {
  if (typeof raw === 'number' && Number.isFinite(raw)) {
    return { thoriumContributed: raw }
  }
  const text = String(raw ?? '').trim()
  if (!text) return { thoriumContributed: 0 }
  if (text.startsWith('=')) {
    const match = text.slice(1).match(/^\s*(-?\d+(?:\.\d+)?)\s*\+\s*(-?\d+(?:\.\d+)?)\s*$/)
    if (!match) {
      throw new Error(`Unsupported thorium formula: ${text}`)
    }
    const thoriumAdjustment = Number(match[1])
    const inGameThorium = Number(match[2])
    return {
      thoriumContributed: thoriumAdjustment + inGameThorium,
      thoriumAdjustment,
      inGameThorium,
    }
  }
  const numeric = Number(text)
  if (!Number.isFinite(numeric)) {
    throw new Error(`Invalid thorium value: ${text}`)
  }
  return { thoriumContributed: numeric }
}

function notesToString(notes) {
  if (notes === null || notes === undefined || notes === '') return ''
  return String(notes)
}

const usedIds = new Set()
function uniqueId(name) {
  const base = slugify(name)
  let id = base
  let n = 2
  while (usedIds.has(id)) {
    id = `${base}-${n}`
    n += 1
  }
  usedIds.add(id)
  return id
}

const championsRoster = champions.map((row) => {
  const [joinDate, , name, discordName, trophies, thorium, , , notes] = row
  const parsed = parseThorium(thorium)
  const discord = String(discordName ?? '')
  const member = {
    id: uniqueId(name),
    name: String(name),
    pilotId: PILOT_IDS[name] ?? '',
    discordName: discord,
    discordUserId: discord ? (discordUserMap[discord] ?? '') : '',
    joinDate: toIsoDate(joinDate),
    trophies: Number(trophies) || 0,
    thoriumContributed: parsed.thoriumContributed,
    notes: notesToString(notes),
  }
  if (parsed.thoriumAdjustment !== undefined) {
    member.thoriumAdjustment = parsed.thoriumAdjustment
    member.inGameThorium = parsed.inGameThorium
  }
  return member
})

if (championsRoster.length !== 34) {
  throw new Error(`Expected 34 CHAMPIONS members, got ${championsRoster.length}`)
}

const phoenix = championsRoster.find((m) => m.name === 'Phoenix')
if (!phoenix || phoenix.pilotId !== 'WZG9L8' || phoenix.discordUserId !== '1505187505664688189') {
  throw new Error('Phoenix seed data is incomplete')
}

const tracker = {
  clanName: 'BERZ GANG',
  clanTag: 'CHOZEN CLAN',
  game: 'War Robots',
  siteUrl: 'https://berzerkerplays.github.io/',
  webshopUrl: 'https://wr.my.games/BERZERKERPLAYSWR',
  updatedAt: new Date().toISOString(),
  season: {
    seasonStart: '2026-11-30',
    seasonEnd: '2027-01-01',
    trophiesPerDay: 58,
    thoriumPerDay: 150,
    seasonTrophyTarget: 1800,
    seasonThoriumTarget: 3500,
  },
  discordUserMap,
  calendar: {
    events: [
      { id: 'clan-meeting', title: 'Clan Meeting Trophy Count!', type: 'meeting', repeat: 'weekly', weekdays: [3, 5], time: '15:10', timeZone: 'America/Los_Angeles' },
      { id: 'officer-meeting', title: 'Officer Meeting', type: 'officer', repeat: 'weekly', weekdays: [5], time: '16:00', timeZone: 'America/Los_Angeles' },
      { id: 'livestream-extermination', title: 'BERZ Livestream Extermination', type: 'livestream', repeat: 'weekly', weekdays: [3], time: '18:00', timeZone: 'America/Los_Angeles' },
      { id: 'livestream', title: 'BERZ Livestream', type: 'livestream', repeat: 'weekly', weekdays: [6], time: '08:00', timeZone: 'America/Los_Angeles' },
    ],
  },
  rosters: {
    champions: championsRoster,
    academy: [],
  },
}

const outPath = join(root, 'public/data/tracker.json')
mkdirSync(dirname(outPath), { recursive: true })
try {
  const previous = JSON.parse(readFileSync(outPath, 'utf8'))
  const previousMembers = [
    ...(previous.rosters?.champions || []),
    ...(previous.rosters?.academy || []),
    ...(previous.pendingInvites || []),
    ...(previous.formerMembers || []),
  ]
  const restore = (member) => {
    if (member.cardPhoto) return member
    const pilot = String(member.pilotId || '').trim().toUpperCase()
    const discord = String(member.discordUserId || '').trim()
    const match =
      previousMembers.find((entry) => entry.cardPhoto && pilot && String(entry.pilotId || '').trim().toUpperCase() === pilot) ||
      previousMembers.find((entry) => entry.cardPhoto && discord && String(entry.discordUserId || '').trim() === discord)
    return match?.cardPhoto ? { ...member, cardPhoto: match.cardPhoto } : member
  }
  tracker.rosters.champions = tracker.rosters.champions.map(restore)
  tracker.rosters.academy = tracker.rosters.academy.map(restore)
} catch {
  // First seed has no previous tracker to preserve.
}
writeFileSync(outPath, `${JSON.stringify(tracker, null, 2)}\n`)
console.log(`Wrote ${championsRoster.length} CHAMPIONS and ${Object.keys(discordUserMap).length} Discord IDs to ${outPath}`)

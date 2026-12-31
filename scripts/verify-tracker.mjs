import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const tracker = JSON.parse(readFileSync(join(root, 'public/data/tracker.json'), 'utf8'))

function fail(message) {
  throw new Error(message)
}

function assertMember(member, roster) {
  if (!member || typeof member !== 'object') fail(`${roster} has a broken member row`)
  if (!member.id || typeof member.id !== 'string') fail(`${roster} member is missing an id`)
  if (!member.name || typeof member.name !== 'string') fail(`${roster} member ${member.id} is missing a name`)
  if (typeof member.trophies !== 'number' || Number.isNaN(member.trophies)) {
    fail(`${member.name} is missing a trophy number`)
  }
  if (typeof member.thoriumContributed !== 'number' || Number.isNaN(member.thoriumContributed)) {
    fail(`${member.name} is missing a Thorium number`)
  }
  if (typeof member.joinDate !== 'string' || !member.joinDate) fail(`${member.name} is missing a join date`)
  if (typeof member.notes !== 'string') fail(`${member.name} is missing notes`)
}

if (!tracker || typeof tracker !== 'object') fail('tracker.json is not an object')
if (!tracker.season || typeof tracker.season !== 'object') fail('Season settings are missing')
if (!tracker.season.seasonStart || !tracker.season.seasonEnd) fail('Season start and end dates are required')
if (typeof tracker.season.seasonThoriumTarget !== 'number') fail('Season Thorium target is missing')
if (!tracker.rosters || !Array.isArray(tracker.rosters.champions) || !Array.isArray(tracker.rosters.academy)) {
  fail('CHOZEN and CHOZEN ACADEMY rosters are required')
}
if (!tracker.discordUserMap || typeof tracker.discordUserMap !== 'object') fail('discordUserMap is missing')

const ids = new Set()
for (const roster of ['champions', 'academy']) {
  for (const member of tracker.rosters[roster]) {
    assertMember(member, roster)
    if (ids.has(member.id)) fail(`Duplicate member id ${member.id}`)
    ids.add(member.id)
  }
}

for (const member of tracker.pendingInvites ?? []) assertMember(member, 'pendingInvites')
for (const member of tracker.formerMembers ?? []) {
  if (!member?.id || !member?.name) fail('Former member is missing an id or name')
}

const trackerText = JSON.stringify(tracker)
if (/giovani/i.test(trackerText)) fail('Tracker data must not contain a personal name')

console.log(
  `Tracker data verification passed. CHOZEN ${tracker.rosters.champions.length} · ACADEMY ${tracker.rosters.academy.length}`,
)

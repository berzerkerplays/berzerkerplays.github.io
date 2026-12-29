import { attachKnownCardPhoto, preserveCardPhotos } from './cardPhotos'
import { cloneTracker, emptyMember, newMemberId, todayIso } from './calculations'
import { findBirthdayOnlyIndex, matchMember, normalizeName } from './matching'
import { applyInGameThorium, applyThoriumAdjustment } from './thorium'
import type {
  ApplyDiffRow,
  Birthday,
  Member,
  RosterKey,
  TrackerData,
  TrackerUpdate,
  UpdateEntry,
} from './types'

function rosterFromTab(tab: UpdateEntry['tab']): RosterKey {
  if (!tab) return 'champions'
  return String(tab).toLowerCase().includes('academy') ? 'academy' : 'champions'
}

function allMembers(data: TrackerData): Member[] {
  return [...data.rosters.champions, ...data.rosters.academy]
}

function locate(data: TrackerData, memberId: string): { roster: RosterKey; index: number } | null {
  for (const roster of ['champions', 'academy'] as RosterKey[]) {
    const index = data.rosters[roster].findIndex((member) => member.id === memberId)
    if (index >= 0) return { roster, index }
  }
  return null
}

function applyEntryFields(member: Member, entry: UpdateEntry): Member {
  let next: Member = { ...member }
  if (entry.name && normalizeName(entry.name) !== normalizeName(member.name)) {
    const aliases = new Set([...(next.aliases ?? []), next.name, entry.name])
    next.aliases = [...aliases].filter((alias) => normalizeName(alias) !== normalizeName(entry.name) || alias === entry.name)
    next.name = entry.name
  }
  if (entry.aliases) next.aliases = [...new Set([...(next.aliases ?? []), ...entry.aliases])]
  if (entry.ingameName !== undefined) next.ingameName = entry.ingameName
  if (entry.altOf === null) delete next.altOf
  else if (entry.altOf !== undefined) next.altOf = entry.altOf
  if (entry.pilotId !== undefined) next.pilotId = entry.pilotId
  if (entry.discordName !== undefined) next.discordName = entry.discordName
  if (entry.discordDisplayName !== undefined) next.discordDisplayName = entry.discordDisplayName
  if (entry.discordUserId !== undefined) next.discordUserId = entry.discordUserId
  if (entry.pendingDiscord !== undefined) next.pendingDiscord = entry.pendingDiscord
  if (entry.joinDate !== undefined) next.joinDate = entry.joinDate
  if (entry.notes !== undefined) next.notes = entry.notes
  if (entry.trophies !== undefined) next.trophies = entry.trophies
  if (entry.status !== undefined) next.status = entry.status
  if (entry.statusStart !== undefined) next.statusStart = entry.statusStart
  if (entry.statusEnd !== undefined) next.statusEnd = entry.statusEnd
  if (entry.statusReason !== undefined) next.statusReason = entry.statusReason
  if (entry.rank !== undefined) next.rank = entry.rank
  if (entry.birthday === null) delete next.birthday
  else if (entry.birthday) next.birthday = entry.birthday
  if (entry.thoriumAdjustment !== undefined) next = applyThoriumAdjustment(next, entry.thoriumAdjustment)
  const inGame = entry.inGameThorium ?? entry.thorium
  if (inGame !== undefined) next = applyInGameThorium(next, inGame)
  return next
}

function describeMember(member: Member): string {
  return `${member.name} trophies=${member.trophies} thorium=${member.thoriumContributed} inGame=${member.inGameThorium ?? member.thoriumContributed}`
}

export function applyTrackerUpdate(source: TrackerData, update: TrackerUpdate): { data: TrackerData; diff: ApplyDiffRow[] } {
  const data = cloneTracker(source)
  if (!data.birthdaysOnly) data.birthdaysOnly = []
  if (!data.rosters.academy) data.rosters.academy = []
  const diff: ApplyDiffRow[] = []

  for (const raw of update.removeMembers ?? []) {
    const query = typeof raw === 'string' ? { name: raw } : raw
    const matched = matchMember(data, query)
    if (!matched.match || matched.uncertain) {
      diff.push({ action: 'unmatched', name: query.name || query.pilotId || 'unknown', detail: 'Could not remove: no confident match' })
      continue
    }
    const loc = locate(data, matched.match.memberId)
    if (!loc) continue
    const [removed] = data.rosters[loc.roster].splice(loc.index, 1)
    if (!data.formerMembers) data.formerMembers = []
    data.formerMembers.push({
      ...removed,
      leaveDate: typeof raw === 'object' && raw.leaveDate ? raw.leaveDate : new Date().toISOString().slice(0, 10),
      leaveReason: typeof raw === 'object' && raw.leaveReason ? raw.leaveReason : 'left',
      previousRoster: loc.roster,
    })
    diff.push({ action: 'remove', roster: loc.roster, name: removed.name, detail: `Moved to former members from ${loc.roster}` })
  }

  for (const entry of update.entries ?? []) {
    if (!entry?.name && !entry?.pilotId) {
      throw new Error('Each update entry needs a name or pilotId')
    }
    const matched = matchMember(data, entry)
    if (!matched.match) {
      diff.push({ action: 'unmatched', name: entry.name || entry.pilotId || 'unknown', detail: 'No roster match' })
      continue
    }
    if (matched.uncertain && matched.match.reason !== 'pilotId') {
      diff.push({
        action: 'unmatched',
        name: entry.name,
        detail: `Uncertain match for ${matched.match.name} (${Math.round(matched.match.score * 100)}%)`,
      })
      continue
    }
    const loc = locate(data, matched.match.memberId)
    if (!loc) continue
    const before = data.rosters[loc.roster][loc.index]
    const after = applyEntryFields(before, entry)
    data.rosters[loc.roster][loc.index] = after
    if (entry.tab) {
      const target = rosterFromTab(entry.tab)
      if (target !== loc.roster) {
        data.rosters[loc.roster].splice(loc.index, 1)
        data.rosters[target].push(after)
      }
    }
    diff.push({
      action: 'update',
      roster: loc.roster,
      name: after.name,
      detail: `${describeMember(before)} -> ${describeMember(after)} [${matched.match.reason}]`,
    })
  }

  for (const entry of update.addMembers ?? []) {
    const roster = rosterFromTab(entry.tab)
    const member = applyEntryFields(
      {
        ...emptyMember(),
        id: newMemberId(),
        name: entry.name,
        joinDate: entry.joinDate || todayIso(),
      },
      entry,
    )
    data.rosters[roster].push(attachKnownCardPhoto(source, member))
    diff.push({ action: 'add', roster, name: member.name, detail: describeMember(member) })
  }

  if (update.order?.length) {
    for (const roster of ['champions', 'academy'] as RosterKey[]) {
      const remaining = [...data.rosters[roster]]
      const ordered: Member[] = []
      for (const key of update.order) {
        const index = remaining.findIndex(
          (member) =>
            member.pilotId.toUpperCase() === key.toUpperCase() ||
            normalizeName(member.name) === normalizeName(key) ||
            (member.aliases ?? []).some((alias) => normalizeName(alias) === normalizeName(key)),
        )
        if (index >= 0) ordered.push(remaining.splice(index, 1)[0])
      }
      data.rosters[roster] = [...ordered, ...remaining]
    }
    diff.push({ action: 'reorder', name: 'roster', detail: `Applied order list with ${update.order.length} keys` })
  }

  for (const extra of update.birthdaysOnly ?? []) {
    const rosterHit = allMembers(data).find((member) => normalizeName(member.name) === normalizeName(extra.name))
    if (rosterHit) {
      rosterHit.birthday = extra
      diff.push({ action: 'birthday', name: rosterHit.name, detail: `Set birthday ${extra.month}/${extra.day}` })
      continue
    }
    const index = findBirthdayOnlyIndex(data.birthdaysOnly, extra.name)
    if (index >= 0) data.birthdaysOnly[index] = extra
    else data.birthdaysOnly.push(extra)
    diff.push({ action: 'birthday', name: extra.name, detail: `birthdaysOnly ${extra.month}/${extra.day}` })
  }

  data.updatedAt = new Date().toISOString()
  return { data: preserveCardPhotos(source, data), diff }
}

export function validateUpdate(update: TrackerUpdate): void {
  if (!update || typeof update !== 'object') throw new Error('Update JSON must be an object')
  for (const entry of [...(update.entries ?? []), ...(update.addMembers ?? [])]) {
    if (!entry.name && !entry.pilotId) throw new Error('Update entries need name or pilotId')
    if (entry.trophies !== undefined && !Number.isFinite(entry.trophies)) throw new Error(`Invalid trophies for ${entry.name}`)
    const thorium = entry.inGameThorium ?? entry.thorium
    if (thorium !== undefined && !Number.isFinite(thorium)) throw new Error(`Invalid thorium for ${entry.name}`)
    if (entry.birthday) validateBirthday(entry.birthday, entry.name)
  }
}

export function validateBirthday(birthday: Birthday, label: string): void {
  if (!Number.isInteger(birthday.month) || birthday.month < 1 || birthday.month > 12) {
    throw new Error(`Invalid birthday month for ${label}`)
  }
  if (!Number.isInteger(birthday.day) || birthday.day < 1 || birthday.day > 31) {
    throw new Error(`Invalid birthday day for ${label}`)
  }
}

export function formatDiff(diff: ApplyDiffRow[]): string {
  if (!diff.length) return 'No changes.'
  return diff.map((row) => `${row.action.toUpperCase()} ${row.name}: ${row.detail}`).join('\n')
}

export function mergeUpdates(updates: TrackerUpdate[]): TrackerUpdate {
  return updates.reduce<TrackerUpdate>(
    (merged, update) => ({
      entries: [...(merged.entries ?? []), ...(update.entries ?? [])],
      addMembers: [...(merged.addMembers ?? []), ...(update.addMembers ?? [])],
      removeMembers: [...(merged.removeMembers ?? []), ...(update.removeMembers ?? [])],
      birthdaysOnly: [...(merged.birthdaysOnly ?? []), ...(update.birthdaysOnly ?? [])],
      order: update.order ?? merged.order,
    }),
    {},
  )
}

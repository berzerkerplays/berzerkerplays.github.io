import { preserveCardPhotos } from './cardPhotos'
import { cloneTracker, todayIso } from './calculations'
import { matchMember, normalizeName } from './matching'
import { findPendingProspect, restorePendingInvite } from './members'
import { applyInGameThorium, currentInGameThorium } from './thorium'
import type { ParsedOcrRow, RosterKey, TrackerData } from './types'

export interface ReviewRow {
  id: string
  screenshotName: string
  memberId: string
  roster: RosterKey | ''
  oldTrophies: number | null
  newTrophies: number | null
  oldInGameThorium: number | null
  newInGameThorium: number | null
  oldContributed: number | null
  newContributed: number | null
  adjustment: number
  confidence: number
  status: 'matched' | 'uncertain' | 'unmatched' | 'new' | 'conflict'
  conflictDetail?: string
  pendingId?: string
  oldTitle: string
  newTitle: string
}

function pendingMatch(data: TrackerData, screenshotName: string) {
  const pending = findPendingProspect(data, { name: screenshotName, pilotId: screenshotName })
  if (pending) return pending
  const needle = normalizeName(screenshotName)
  return (data.pendingInvites ?? []).find((member) =>
    [member.name, member.discordName, member.pilotId].some((value) => value && normalizeName(value) === needle),
  )
}

export function buildReviewRows(data: TrackerData, parsed: ParsedOcrRow[]): ReviewRow[] {
  return parsed.map((row, index) => {
    const matched = matchMember(data, { name: row.name })
    const member = matched.match
      ? [...data.rosters.champions, ...data.rosters.academy].find((entry) => entry.id === matched.match?.memberId)
      : undefined
    const pending = !member ? pendingMatch(data, row.name) : undefined
    const adjustment = member?.thoriumAdjustment ?? 0
    const newInGame = row.thorium
    return {
      id: `ocr-${index}-${row.name}`,
      screenshotName: row.name,
      memberId: matched.match && !matched.uncertain ? matched.match.memberId : '',
      roster: matched.match && !matched.uncertain ? matched.match.roster : pending ? 'champions' : '',
      oldTrophies: member?.trophies ?? pending?.trophies ?? null,
      newTrophies: row.trophies,
      oldInGameThorium: member ? currentInGameThorium(member) : pending ? currentInGameThorium(pending) : null,
      newInGameThorium: newInGame,
      oldContributed: member?.thoriumContributed ?? pending?.thoriumContributed ?? null,
      newContributed: newInGame === null ? null : adjustment + newInGame,
      adjustment,
      confidence: Math.round((row.confidence + (matched.match?.score ?? (pending ? 1 : 0)) * 100) / 2),
      status: pending ? 'matched' : !matched.match ? 'new' : matched.uncertain ? 'uncertain' : 'matched',
      pendingId: pending?.id,
      oldTitle: member?.title ?? pending?.title ?? '',
      newTitle: row.title ?? '',
    }
  })
}

export function applyReviewRows(data: TrackerData, rows: ReviewRow[], reorder: boolean): TrackerData {
  let next = cloneTracker(data)
  const orderedIds: string[] = []
  const importDate = todayIso()

  for (const row of rows) {
    if (row.pendingId) {
      const pending = (next.pendingInvites ?? []).find((member) => member.id === row.pendingId)
      if (!pending) continue
      next = restorePendingInvite(next, pending.id, 'champions', importDate)
      const index = next.rosters.champions.findIndex((member) => member.id === pending.id)
      if (index < 0) continue
      let member = next.rosters.champions[index]
      if (row.newTrophies !== null) member = { ...member, trophies: row.newTrophies }
      if (row.newInGameThorium !== null) member = applyInGameThorium(member, row.newInGameThorium)
      if (row.newTitle) member = { ...member, title: row.newTitle }
      next.rosters.champions[index] = member
      orderedIds.push(member.id)
      continue
    }
    if (!row.memberId) continue
    for (const roster of ['champions', 'academy'] as RosterKey[]) {
      const index = next.rosters[roster].findIndex((member) => member.id === row.memberId)
      if (index < 0) continue
      let member = next.rosters[roster][index]
      if (row.newTrophies !== null) member = { ...member, trophies: row.newTrophies }
      if (row.newInGameThorium !== null) member = applyInGameThorium(member, row.newInGameThorium)
      if (row.newTitle) member = { ...member, title: row.newTitle }
      if (row.screenshotName && !member.aliases?.includes(row.screenshotName) && row.screenshotName !== member.name) {
        member = { ...member, aliases: [...(member.aliases ?? []), row.screenshotName] }
      }
      next.rosters[roster][index] = member
      orderedIds.push(member.id)
    }
  }

  if (reorder && orderedIds.length) {
    for (const roster of ['champions', 'academy'] as RosterKey[]) {
      const remaining = [...next.rosters[roster]]
      const ordered = []
      for (const id of orderedIds) {
        const index = remaining.findIndex((member) => member.id === id)
        if (index >= 0) ordered.push(remaining.splice(index, 1)[0])
      }
      next.rosters[roster] = [...ordered, ...remaining]
    }
  }

  next.updatedAt = new Date().toISOString()
  return preserveCardPhotos(data, next)
}

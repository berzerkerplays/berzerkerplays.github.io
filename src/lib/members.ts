import { attachKnownCardPhoto, preserveCardPhotos } from './cardPhotos'
import { cloneTracker, emptyMember, todayIso } from './calculations'
import { applyInGameThorium } from './thorium'
import type { ChangeLogEntry, FormerMember, LeaveReason, Member, RosterKey, TrackerData } from './types'

export function isValidPilotId(pilotId: string): boolean {
  return /^[A-Za-z0-9]{6}$/.test(pilotId.trim())
}

export function findDuplicate(data: TrackerData, query: { name?: string; pilotId?: string }, ignoreId?: string): Member | null {
  const members = [...data.rosters.champions, ...data.rosters.academy]
  const pilot = query.pilotId?.trim().toUpperCase()
  const name = query.name?.trim().toLowerCase()
  return (
    members.find((member) => {
      if (ignoreId && member.id === ignoreId) return false
      if (pilot && member.pilotId.trim().toUpperCase() === pilot) return true
      if (name && member.name.trim().toLowerCase() === name) return true
      return false
    }) ?? null
  )
}

export function createMember(input: Partial<Member> & { name: string; inGameThorium?: number }): Member {
  const member: Member = {
    ...emptyMember(),
    ...input,
    name: input.name.trim(),
    pilotId: (input.pilotId ?? '').trim().toUpperCase(),
    joinDate: input.joinDate || todayIso(),
    status: input.status ?? 'Active',
    rank: input.rank ?? 'Member',
  }
  if (typeof input.inGameThorium === 'number') {
    return applyInGameThorium(member, input.inGameThorium, input.thoriumAdjustment ?? 0)
  }
  return member
}

export function retireMember(
  data: TrackerData,
  memberId: string,
  reason: LeaveReason,
  leaveDate = todayIso(),
): TrackerData {
  const next = structuredClone(data)
  if (!next.formerMembers) next.formerMembers = []
  for (const roster of ['champions', 'academy'] as RosterKey[]) {
    const index = next.rosters[roster].findIndex((member) => member.id === memberId)
    if (index < 0) continue
    const [removed] = next.rosters[roster].splice(index, 1)
    const former: FormerMember = {
      ...removed,
      leaveDate,
      leaveReason: reason,
      previousRoster: roster,
    }
    next.formerMembers.push(former)
    return preserveCardPhotos(data, next)
  }
  throw new Error('Member not found')
}

export function restorePendingInvite(
  data: TrackerData,
  memberId: string,
  roster: RosterKey = 'champions',
  joinDate = todayIso(),
): TrackerData {
  const next = structuredClone(data)
  const index = (next.pendingInvites ?? []).findIndex((member) => member.id === memberId)
  if (index < 0) throw new Error('Pending invite not found')
  const [member] = next.pendingInvites!.splice(index, 1)
  next.rosters[roster].push(
    attachKnownCardPhoto(data, {
      ...member,
      joinDate,
      status: 'Active',
      statusReason: undefined,
      pendingDiscord: false,
    }),
  )
  return preserveCardPhotos(data, next)
}

export function denyPendingInvite(data: TrackerData, memberId: string): TrackerData {
  const next = structuredClone(data)
  const index = (next.pendingInvites ?? []).findIndex((member) => member.id === memberId)
  if (index < 0) throw new Error('Pending invite not found')
  next.pendingInvites!.splice(index, 1)
  return next
}

export function findPendingProspect(data: TrackerData, query: { name?: string; pilotId?: string }): Member | null {
  const pending = data.pendingInvites ?? []
  const pilot = query.pilotId?.trim().toUpperCase()
  const name = query.name?.trim().toLowerCase()
  return (
    pending.find((member) => {
      if (pilot && member.pilotId.trim().toUpperCase() === pilot) return true
      if (name && member.name.trim().toLowerCase() === name) return true
      if (name && member.discordName.trim().toLowerCase() === name) return true
      if (name && member.pilotId.trim().toLowerCase() === name) return true
      return false
    }) ?? null
  )
}

export function restoreFormerMember(data: TrackerData, memberId: string): TrackerData {
  const next = structuredClone(data)
  const index = (next.formerMembers ?? []).findIndex((member) => member.id === memberId)
  if (index < 0) throw new Error('Former member not found')
  const [former] = next.formerMembers!.splice(index, 1)
  const { leaveDate: _leaveDate, leaveReason: _leaveReason, previousRoster, ...member } = former
  next.rosters[previousRoster || 'champions'].push(attachKnownCardPhoto(data, member))
  return preserveCardPhotos(data, next)
}

export function findMemberRoster(data: TrackerData, memberId: string): RosterKey | null {
  if (data.rosters.champions.some((member) => member.id === memberId)) return 'champions'
  if (data.rosters.academy.some((member) => member.id === memberId)) return 'academy'
  return null
}

export type LineupDraft = {
  trophies: number
  thorium: number
  notes: string
}

export function applyLineupDrafts(data: TrackerData, drafts: Record<string, LineupDraft>): TrackerData {
  let next = data
  for (const roster of ['champions', 'academy'] as const) {
    for (const member of data.rosters[roster]) {
      const draft = drafts[member.id]
      if (!draft) continue
      next = patchMember(next, member.id, {
        trophies: draft.trophies,
        thoriumContributed: draft.thorium,
        notes: draft.notes,
      })
    }
  }
  return next
}

export function applyRosterOrder(data: TrackerData, roster: RosterKey, orderedIds: string[]): TrackerData {
  const next = cloneTracker(data)
  const remaining = [...next.rosters[roster]]
  const ordered: Member[] = []
  for (const id of orderedIds) {
    const index = remaining.findIndex((member) => member.id === id)
    if (index >= 0) ordered.push(remaining.splice(index, 1)[0])
  }
  next.rosters[roster] = [...ordered, ...remaining]
  return preserveCardPhotos(data, next)
}

export function applyLineupOrders(data: TrackerData, orders: Partial<Record<RosterKey, string[]>>): TrackerData {
  let next = data
  for (const roster of ['champions', 'academy'] as const) {
    const orderedIds = orders[roster]
    if (orderedIds?.length) next = applyRosterOrder(next, roster, orderedIds)
  }
  return next
}

export function moveIdByNeighbor(ids: string[], memberId: string, neighborId: string, place: 'before' | 'after'): string[] {
  if (memberId === neighborId) return ids
  const from = ids.indexOf(memberId)
  if (from < 0 || ids.indexOf(neighborId) < 0) return ids
  const next = ids.filter((id) => id !== memberId)
  const neighborIndex = next.indexOf(neighborId)
  next.splice(place === 'before' ? neighborIndex : neighborIndex + 1, 0, memberId)
  return next
}

export function moveIdToTarget(ids: string[], memberId: string, targetId: string): string[] {
  if (memberId === targetId) return ids
  const from = ids.indexOf(memberId)
  const to = ids.indexOf(targetId)
  if (from < 0 || to < 0) return ids
  return moveIdByNeighbor(ids, memberId, targetId, from < to ? 'after' : 'before')
}

export function patchMember(
  data: TrackerData,
  memberId: string,
  patch: Partial<Member>,
  roster?: RosterKey,
): TrackerData {
  const next = cloneTracker(data)
  const currentRoster = findMemberRoster(next, memberId)
  if (!currentRoster) throw new Error('Member not found')
  const index = next.rosters[currentRoster].findIndex((member) => member.id === memberId)
  const current = next.rosters[currentRoster][index]
  const updated: Member = {
    ...current,
    ...patch,
    id: current.id,
    cardPhoto: patch.cardPhoto ?? current.cardPhoto,
    name: (patch.name ?? current.name).trim() || current.name,
    discordName: (patch.discordName ?? current.discordName).trim(),
    notes: patch.notes ?? current.notes,
  }
  if (typeof patch.trophies === 'number') updated.trophies = Math.max(0, Math.round(patch.trophies) || 0)
  if (typeof patch.thoriumContributed === 'number') {
    const contributed = Math.max(0, Math.round(patch.thoriumContributed) || 0)
    const adjustment = updated.thoriumAdjustment ?? 0
    updated.thoriumContributed = contributed
    updated.inGameThorium = contributed - adjustment
  }
  if (typeof patch.pilotId === 'string') updated.pilotId = patch.pilotId.trim().toUpperCase()
  if ('birthday' in patch && !patch.birthday) delete updated.birthday
  if (!updated.title) delete updated.title
  if (updated.discordName && updated.discordUserId) {
    next.discordUserMap[updated.discordName] = updated.discordUserId
  }
  const targetRoster = roster ?? currentRoster
  if (targetRoster === currentRoster) {
    next.rosters[currentRoster][index] = updated
  } else {
    next.rosters[currentRoster].splice(index, 1)
    next.rosters[targetRoster].push(updated)
  }
  return preserveCardPhotos(data, next)
}

export function appendChangeLog(data: TrackerData, updatedBy: string, action: string, detail: string): TrackerData {
  const next = structuredClone(data)
  const entry: ChangeLogEntry = {
    at: new Date().toISOString(),
    updatedBy: updatedBy.trim() || 'officer',
    action,
    detail,
  }
  next.updatedBy = entry.updatedBy
  next.updatedAt = entry.at
  next.changeLog = [...(next.changeLog ?? []), entry].slice(-100)
  return next
}

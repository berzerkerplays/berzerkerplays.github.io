import { attachKnownCardPhoto, preserveCardPhotos } from './cardPhotos'
import { emptyMember, todayIso } from './calculations'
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

import type { Member, TrackerData } from './types'

function photoLists(data: TrackerData): Member[] {
  return [
    ...data.rosters.champions,
    ...data.rosters.academy,
    ...(data.pendingInvites ?? []),
    ...(data.formerMembers ?? []),
  ]
}

export function findCardPhoto(data: TrackerData, query: { pilotId?: string; discordUserId?: string }): string {
  const pilot = query.pilotId?.trim().toUpperCase()
  const discord = query.discordUserId?.trim()
  const members = photoLists(data)
  if (pilot) {
    const byPilot = members.find((member) => member.cardPhoto && member.pilotId.trim().toUpperCase() === pilot)
    if (byPilot?.cardPhoto) return byPilot.cardPhoto
  }
  if (discord) {
    const byDiscord = members.find((member) => member.cardPhoto && member.discordUserId.trim() === discord)
    if (byDiscord?.cardPhoto) return byDiscord.cardPhoto
  }
  return ''
}

function restoreMemberPhoto(source: TrackerData, member: Member): Member {
  if (member.cardPhoto) return member
  const cardPhoto = findCardPhoto(source, member)
  return cardPhoto ? { ...member, cardPhoto } : member
}

export function preserveCardPhotos(source: TrackerData, next: TrackerData): TrackerData {
  const restored = structuredClone(next)
  restored.rosters.champions = restored.rosters.champions.map((member) => restoreMemberPhoto(source, member))
  restored.rosters.academy = restored.rosters.academy.map((member) => restoreMemberPhoto(source, member))
  restored.pendingInvites = (restored.pendingInvites ?? []).map((member) => restoreMemberPhoto(source, member))
  restored.formerMembers = (restored.formerMembers ?? []).map((member) => ({
    ...member,
    ...restoreMemberPhoto(source, member),
  }))
  return restored
}

export function attachKnownCardPhoto(data: TrackerData, member: Member): Member {
  if (member.cardPhoto) return member
  const cardPhoto = findCardPhoto(data, member)
  return cardPhoto ? { ...member, cardPhoto } : member
}

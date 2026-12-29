import type { Member, TrackerData } from './types'

export function allRosterMembers(data: TrackerData): Member[] {
  return [...data.rosters.champions, ...data.rosters.academy]
}

export function findMemberById(members: Member[], id: string | undefined): Member | undefined {
  if (!id) return undefined
  return members.find((member) => member.id === id)
}

export function mainMember(members: Member[], member: Member): Member | undefined {
  return findMemberById(members, member.altOf)
}

export function altsOf(members: Member[], mainId: string): Member[] {
  return members.filter((member) => member.altOf === mainId)
}

export function altLabel(members: Member[], member: Member): string | null {
  const main = mainMember(members, member)
  if (!main) return member.altOf ? 'ALT' : null
  return `ALT of ${main.name}`
}

export function isAltAccount(member: Member): boolean {
  return Boolean(member.altOf)
}

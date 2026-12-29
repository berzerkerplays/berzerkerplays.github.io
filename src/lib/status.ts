import { todayIso } from './calculations'
import type { Member, MemberStatus } from './types'

export function effectiveStatus(member: Member, today = todayIso()): MemberStatus {
  const status = member.status ?? 'Active'
  if ((status === 'Vacation' || status === 'Excused') && member.statusEnd && member.statusEnd < today) {
    return 'Active'
  }
  return status
}

export function isExemptFromOwed(member: Member, today = todayIso()): boolean {
  const status = effectiveStatus(member, today)
  return status === 'Vacation' || status === 'Excused' || status === 'Pending invite'
}

export function normalizeMemberStatus(member: Member, today = todayIso()): Member {
  if ((member.status === 'Vacation' || member.status === 'Excused') && member.statusEnd && member.statusEnd < today) {
    return {
      ...member,
      status: 'Active',
      statusStart: undefined,
      statusEnd: undefined,
      statusReason: undefined,
    }
  }
  return { ...member, status: member.status ?? 'Active', rank: member.rank ?? 'Member' }
}

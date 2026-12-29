import type { Member } from './types'

export function currentAdjustment(member: Member): number {
  return member.thoriumAdjustment ?? 0
}

export function currentInGameThorium(member: Member): number {
  if (typeof member.inGameThorium === 'number') return member.inGameThorium
  return member.thoriumContributed - currentAdjustment(member)
}

export function applyInGameThorium(member: Member, inGameThorium: number, adjustment = currentAdjustment(member)): Member {
  const nextAdjustment = adjustment
  const contributed = nextAdjustment + inGameThorium
  const next: Member = {
    ...member,
    inGameThorium,
    thoriumContributed: contributed,
  }
  if (nextAdjustment !== 0 || member.thoriumAdjustment !== undefined) {
    next.thoriumAdjustment = nextAdjustment
  }
  return next
}

export function applyThoriumAdjustment(member: Member, adjustment: number): Member {
  return applyInGameThorium(member, currentInGameThorium(member), adjustment)
}

import type { ComputedMember, PromotionCriteria, TrackerData } from './types'

export const DEFAULT_PROMOTION: PromotionCriteria = {
  minDaysInClan: 30,
  requireSeasonThoriumGoal: true,
  requireSeasonTrophyGoal: true,
  consecutiveGreenSeasons: 1,
}

export function promotionCriteria(data: TrackerData): PromotionCriteria {
  return { ...DEFAULT_PROMOTION, ...(data.promotionCriteria ?? {}) }
}

export function isReadyForPromotion(member: ComputedMember, data: TrackerData): boolean {
  const criteria = promotionCriteria(data)
  if (member.daysInClan < criteria.minDaysInClan) return false
  if (criteria.requireSeasonThoriumGoal && member.thoriumContributed < data.season.seasonThoriumTarget) return false
  if (criteria.requireSeasonTrophyGoal && member.trophies < data.season.seasonTrophyTarget) return false
  if ((member.consecutiveGreenSeasons ?? 0) < criteria.consecutiveGreenSeasons) return false
  return true
}

export function promotionReady(members: ComputedMember[], data: TrackerData): ComputedMember[] {
  return members.filter((member) => isReadyForPromotion(member, data))
}

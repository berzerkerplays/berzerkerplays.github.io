import type { ComputedMember, PrestigeTier, PrestigeTiers, TrackerData } from './types'

export const DEFAULT_PRESTIGE_TIERS: PrestigeTiers = {
  done: 100,
  bronze: 125,
  silver: 150,
  gold: 200,
  diamond: 300,
}

export function prestigeTiers(data: TrackerData): PrestigeTiers {
  return { ...DEFAULT_PRESTIGE_TIERS, ...(data.prestigeTiers ?? {}) }
}

export interface PrestigeBadge {
  id: PrestigeTier | 'ahead'
  label: string
  className: string
}

export function prestigePercent(contributed: number, target: number): number {
  if (target <= 0) return contributed > 0 ? 100 : 0
  return (contributed / target) * 100
}

export function prestigeBadge(
  member: Pick<ComputedMember, 'thoriumContributed' | 'thoriumOwed' | 'rowThoriumTarget'>,
  seasonTarget: number,
  tiers: PrestigeTiers = DEFAULT_PRESTIGE_TIERS,
): PrestigeBadge | null {
  const seasonPct = prestigePercent(member.thoriumContributed, seasonTarget)
  const overSeason = member.thoriumContributed > seasonTarget
  const overPace = member.rowThoriumTarget > 0 && member.thoriumContributed > member.rowThoriumTarget

  if (seasonPct >= tiers.diamond) return { id: 'diamond', label: 'Diamond', className: 'prestige-diamond' }
  if (seasonPct >= tiers.gold) return { id: 'gold', label: 'Gold', className: 'prestige-gold' }
  if (seasonPct >= tiers.silver) return { id: 'silver', label: 'Silver', className: 'prestige-silver' }
  if (seasonPct >= tiers.bronze) return { id: 'bronze', label: 'Bronze', className: 'prestige-bronze' }
  if (seasonPct >= tiers.done || member.thoriumOwed <= 0) return { id: 'done', label: 'Done ✓', className: 'pill-done' }
  if (overSeason || overPace) return { id: 'ahead', label: 'Ahead', className: 'prestige-ahead' }
  return null
}

export function topGivers(members: ComputedMember[], count = 5): ComputedMember[] {
  return [...members].sort((a, b) => b.thoriumContributed - a.thoriumContributed || a.order - b.order).slice(0, count)
}

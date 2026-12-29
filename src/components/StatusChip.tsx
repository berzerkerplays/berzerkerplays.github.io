import { formatNumber } from '../lib/calculations'
import { prestigeBadge } from '../lib/prestige'
import type { ComputedMember, PrestigeTiers } from '../lib/types'

export function StatusChip({
  member,
  seasonTarget,
  tiers,
}: {
  member: ComputedMember
  seasonTarget: number
  tiers?: PrestigeTiers
}) {
  const badge = prestigeBadge(member, seasonTarget, tiers)
  if (badge && badge.id !== 'done' && badge.id !== 'ahead') {
    return <span className={`status-chip ${badge.className}`}>{badge.label}</span>
  }
  if (member.thoriumOwed > 0 && (!badge || badge.id === 'ahead')) {
    return <span className="status-chip pill-red">Owes {formatNumber(member.thoriumOwed)}</span>
  }
  return <span className="status-chip pill-done">Done</span>
}

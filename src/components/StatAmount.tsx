import type { ReactNode } from 'react'

export function StatAmount({
  icon,
  value,
  className = '',
  compact = false,
}: {
  icon: ReactNode
  value: string
  className?: string
  compact?: boolean
}) {
  return (
    <span className={`stat-amount ${compact ? 'stat-amount-compact' : ''} ${className}`.trim()}>
      <span className="stat-amount-icon">{icon}</span>
      <span className="stat-amount-num">{value}</span>
    </span>
  )
}

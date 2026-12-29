import type { ReactNode } from 'react'

export function StatAmount({
  icon,
  value,
  className = '',
}: {
  icon: ReactNode
  value: string
  className?: string
}) {
  return (
    <span className={`stat-amount ${className}`.trim()}>
      <span className="stat-amount-icon">{icon}</span>
      <span className="stat-amount-num">{value}</span>
    </span>
  )
}

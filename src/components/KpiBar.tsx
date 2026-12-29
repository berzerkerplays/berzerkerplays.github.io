import { formatNumber } from '../lib/calculations'
import { ThoriumIcon } from './ThoriumIcon'

export function RosterSummary({
  rosterCount,
  totalThorium,
  totalTrophies,
}: {
  rosterCount: number
  totalThorium: number
  totalTrophies: number
}) {
  return (
    <div className="roster-summary">
      <span>{rosterCount} members</span>
      <span className="thorium-amount">
        <ThoriumIcon /> {formatNumber(totalThorium)}
      </span>
      <span>🏆 {formatNumber(totalTrophies)}</span>
      <span className="thorium-legend">
        <span className="tone-green">Season done</span>
        <span className="tone-yellow">On pace</span>
        <span className="tone-red">Behind</span>
      </span>
    </div>
  )
}

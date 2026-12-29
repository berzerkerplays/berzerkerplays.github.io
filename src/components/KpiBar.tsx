import { formatNumber } from '../lib/calculations'
import type { SeasonClock, SeasonSettings } from '../lib/types'
import { ThoriumIcon } from './ThoriumIcon'

function formatStarted(iso: string): string {
  const [year, month, day] = iso.split('-').map(Number)
  return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' }).format(
    new Date(Date.UTC(year, month - 1, day)),
  )
}

function TargetChip({ label, trophies, thorium }: { label: string; trophies: string | number; thorium: string | number }) {
  return (
    <span className="header-chip">
      <span className="header-chip-label">{label}</span>
      <span>{trophies} 🏆</span>
      <span className="thorium-amount">
        {thorium} <ThoriumIcon />
      </span>
    </span>
  )
}

export function HeaderSeasonChips({ season, clock }: { season: SeasonSettings; clock: SeasonClock }) {
  return (
    <div className="header-chips">
      <span className="header-chip">Started {formatStarted(season.seasonStart)}</span>
      <TargetChip label="Daily" trophies={season.trophiesPerDay} thorium={season.thoriumPerDay} />
      <TargetChip label="Today" trophies={formatNumber(clock.todayTrophyTarget)} thorium={formatNumber(clock.todayThoriumTarget)} />
      <TargetChip
        label="Season"
        trophies={formatNumber(season.seasonTrophyTarget)}
        thorium={formatNumber(season.seasonThoriumTarget)}
      />
    </div>
  )
}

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
        {formatNumber(totalThorium)} <ThoriumIcon />
      </span>
      <span>{formatNumber(totalTrophies)} 🏆</span>
      <span className="thorium-legend">
        <span className="tone-green">Season done</span>
        <span className="tone-yellow">On pace</span>
        <span className="tone-red">Behind</span>
      </span>
    </div>
  )
}

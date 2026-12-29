import type { ReactNode } from 'react'
import { formatNumber } from '../lib/calculations'
import type { SeasonClock, SeasonSettings } from '../lib/types'
import { ThoriumIcon } from './ThoriumIcon'

interface Props {
  season: SeasonSettings
  clock: SeasonClock
  rosterCount: number
  totalThorium: number
  totalTrophies: number
}

function Pair({ trophies, thorium }: { trophies: string | number; thorium: string | number }) {
  return (
    <span className="kpi-value">
      <span>{trophies} 🏆</span>
      <span className="kpi-sep">/</span>
      <span className="thorium-amount">
        {thorium} <ThoriumIcon />
      </span>
    </span>
  )
}

export function KpiBar({ season, clock, rosterCount, totalThorium, totalTrophies }: Props) {
  const items: { label: string; value: ReactNode }[] = [
    { label: 'Daily Targets', value: <Pair trophies={season.trophiesPerDay} thorium={season.thoriumPerDay} /> },
    { label: "Today's Target", value: <Pair trophies={formatNumber(clock.todayTrophyTarget)} thorium={formatNumber(clock.todayThoriumTarget)} /> },
    { label: 'End-of-Season Target', value: <Pair trophies={formatNumber(season.seasonTrophyTarget)} thorium={formatNumber(season.seasonThoriumTarget)} /> },
    { label: 'Season Start', value: season.seasonStart },
    { label: 'Roster Count', value: String(rosterCount) },
    {
      label: 'Total Thorium',
      value: (
        <span className="thorium-amount">
          {formatNumber(totalThorium)} <ThoriumIcon />
        </span>
      ),
    },
    { label: 'Total Trophies', value: formatNumber(totalTrophies) },
  ]

  return (
    <section className="kpi-grid">
      {items.map((item) => (
        <article key={item.label} className="panel kpi-card rounded-xl px-3 py-3">
          <p className="kpi-label">{item.label}</p>
          <div className="kpi-body font-mono-num text-cyan-200">{item.value}</div>
        </article>
      ))}
    </section>
  )
}

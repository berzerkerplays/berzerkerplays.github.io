import { formatNumber } from '../lib/calculations'
import type { SeasonClock, SeasonSettings } from '../lib/types'

interface Props {
  season: SeasonSettings
  clock: SeasonClock
  rosterCount: number
  totalThorium: number
  totalTrophies: number
}

export function KpiBar({ season, clock, rosterCount, totalThorium, totalTrophies }: Props) {
  const items = [
    { label: 'Daily Targets', value: `${season.trophiesPerDay} 🏆  /  ${season.thoriumPerDay} Th` },
    { label: "Today's Target", value: `${formatNumber(clock.todayTrophyTarget)} 🏆  /  ${formatNumber(clock.todayThoriumTarget)} Th` },
    { label: 'End-of-Season Target', value: `${formatNumber(season.seasonTrophyTarget)} 🏆  /  ${formatNumber(season.seasonThoriumTarget)} Th` },
    { label: 'Season Start', value: season.seasonStart },
    { label: 'Roster Count', value: String(rosterCount) },
    { label: 'Total Thorium', value: formatNumber(totalThorium) },
    { label: 'Total Trophies', value: formatNumber(totalTrophies) },
  ]

  return (
    <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-7">
      {items.map((item) => (
        <article key={item.label} className="panel rounded-xl px-3 py-3">
          <p className="text-xs uppercase tracking-[0.16em] text-slate-400">{item.label}</p>
          <p className="font-mono-num mt-1 whitespace-nowrap text-lg text-cyan-200">{item.value}</p>
        </article>
      ))}
    </section>
  )
}

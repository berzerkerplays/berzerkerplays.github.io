import { formatNumber } from '../lib/calculations'
import { streakLabel, thoriumStreak } from '../lib/streaks'
import type { ComputedMember, SeasonArchive, TrackerData } from '../lib/types'
import { ThoriumIcon } from './ThoriumIcon'

interface Props {
  data: TrackerData
  members: ComputedMember[]
  archives: SeasonArchive[]
}

export function ThoriumLegends({ data, members, archives }: Props) {
  const list = members
    .filter((member) => member.thoriumContributed >= data.season.seasonThoriumTarget)
    .sort((a, b) => b.thoriumContributed - a.thoriumContributed || a.order - b.order)

  return (
    <section className="panel rounded-2xl p-4">
      <h2 className="thorium-amount font-display text-sm tracking-[0.18em] text-slate-300">
        THORIUM LIST <ThoriumIcon />
      </h2>
      <ol className="mt-3 space-y-2">
        {list.length === 0 && (
          <li className="thorium-amount text-slate-500">
            No one has reached the <ThoriumIcon /> goal yet.
          </li>
        )}
        {list.map((member) => {
          const streak = thoriumStreak(member, data.season.seasonThoriumTarget, archives)
          const label = streakLabel(streak)
          return (
            <li key={member.id} className="flex min-w-0 flex-wrap items-center justify-between gap-3 rounded-lg bg-black/20 px-3 py-2">
              <span className="min-w-0">
                {member.discordName || member.name}
                {label ? <span className="ml-2">{label}</span> : null}
              </span>
              <span className="thorium-amount font-mono-num text-cyan-100">
                {formatNumber(member.thoriumContributed)} <ThoriumIcon />
              </span>
            </li>
          )
        })}
      </ol>
    </section>
  )
}

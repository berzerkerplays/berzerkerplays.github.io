import { formatNumber } from '../lib/calculations'
import { overRequirementStreak, streakLabel } from '../lib/streaks'
import type { ComputedMember, SeasonArchive, TrackerData } from '../lib/types'
import { ThoriumIcon } from './ThoriumIcon'

interface Props {
  data: TrackerData
  members: ComputedMember[]
  archives: SeasonArchive[]
}

export function ThoriumLegends({ data, members, archives }: Props) {
  const over = members
    .filter((member) => member.thoriumContributed > data.season.seasonThoriumTarget)
    .sort((a, b) => b.thoriumContributed - a.thoriumContributed || a.order - b.order)
  const seasonsOfData = archives.length + 1

  return (
    <section className="panel rounded-2xl p-4">
      <h2 className="thorium-amount font-display text-sm tracking-[0.18em] text-slate-300">
        OVER REQUIREMENT <ThoriumIcon />
      </h2>
      <p className="mt-1 text-sm text-slate-400">Players who gave more than the season goal.</p>
      <ol className="mt-3 space-y-2">
        {over.length === 0 && (
          <li className="thorium-amount text-slate-500">
            No one is over the <ThoriumIcon /> goal yet.
          </li>
        )}
        {over.map((member, index) => {
          const streak = overRequirementStreak(member, data.season.seasonThoriumTarget, archives)
          return (
            <li key={member.id} className="flex min-w-0 flex-wrap items-center justify-between gap-3 rounded-lg bg-black/20 px-3 py-2">
              <span className="min-w-0">
                <span className="font-display mr-2 text-amber-300">#{index + 1}</span>
                {member.discordName || member.name}
              </span>
              <span className="flex flex-wrap items-center gap-2">
                <span className="streak-badge">{streakLabel(streak, seasonsOfData)}</span>
                <span className="thorium-amount font-mono-num text-cyan-100">
                  {formatNumber(member.thoriumContributed)} <ThoriumIcon />
                </span>
              </span>
            </li>
          )
        })}
      </ol>
    </section>
  )
}

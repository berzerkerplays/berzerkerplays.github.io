import { formatNumber } from '../lib/calculations'
import { prestigeBadge, topGivers } from '../lib/prestige'
import type { ComputedMember, TrackerData } from '../lib/types'
import { PrestigePill } from './ThoriumCell'
import { ThoriumIcon } from './ThoriumIcon'

interface Props {
  data: TrackerData
  members: ComputedMember[]
}

export function ThoriumLegends({ data, members }: Props) {
  const legends = topGivers(members, 5)
  return (
    <section className="panel rounded-2xl p-4">
      <h2 className="thorium-amount font-display text-sm tracking-[0.18em] text-slate-300">
        THORIUM LEGENDS <ThoriumIcon />
      </h2>
      <ol className="mt-3 space-y-2">
        {legends.length === 0 && (
          <li className="thorium-amount text-slate-500">
            No <ThoriumIcon /> recorded yet.
          </li>
        )}
        {legends.map((member, index) => {
          const badge = prestigeBadge(member, data.season.seasonThoriumTarget, data.prestigeTiers)
          return (
            <li key={member.id} className="flex min-w-0 flex-wrap items-center justify-between gap-3 rounded-lg bg-black/20 px-3 py-2">
              <span className="min-w-0">
                <span className="font-display mr-2 text-amber-300">#{index + 1}</span>
                {member.discordName || member.name}
              </span>
              <span className="flex items-center gap-2">
                {badge && badge.id !== 'done' ? <PrestigePill badge={badge} /> : null}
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

import { formatNumber, lowContributors, topBy } from '../lib/calculations'
import type { ComputedMember } from '../lib/types'

interface Props {
  members: ComputedMember[]
}

function RankList({
  title,
  members,
  value,
  accent,
}: {
  title: string
  members: ComputedMember[]
  value: (member: ComputedMember) => string
  accent: string
}) {
  return (
    <article className="panel rounded-2xl p-4">
      <h2 className="font-display text-sm tracking-[0.18em] text-slate-300">{title}</h2>
      <ol className="mt-3 space-y-2">
        {members.length === 0 && <li className="text-slate-500">No members yet.</li>}
        {members.map((member, index) => (
          <li key={member.id} className="flex items-center justify-between gap-3 rounded-lg bg-black/20 px-3 py-2">
            <span>
              <span className={`font-display mr-2 ${accent}`}>#{index + 1}</span>
              {member.discordName ? member.discordName : <span className="italic text-slate-400">{member.name}</span>}
            </span>
            <span className="font-mono-num text-cyan-100">{value(member)}</span>
          </li>
        ))}
      </ol>
    </article>
  )
}

export function Leaderboards({ members }: Props) {
  const lows = lowContributors(members)
  return (
    <section className="grid gap-4 lg:grid-cols-3">
      <RankList
        title="TOP 3 TROPHIES"
        members={topBy(members, 'trophies')}
        value={(member) => formatNumber(member.trophies)}
        accent="text-amber-300"
      />
      <RankList
        title="TOP 3 THORIUM"
        members={topBy(members, 'thoriumContributed')}
        value={(member) => formatNumber(member.thoriumContributed)}
        accent="text-cyan-300"
      />
      <article className="panel rounded-2xl p-4">
        <h2 className="font-display text-sm tracking-[0.18em] text-slate-300">LOW CONTRIBUTORS</h2>
        <ul className="mt-3 max-h-80 space-y-2 overflow-auto">
          {lows.length === 0 && <li className="text-emerald-300">Everyone is under 50 Thorium owed.</li>}
          {lows.map((member) => (
            <li key={member.id} className="flex items-center justify-between gap-3 rounded-lg bg-red-500/10 px-3 py-2">
              <span>
                {member.discordName ? member.discordName : <span className="italic text-slate-400">{member.name}</span>}
              </span>
              <span className="font-mono-num text-red-300">OWES {formatNumber(member.thoriumOwed)}</span>
            </li>
          ))}
        </ul>
      </article>
    </section>
  )
}

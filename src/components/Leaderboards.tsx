import { altLabel } from '../lib/alts'
import { formatNumber, lowContributors, topBy } from '../lib/calculations'
import type { ComputedMember, Member } from '../lib/types'
import { ThoriumIcon } from './ThoriumIcon'

interface Props {
  members: ComputedMember[]
  lookupMembers?: Member[]
}

function MemberLabel({ member, lookupMembers }: { member: ComputedMember; lookupMembers: Member[] }) {
  const altTag = altLabel(lookupMembers, member)
  return (
    <span>
      {member.discordName ? member.discordName : <span className="italic text-slate-400">{member.name}</span>}
      {member.discordName && member.discordName !== member.name ? (
        <span className="ml-2 text-xs text-slate-400">{member.name}</span>
      ) : null}
      {altTag ? <span className="ml-2 rounded bg-amber-500/20 px-2 py-0.5 text-xs text-amber-100">{altTag}</span> : null}
    </span>
  )
}

const MEDALS = ['🥇', '🥈', '🥉']

function RankList({
  title,
  members,
  lookupMembers,
  value,
  accent,
}: {
  title: string
  members: ComputedMember[]
  lookupMembers: Member[]
  value: (member: ComputedMember) => string
  accent: string
}) {
  return (
    <article className="panel rounded-2xl p-4">
      <h2 className="font-display text-sm tracking-[0.18em] text-slate-300">
        {title.includes('THORIUM') ? (
          <span className="thorium-amount">
            {title} <ThoriumIcon />
          </span>
        ) : (
          title
        )}
      </h2>
      <ol className="mt-3 space-y-2">
        {members.length === 0 && <li className="text-slate-500">No members yet.</li>}
        {members.map((member, index) => (
          <li key={member.id} className="flex min-w-0 flex-wrap items-center justify-between gap-3 rounded-lg bg-black/20 px-3 py-2">
            <span className="min-w-0 break-words">
              <span className={`font-display mr-2 ${accent}`}>{MEDALS[index] ?? `#${index + 1}`}</span>
              <MemberLabel member={member} lookupMembers={lookupMembers} />
            </span>
            <span className="thorium-amount font-mono-num text-cyan-100">
              {value(member)}
              {title.includes('THORIUM') ? <ThoriumIcon /> : null}
              {title.includes('TROPHIES') ? <span aria-hidden="true">🏆</span> : null}
            </span>
          </li>
        ))}
      </ol>
    </article>
  )
}

export function Leaderboards({ members, lookupMembers }: Props) {
  const lows = lowContributors(members)
  const lookup = lookupMembers ?? members
  return (
    <section className="grid gap-4 lg:grid-cols-3">
      <RankList
        title="TOP 3 TROPHIES"
        members={topBy(members, 'trophies')}
        lookupMembers={lookup}
        value={(member) => formatNumber(member.trophies)}
        accent="text-amber-300"
      />
      <RankList
        title="TOP 3 THORIUM"
        members={topBy(members, 'thoriumContributed')}
        lookupMembers={lookup}
        value={(member) => formatNumber(member.thoriumContributed)}
        accent="text-cyan-300"
      />
      <article className="panel rounded-2xl p-4">
        <h2 className="font-display text-sm tracking-[0.18em] text-slate-300">LOW CONTRIBUTORS</h2>
        <ul className="mt-3 max-h-80 space-y-2 overflow-auto">
          {lows.length === 0 && (
            <li className="thorium-amount text-emerald-300">
              Everyone is under 50 <ThoriumIcon /> owed.
            </li>
          )}
          {lows.map((member) => (
            <li key={member.id} className="flex items-center justify-between gap-3 rounded-lg bg-red-500/10 px-3 py-2">
              <MemberLabel member={member} lookupMembers={lookup} />
              <span className="thorium-amount font-mono-num text-red-300">
                OWES {formatNumber(member.thoriumOwed)} <ThoriumIcon />
              </span>
            </li>
          ))}
        </ul>
      </article>
    </section>
  )
}

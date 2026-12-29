import type { Member } from '../lib/types'
import { DiscordAvatar } from './DiscordAvatar'

interface Props {
  members: Member[]
}

export function PendingInvites({ members }: Props) {
  if (!members.length) return null
  return (
    <section className="panel rounded-2xl p-4">
      <h2 className="font-display text-lg text-slate-100">Pending invites</h2>
      <ul className="mt-3 space-y-3">
        {members.map((member) => (
          <li key={member.id} className="flex flex-wrap items-center gap-3 rounded-xl bg-amber-500/10 px-3 py-3 text-lg">
            <DiscordAvatar member={member} />
            <span className="font-semibold">{member.discordName || member.name}</span>
            {member.pilotId ? <span className="font-mono-num text-cyan-200">{member.pilotId}</span> : null}
          </li>
        ))}
      </ul>
    </section>
  )
}

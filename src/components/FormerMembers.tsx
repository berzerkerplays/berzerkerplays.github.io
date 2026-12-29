import type { FormerMember } from '../lib/types'

interface Props {
  members: FormerMember[]
  admin?: boolean
  onRestore?: (id: string) => void
}

export function FormerMembers({ members, admin = false, onRestore }: Props) {
  return (
    <section className="panel rounded-2xl p-4">
      <h2 className="font-display text-sm tracking-[0.18em] text-slate-300">FORMER MEMBERS</h2>
      <ul className="mt-3 space-y-2">
        {members.length === 0 && <li className="text-slate-500">No former members recorded yet.</li>}
        {members.map((member) => (
          <li key={`${member.id}-${member.leaveDate}`} className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-black/20 px-3 py-2">
            <span>
              <span className="font-semibold">{member.discordName || member.name}</span>
              <span className="ml-2 text-slate-400">{member.name}</span>
              <span className="ml-2 text-xs text-slate-500">
                {member.leaveReason} · {member.leaveDate} · {member.previousRoster === 'academy' ? 'CHOZEN ACADEMY' : 'CHOZEN'}
              </span>
            </span>
            {admin ? (
              <button className="btn btn-ghost" type="button" onClick={() => onRestore?.(member.id)}>
                Restore
              </button>
            ) : null}
          </li>
        ))}
      </ul>
    </section>
  )
}

import type { Member } from '../lib/types'

interface Props {
  members: Member[]
  admin?: boolean
  onRestore?: (id: string) => void
}

export function PendingInvites({ members, admin = false, onRestore }: Props) {
  if (!members.length && !admin) return null
  return (
    <section className="panel rounded-2xl p-4">
      <h2 className="font-display text-sm tracking-[0.18em] text-slate-300">PENDING INVITE</h2>
      <ul className="mt-3 space-y-2">
        {members.length === 0 && <li className="text-slate-500">No pending clan invites.</li>}
        {members.map((member) => (
          <li key={member.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-amber-500/10 px-3 py-2">
            <span>
              <span className="font-semibold">{member.name}</span>
              <span className="ml-2 font-mono-num text-cyan-200">{member.pilotId || '—'}</span>
              <span className="ml-2 rounded bg-amber-500/20 px-2 py-0.5 text-xs text-amber-100">Pending invite</span>
              {member.notes ? <span className="ml-2 text-sm text-slate-400">{member.notes}</span> : null}
            </span>
            {admin ? (
              <button className="btn btn-ghost" type="button" onClick={() => onRestore?.(member.id)}>
                Return to roster
              </button>
            ) : null}
          </li>
        ))}
      </ul>
    </section>
  )
}

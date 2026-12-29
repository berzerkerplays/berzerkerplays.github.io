import type { Member } from '../lib/types'

interface Props {
  members: Member[]
  admin?: boolean
  onChange?: (id: string, patch: Partial<Member>) => void
  onRestore?: (id: string) => void
}

export function PendingInvites({ members, admin = false, onChange, onRestore }: Props) {
  if (!members.length && !admin) return null
  return (
    <section className="panel rounded-2xl p-4">
      <h2 className="font-display text-lg text-slate-100">Pending invites</h2>
      <p className="mt-1 text-sm text-slate-400">Prospects waiting on clan votes.</p>
      <ul className="mt-3 space-y-3">
        {members.length === 0 && <li className="text-slate-500">No prospects right now.</li>}
        {members.map((member) => {
          const status = member.prospectStatus === 'Approved' ? 'Approved' : 'Voting'
          return (
            <li key={member.id} className="rounded-xl bg-amber-500/10 px-3 py-3">
              {admin ? (
                <div className="grid gap-2 md:grid-cols-2">
                  <label className="text-sm text-slate-300">
                    Discord name
                    <input
                      className="mt-1 w-full"
                      value={member.discordName || member.name}
                      onChange={(event) => onChange?.(member.id, { discordName: event.target.value, name: member.name || event.target.value })}
                    />
                  </label>
                  <label className="text-sm text-slate-300">
                    Pilot ID
                    <input
                      className="mt-1 w-full"
                      value={member.pilotId}
                      onChange={(event) => onChange?.(member.id, { pilotId: event.target.value })}
                    />
                  </label>
                  <label className="text-sm text-slate-300">
                    Yes votes
                    <input
                      className="mt-1 w-full"
                      type="number"
                      min={0}
                      value={member.voteYes ?? 0}
                      onChange={(event) => onChange?.(member.id, { voteYes: Number(event.target.value) || 0 })}
                    />
                  </label>
                  <label className="text-sm text-slate-300">
                    No votes
                    <input
                      className="mt-1 w-full"
                      type="number"
                      min={0}
                      value={member.voteNo ?? 0}
                      onChange={(event) => onChange?.(member.id, { voteNo: Number(event.target.value) || 0 })}
                    />
                  </label>
                  <label className="text-sm text-slate-300">
                    Status
                    <select
                      className="mt-1 w-full"
                      value={status}
                      onChange={(event) => onChange?.(member.id, { prospectStatus: event.target.value as 'Voting' | 'Approved' })}
                    >
                      <option>Voting</option>
                      <option>Approved</option>
                    </select>
                  </label>
                  {onRestore ? (
                    <button className="btn btn-ghost self-end" type="button" onClick={() => onRestore(member.id)}>
                      Add to roster
                    </button>
                  ) : null}
                </div>
              ) : (
                <div className="flex flex-wrap items-center gap-3 text-lg">
                  <span className="font-semibold">{member.discordName || member.name}</span>
                  {member.pilotId ? <span className="font-mono-num text-cyan-200">{member.pilotId}</span> : null}
                  <span>Yes {member.voteYes ?? 0}</span>
                  <span>No {member.voteNo ?? 0}</span>
                  <span className={`prospect-status ${status === 'Approved' ? 'prospect-approved' : 'prospect-voting'}`}>{status}</span>
                </div>
              )}
            </li>
          )
        })}
      </ul>
    </section>
  )
}

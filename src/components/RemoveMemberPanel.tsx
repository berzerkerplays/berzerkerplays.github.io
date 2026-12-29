import { useMemo, useState } from 'react'
import type { Member } from '../lib/types'

export function RemoveMemberPanel({
  members,
  onRemove,
}: {
  members: Member[]
  onRemove: (member: Member) => void
}) {
  const [query, setQuery] = useState('')
  const [picked, setPicked] = useState<Member | null>(null)
  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase()
    if (!needle) return members
    return members.filter((member) =>
      [member.discordName, member.name, member.pilotId].some((value) => value.toLowerCase().includes(needle)),
    )
  }, [members, query])

  if (picked) {
    return (
      <div className="space-y-3">
        <p className="text-xl">Remove {picked.discordName || picked.name} from the roster?</p>
        <div className="flex flex-wrap gap-2">
          <button className="btn btn-danger btn-big" type="button" onClick={() => onRemove(picked)}>
            Yes, remove
          </button>
          <button className="btn btn-ghost btn-big" type="button" onClick={() => setPicked(null)}>
            No
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      <input
        className="w-full text-lg"
        value={query}
        placeholder="Type a name"
        onChange={(event) => setQuery(event.target.value)}
      />
      <div className="max-h-80 space-y-2 overflow-auto">
        {visible.map((member) => (
          <button
            key={member.id}
            className="flex w-full items-center justify-between rounded-xl bg-black/25 px-4 py-3 text-left text-lg"
            type="button"
            onClick={() => setPicked(member)}
          >
            <span>{member.discordName || member.name}</span>
            <span className="text-sm text-slate-400">{member.pilotId}</span>
          </button>
        ))}
        {visible.length === 0 ? <p className="text-slate-400">No players match.</p> : null}
      </div>
    </div>
  )
}

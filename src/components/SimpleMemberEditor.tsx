import { useState } from 'react'
import type { Member, MemberStatus } from '../lib/types'
import { BirthdayField } from './BirthdayField'
import { HelpTip } from './HelpTip'

export function SimpleMemberEditor({
  member,
  members,
  onSave,
}: {
  member: Member
  members: Member[]
  onSave: (patch: Partial<Member>) => void
}) {
  const [draft, setDraft] = useState(member)

  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <label className="text-sm text-slate-300">
        💬 Discord Username
        <HelpTip text="The Discord name this player uses." />
        <input className="mt-1 w-full text-lg" value={draft.discordName} onChange={(event) => setDraft({ ...draft, discordName: event.target.value })} />
      </label>
      <label className="text-sm text-slate-300">
        🆔 Discord User ID
        <HelpTip text="The long Discord number used to tag this player." />
        <input className="mt-1 w-full text-lg" value={draft.discordUserId} onChange={(event) => setDraft({ ...draft, discordUserId: event.target.value })} />
      </label>
      <label className="text-sm text-slate-300">
        🎮 Pilot ID
        <HelpTip text="The 6-character War Robots ID used to match screenshots." />
        <input className="mt-1 w-full text-lg" value={draft.pilotId} onChange={(event) => setDraft({ ...draft, pilotId: event.target.value })} />
      </label>
      <label className="text-sm text-slate-300">
        📅 Join Date
        <HelpTip text="The day this player joined the clan." />
        <input className="mt-1 w-full text-lg" type="date" value={draft.joinDate} onChange={(event) => setDraft({ ...draft, joinDate: event.target.value })} />
      </label>
      <BirthdayField value={draft.birthday} onChange={(birthday) => setDraft({ ...draft, birthday })} />
      <label className="text-sm text-slate-300">
        ✅ Status
        <HelpTip text="Active is the normal status for a current member." />
        <select className="mt-1 w-full text-lg" value={draft.status ?? 'Active'} onChange={(event) => setDraft({ ...draft, status: event.target.value as MemberStatus })}>
          <option>Active</option>
          <option>Vacation</option>
          <option>Excused</option>
          <option>Probation</option>
          <option>Pending invite</option>
        </select>
      </label>
      <details className="sm:col-span-2 rounded-xl border border-slate-700 p-3">
        <summary className="cursor-pointer text-lg text-cyan-100">More details</summary>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <label className="text-sm text-slate-300">
            In-game name
            <HelpTip text="Optional. If blank, the Discord username is used." />
            <input className="mt-1 w-full" value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} />
          </label>
          <label className="text-sm text-slate-300">
            Discord display name
            <input className="mt-1 w-full" value={draft.discordDisplayName ?? ''} onChange={(event) => setDraft({ ...draft, discordDisplayName: event.target.value })} />
          </label>
          <label className="text-sm text-slate-300">
            Trophies
            <input className="mt-1 w-full" type="number" value={draft.trophies} onChange={(event) => setDraft({ ...draft, trophies: Number(event.target.value) })} />
          </label>
          <label className="text-sm text-slate-300">
            <span className="thorium-amount">Thorium <img className="thorium-icon" src="/img/thorium-coin.png" alt="Thorium" /></span>
            <input className="mt-1 w-full" type="number" value={draft.thoriumContributed} onChange={(event) => setDraft({ ...draft, thoriumContributed: Number(event.target.value) })} />
          </label>
          <label className="text-sm text-slate-300">
            Rank
            <input className="mt-1 w-full" value={draft.rank ?? ''} onChange={(event) => setDraft({ ...draft, rank: event.target.value })} />
          </label>
          <label className="text-sm text-slate-300">
            Alt of
            <select className="mt-1 w-full" value={draft.altOf ?? ''} onChange={(event) => setDraft({ ...draft, altOf: event.target.value || undefined })}>
              <option value="">Main account</option>
              {members.filter((entry) => entry.id !== member.id).map((entry) => (
                <option key={entry.id} value={entry.id}>{entry.discordName || entry.name}</option>
              ))}
            </select>
          </label>
          <label className="text-sm text-slate-300 sm:col-span-2">
            Notes
            <input className="mt-1 w-full" value={draft.notes} onChange={(event) => setDraft({ ...draft, notes: event.target.value })} />
          </label>
          <label className="flex items-center gap-2 text-sm text-slate-300 sm:col-span-2">
            <input type="checkbox" checked={Boolean(draft.pendingDiscord)} onChange={(event) => setDraft({ ...draft, pendingDiscord: event.target.checked })} />
            Pending Discord invite
          </label>
        </div>
      </details>
      <div className="sm:col-span-2">
        <button
          className="btn btn-cyan btn-big"
          type="button"
          onClick={() => onSave({ ...draft, name: draft.name.trim() || draft.discordName.trim() })}
        >
          Save player
        </button>
      </div>
    </div>
  )
}

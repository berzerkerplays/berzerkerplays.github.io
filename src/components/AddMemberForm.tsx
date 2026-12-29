import { useState } from 'react'
import { todayIso } from '../lib/calculations'
import { createMember, findDuplicate, isValidPilotId } from '../lib/members'
import type { Birthday, Member, MemberStatus, RosterKey, TrackerData } from '../lib/types'
import { BirthdayField } from './BirthdayField'
import { HelpTip } from './HelpTip'

interface Props {
  data: TrackerData
  roster: RosterKey
  onAdd: (member: Member, roster: RosterKey) => void
  onStatus: (message: string) => void
}

const emptyForm = {
  name: '',
  pilotId: '',
  discordDisplayName: '',
  discordName: '',
  discordUserId: '',
  clan: 'champions' as RosterKey,
  pendingDiscord: false,
  joinDate: todayIso(),
  trophies: 0,
  inGameThorium: 0,
  birthday: undefined as Birthday | undefined,
  status: 'Active' as MemberStatus,
  rank: 'Member',
  notes: '',
  altOf: '',
}

export function AddMemberForm({ data, roster, onAdd, onStatus }: Props) {
  const [form, setForm] = useState({ ...emptyForm, clan: roster, joinDate: todayIso() })
  const mains = [...data.rosters.champions, ...data.rosters.academy]

  function submit() {
    const discordName = form.discordName.trim()
    const ingameName = form.name.trim()
    const name = ingameName || discordName
    const pilotId = form.pilotId.trim().toUpperCase()
    if (!name) {
      onStatus('Enter a Discord username.')
      return
    }
    if (pilotId && !isValidPilotId(pilotId)) {
      onStatus('Pilot ID must be 6 letters or numbers.')
      return
    }
    const duplicate = findDuplicate(data, { name, pilotId })
    if (duplicate) {
      onStatus(`Duplicate member: ${duplicate.name}${duplicate.pilotId ? ` (${duplicate.pilotId})` : ''}`)
      return
    }
    const member = createMember({
      name,
      ingameName: ingameName || undefined,
      pilotId,
      discordDisplayName: form.discordDisplayName.trim() || undefined,
      discordName,
      discordUserId: form.discordUserId.trim(),
      pendingDiscord: form.pendingDiscord || (!discordName && !form.discordUserId.trim()),
      joinDate: form.joinDate || todayIso(),
      trophies: Number(form.trophies) || 0,
      inGameThorium: Number(form.inGameThorium) || 0,
      status: form.status,
      rank: form.rank.trim() || 'Member',
      notes: form.notes.trim(),
      altOf: form.altOf || undefined,
      birthday: form.birthday,
    })
    onAdd(member, form.clan)
    setForm({ ...emptyForm, clan: roster, joinDate: todayIso() })
    onStatus(`Added ${member.discordName || member.name} to ${form.clan === 'academy' ? 'CHOZEN ACADEMY' : 'CHOZEN'}.`)
  }

  return (
    <div className="grid gap-3 rounded-xl bg-black/20 p-3 md:grid-cols-2">
      <label className="text-sm text-slate-300">
        💬 Discord Username
        <HelpTip text="The Discord name this player uses." />
        <input className="mt-1 w-full text-lg" value={form.discordName} onChange={(event) => setForm({ ...form, discordName: event.target.value })} />
      </label>
      <label className="text-sm text-slate-300">
        🆔 Discord User ID
        <HelpTip text="The long Discord number used to tag this player." />
        <input className="mt-1 w-full text-lg" value={form.discordUserId} onChange={(event) => setForm({ ...form, discordUserId: event.target.value })} />
      </label>
      <label className="text-sm text-slate-300">
        🎮 Pilot ID
        <HelpTip text="The 6-character War Robots ID used to match screenshots." />
        <input className="mt-1 w-full text-lg" value={form.pilotId} onChange={(event) => setForm({ ...form, pilotId: event.target.value })} placeholder="6 characters" />
      </label>
      <label className="text-sm text-slate-300">
        📅 Join Date
        <HelpTip text="The day this player joined. Today is filled in for you." />
        <input className="mt-1 w-full text-lg" type="date" value={form.joinDate} onChange={(event) => setForm({ ...form, joinDate: event.target.value })} />
      </label>
      <BirthdayField value={form.birthday} onChange={(birthday) => setForm({ ...form, birthday })} />
      <label className="text-sm text-slate-300">
        🛡️ Clan
        <HelpTip text="CHOZEN is the main clan. Academy is the reserve clan." />
        <select className="mt-1 w-full text-lg" value={form.clan} onChange={(event) => setForm({ ...form, clan: event.target.value as RosterKey })}>
          <option value="champions">CHOZEN</option>
          <option value="academy">CHOZEN ACADEMY</option>
        </select>
      </label>
      <label className="text-sm text-slate-300">
        ✅ Status
        <HelpTip text="Active is the normal status for a current member." />
        <select className="mt-1 w-full text-lg" value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value as MemberStatus })}>
          <option>Active</option>
          <option>Vacation</option>
          <option>Excused</option>
          <option>Probation</option>
          <option>Pending invite</option>
        </select>
      </label>
      <details className="md:col-span-2 rounded-xl border border-slate-700 p-3">
        <summary className="cursor-pointer text-lg text-cyan-100">More details</summary>
        <div className="mt-3 grid gap-3 md:grid-cols-2">
          <label className="text-sm text-slate-300">
            In-game name
            <HelpTip text="Optional. If blank, the Discord username is used." />
            <input className="mt-1 w-full" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />
          </label>
          <label className="text-sm text-slate-300">
            Discord display name
            <input className="mt-1 w-full" value={form.discordDisplayName} onChange={(event) => setForm({ ...form, discordDisplayName: event.target.value })} />
          </label>
          <label className="text-sm text-slate-300">
            Starting trophies
            <input className="mt-1 w-full" type="number" value={form.trophies} onChange={(event) => setForm({ ...form, trophies: Number(event.target.value) })} />
          </label>
          <label className="text-sm text-slate-300">
            <span className="thorium-amount">Starting Thorium <img className="thorium-icon" src="/img/thorium-coin.png" alt="Thorium" /></span>
            <input className="mt-1 w-full" type="number" value={form.inGameThorium} onChange={(event) => setForm({ ...form, inGameThorium: Number(event.target.value) })} />
          </label>
          <label className="text-sm text-slate-300">
            Rank
            <input className="mt-1 w-full" value={form.rank} onChange={(event) => setForm({ ...form, rank: event.target.value })} />
          </label>
          <label className="text-sm text-slate-300">
            Alt of
            <select className="mt-1 w-full" value={form.altOf} onChange={(event) => setForm({ ...form, altOf: event.target.value })}>
              <option value="">Main account</option>
              {mains.map((member) => (
                <option key={member.id} value={member.id}>
                  {member.discordName || member.name}
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm text-slate-300 md:col-span-2">
            Notes
            <input className="mt-1 w-full" value={form.notes} onChange={(event) => setForm({ ...form, notes: event.target.value })} />
          </label>
          <label className="flex items-center gap-2 text-sm text-slate-300">
            <input type="checkbox" checked={form.pendingDiscord} onChange={(event) => setForm({ ...form, pendingDiscord: event.target.checked })} />
            Pending Discord invite
          </label>
        </div>
      </details>
      <div className="md:col-span-2">
        <button className="btn btn-gold btn-big" type="button" onClick={submit}>
          ➕ Add member
        </button>
      </div>
    </div>
  )
}

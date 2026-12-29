import { useState } from 'react'
import { todayIso } from '../lib/calculations'
import { createMember, findDuplicate, isValidPilotId } from '../lib/members'
import type { Member, MemberStatus, RosterKey, TrackerData } from '../lib/types'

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
  birthdayMonth: '',
  birthdayDay: '',
  status: 'Active' as MemberStatus,
  rank: 'Member',
  notes: '',
  altOf: '',
}

export function AddMemberForm({ data, roster, onAdd, onStatus }: Props) {
  const [form, setForm] = useState({ ...emptyForm, clan: roster })
  const mains = [...data.rosters.champions, ...data.rosters.academy]

  function submit() {
    const name = form.name.trim()
    const pilotId = form.pilotId.trim().toUpperCase()
    if (!name) {
      onStatus('Enter the in-game name.')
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
      pilotId,
      discordDisplayName: form.discordDisplayName.trim() || undefined,
      discordName: form.discordName.trim(),
      discordUserId: form.discordUserId.trim(),
      pendingDiscord: form.pendingDiscord || (!form.discordName.trim() && !form.discordUserId.trim()),
      joinDate: form.joinDate || todayIso(),
      trophies: Number(form.trophies) || 0,
      inGameThorium: Number(form.inGameThorium) || 0,
      status: form.status,
      rank: form.rank.trim() || 'Member',
      notes: form.notes.trim(),
      altOf: form.altOf || undefined,
      birthday:
        form.birthdayMonth && form.birthdayDay
          ? { month: Number(form.birthdayMonth), day: Number(form.birthdayDay) }
          : undefined,
    })
    onAdd(member, form.clan)
    setForm({ ...emptyForm, clan: roster, joinDate: todayIso() })
    onStatus(`Added ${member.name} to ${form.clan === 'academy' ? 'CHOZEN ACADEMY' : 'CHOZEN'}.`)
  }

  return (
    <div className="grid gap-3 rounded-xl bg-black/20 p-3 md:grid-cols-3">
      <label className="text-xs uppercase tracking-[0.12em] text-slate-400">
        In-game name
        <input className="mt-1 w-full" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />
      </label>
      <label className="text-xs uppercase tracking-[0.12em] text-slate-400">
        Pilot ID
        <input className="mt-1 w-full" value={form.pilotId} onChange={(event) => setForm({ ...form, pilotId: event.target.value })} placeholder="6 characters" />
      </label>
      <label className="text-xs uppercase tracking-[0.12em] text-slate-400">
        Discord display name
        <input className="mt-1 w-full" value={form.discordDisplayName} onChange={(event) => setForm({ ...form, discordDisplayName: event.target.value })} />
      </label>
      <label className="text-xs uppercase tracking-[0.12em] text-slate-400">
        Discord username
        <input className="mt-1 w-full" value={form.discordName} onChange={(event) => setForm({ ...form, discordName: event.target.value })} />
      </label>
      <label className="text-xs uppercase tracking-[0.12em] text-slate-400">
        Clan
        <select className="mt-1 w-full" value={form.clan} onChange={(event) => setForm({ ...form, clan: event.target.value as RosterKey })}>
          <option value="champions">CHOZEN</option>
          <option value="academy">CHOZEN ACADEMY</option>
        </select>
      </label>
      <label className="text-xs uppercase tracking-[0.12em] text-slate-400">
        Discord user ID
        <input className="mt-1 w-full" value={form.discordUserId} onChange={(event) => setForm({ ...form, discordUserId: event.target.value })} />
      </label>
      <label className="text-xs uppercase tracking-[0.12em] text-slate-400">
        Join date
        <input className="mt-1 w-full" type="date" value={form.joinDate} onChange={(event) => setForm({ ...form, joinDate: event.target.value })} />
      </label>
      <label className="text-xs uppercase tracking-[0.12em] text-slate-400">
        Starting trophies
        <input className="mt-1 w-full" type="number" value={form.trophies} onChange={(event) => setForm({ ...form, trophies: Number(event.target.value) })} />
      </label>
      <label className="text-xs uppercase tracking-[0.12em] text-slate-400">
        Starting Thorium
        <input className="mt-1 w-full" type="number" value={form.inGameThorium} onChange={(event) => setForm({ ...form, inGameThorium: Number(event.target.value) })} />
      </label>
      <label className="text-xs uppercase tracking-[0.12em] text-slate-400">
        Birthday month
        <input className="mt-1 w-full" type="number" min={1} max={12} value={form.birthdayMonth} onChange={(event) => setForm({ ...form, birthdayMonth: event.target.value })} />
      </label>
      <label className="text-xs uppercase tracking-[0.12em] text-slate-400">
        Birthday day
        <input className="mt-1 w-full" type="number" min={1} max={31} value={form.birthdayDay} onChange={(event) => setForm({ ...form, birthdayDay: event.target.value })} />
      </label>
      <label className="text-xs uppercase tracking-[0.12em] text-slate-400">
        Status
        <select className="mt-1 w-full" value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value as MemberStatus })}>
          <option>Active</option>
          <option>Vacation</option>
          <option>Excused</option>
          <option>Probation</option>
          <option>Pending invite</option>
        </select>
      </label>
      <label className="text-xs uppercase tracking-[0.12em] text-slate-400">
        Rank
        <input className="mt-1 w-full" value={form.rank} onChange={(event) => setForm({ ...form, rank: event.target.value })} />
      </label>
      <label className="text-xs uppercase tracking-[0.12em] text-slate-400">
        Alt of
        <select className="mt-1 w-full" value={form.altOf} onChange={(event) => setForm({ ...form, altOf: event.target.value })}>
          <option value="">Main account</option>
          {mains.map((member) => (
            <option key={member.id} value={member.id}>
              {member.name}
            </option>
          ))}
        </select>
      </label>
      <label className="text-xs uppercase tracking-[0.12em] text-slate-400 md:col-span-2">
        Notes
        <input className="mt-1 w-full" value={form.notes} onChange={(event) => setForm({ ...form, notes: event.target.value })} />
      </label>
      <label className="flex items-center gap-2 text-sm text-slate-300">
        <input type="checkbox" checked={form.pendingDiscord} onChange={(event) => setForm({ ...form, pendingDiscord: event.target.checked })} />
        Pending Discord invite
      </label>
      <div className="md:col-span-3">
        <button className="btn btn-gold" type="button" onClick={submit}>
          Add member
        </button>
      </div>
    </div>
  )
}

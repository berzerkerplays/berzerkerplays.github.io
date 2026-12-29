import { useState } from 'react'
import { todayIso } from '../lib/calculations'
import { createMember, findDuplicate, isValidPilotId } from '../lib/members'
import type { Birthday, Member, RosterKey, TrackerData } from '../lib/types'
import { BirthdayField } from './BirthdayField'
import { DiscordAvatar } from './DiscordAvatar'

interface Props {
  data: TrackerData
  roster: RosterKey
  onAdd: (member: Member, roster: RosterKey) => void
  onApprovePending?: (id: string, patch: Partial<Member>, roster: RosterKey) => void
  onDenyPending?: (id: string) => void
  onStatus: (message: string) => void
}

const emptyForm = {
  name: '',
  pilotId: '',
  discordDisplayName: '',
  discordName: '',
  discordUserId: '',
  discordAvatarUrl: '',
  clan: 'champions' as RosterKey,
  pendingDiscord: false,
  joinDate: todayIso(),
  trophies: 0,
  inGameThorium: 0,
  birthday: undefined as Birthday | undefined,
  rank: 'Member',
  notes: '',
  altOf: '',
}

export function AddMemberForm({ data, roster, onAdd, onApprovePending, onDenyPending, onStatus }: Props) {
  const [form, setForm] = useState({ ...emptyForm, clan: roster, joinDate: todayIso() })
  const [pendingId, setPendingId] = useState('')
  const mains = [...data.rosters.champions, ...data.rosters.academy]
  const pending = data.pendingInvites ?? []

  function pickPending(member: Member) {
    setPendingId(member.id)
    setForm({
      ...emptyForm,
      clan: roster,
      joinDate: todayIso(),
      name: member.name,
      pilotId: member.pilotId,
      discordName: member.discordName || member.name,
      discordUserId: member.discordUserId,
      discordAvatarUrl: member.discordAvatarUrl ?? '',
      discordDisplayName: member.discordDisplayName ?? '',
    })
  }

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
      discordAvatarUrl: form.discordAvatarUrl.trim() || undefined,
      pendingDiscord: form.pendingDiscord || (!discordName && !form.discordUserId.trim()),
      joinDate: form.joinDate || todayIso(),
      trophies: Number(form.trophies) || 0,
      inGameThorium: Number(form.inGameThorium) || 0,
      status: 'Active',
      rank: form.rank.trim() || 'Member',
      notes: form.notes.trim(),
      altOf: form.altOf || undefined,
      birthday: form.birthday,
    })
    onAdd(member, form.clan)
    setForm({ ...emptyForm, clan: roster, joinDate: todayIso() })
    setPendingId('')
    onStatus(`Added ${member.discordName || member.name} to ${form.clan === 'academy' ? 'CHOZEN ACADEMY' : 'CHOZEN'}.`)
  }

  function approve() {
    if (!pendingId || !onApprovePending) return
    onApprovePending(
      pendingId,
      {
        discordName: form.discordName.trim(),
        discordUserId: form.discordUserId.trim(),
        discordAvatarUrl: form.discordAvatarUrl.trim() || undefined,
        pilotId: form.pilotId.trim().toUpperCase(),
        name: form.name.trim() || form.discordName.trim(),
        joinDate: form.joinDate || todayIso(),
      },
      form.clan,
    )
    setForm({ ...emptyForm, clan: roster, joinDate: todayIso() })
    setPendingId('')
  }

  function deny() {
    if (!pendingId || !onDenyPending) return
    onDenyPending(pendingId)
    setForm({ ...emptyForm, clan: roster, joinDate: todayIso() })
    setPendingId('')
  }

  return (
    <div className="grid gap-3 rounded-xl bg-black/20 p-3 md:grid-cols-2">
      {pending.length ? (
        <div className="md:col-span-2 space-y-2">
          <p className="text-sm text-slate-300">Pending prospects</p>
          <div className="flex flex-wrap gap-2">
            {pending.map((member) => (
              <button
                key={member.id}
                className={`btn ${pendingId === member.id ? 'btn-gold' : 'btn-ghost'}`}
                type="button"
                onClick={() => pickPending(member)}
              >
                <DiscordAvatar member={member} size={28} interactive={false} />
                <span className="ml-2">{member.discordName || member.name}</span>
              </button>
            ))}
          </div>
        </div>
      ) : null}
      <label className="text-sm text-slate-300">
        💬 Discord Username
        <input className="mt-1 w-full text-lg" value={form.discordName} onChange={(event) => setForm({ ...form, discordName: event.target.value })} />
      </label>
      <label className="text-sm text-slate-300">
        🆔 Discord User ID
        <input className="mt-1 w-full text-lg" value={form.discordUserId} onChange={(event) => setForm({ ...form, discordUserId: event.target.value })} />
      </label>
      <label className="text-sm text-slate-300">
        🎮 Pilot ID
        <input className="mt-1 w-full text-lg" value={form.pilotId} onChange={(event) => setForm({ ...form, pilotId: event.target.value })} placeholder="6 characters" />
      </label>
      <label className="text-sm text-slate-300">
        📅 Join Date
        <input className="mt-1 w-full text-lg" type="date" value={form.joinDate} onChange={(event) => setForm({ ...form, joinDate: event.target.value })} />
      </label>
      <BirthdayField value={form.birthday} onChange={(birthday) => setForm({ ...form, birthday })} />
      <label className="text-sm text-slate-300">
        🛡️ Clan
        <select className="mt-1 w-full text-lg" value={form.clan} onChange={(event) => setForm({ ...form, clan: event.target.value as RosterKey })}>
          <option value="champions">CHOZEN</option>
          <option value="academy">CHOZEN ACADEMY</option>
        </select>
      </label>
      <details className="md:col-span-2 rounded-xl border border-slate-700 p-3">
        <summary className="cursor-pointer text-lg text-cyan-100">More details</summary>
        <div className="mt-3 grid gap-3 md:grid-cols-2">
          <label className="text-sm text-slate-300">
            In-game name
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
      <div className="md:col-span-2 flex flex-wrap gap-3">
        {pendingId ? (
          <>
            <button className="btn btn-green btn-big" type="button" onClick={approve}>
              Approve
            </button>
            <button className="btn btn-danger btn-big" type="button" onClick={deny}>
              Deny
            </button>
          </>
        ) : (
          <button className="btn btn-green btn-big" type="button" onClick={submit}>
            ➕ Add member
          </button>
        )}
      </div>
    </div>
  )
}

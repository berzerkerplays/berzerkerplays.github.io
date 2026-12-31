import { useMemo, useState } from 'react'
import { snapThoriumToFifty } from '../lib/calculations'
import { findDuplicate, findMemberRoster, isValidPilotId } from '../lib/members'
import { StatEditInput } from './StatEditInput'
import type { Member, MemberStatus, RosterKey, TrackerData } from '../lib/types'
import { BirthdayField } from './BirthdayField'
import { TitlePicker } from './TitlePicker'

interface Props {
  data: TrackerData
  roster: RosterKey
  onSave: (memberId: string, patch: Partial<Member>, roster: RosterKey) => void
  onRemove: (member: Member) => void
  onStatus: (message: string) => void
}

const STATUSES: MemberStatus[] = ['Active', 'Vacation', 'Excused', 'Probation']

function memberLabel(member: Member): string {
  return member.name || member.discordName
}

export function MemberEditor({ data, roster, onSave, onRemove, onStatus }: Props) {
  const [query, setQuery] = useState('')
  const [editingId, setEditingId] = useState('')
  const members = useMemo(() => {
    const rows = [...data.rosters.champions, ...data.rosters.academy]
    const needle = query.trim().toLowerCase()
    if (!needle) return rows
    return rows.filter((member) =>
      [member.discordName, member.name, member.pilotId, member.notes].some((value) =>
        (value || '').toLowerCase().includes(needle),
      ),
    )
  }, [data, query])

  const editing = members.find((member) => member.id === editingId)
    ?? [...data.rosters.champions, ...data.rosters.academy].find((member) => member.id === editingId)
    ?? null

  if (editing) {
    return (
      <MemberEditForm
        data={data}
        member={editing}
        roster={findMemberRoster(data, editing.id) ?? roster}
        onBack={() => setEditingId('')}
        onSave={(patch, nextRoster) => {
          onSave(editing.id, patch, nextRoster)
          setEditingId('')
        }}
        onRemove={() => onRemove(editing)}
        onStatus={onStatus}
      />
    )
  }

  return (
    <div className="member-editor">
      <p className="text-slate-300">Tap a member to change trophies, Thorium, name, or other details. Then tap Save at the bottom to publish for everyone.</p>
      <input
        className="member-editor-search"
        value={query}
        placeholder="Search name or Pilot ID"
        onChange={(event) => setQuery(event.target.value)}
      />
      <div className="member-editor-list">
        {members.map((member) => (
          <button
            key={member.id}
            className="member-editor-row"
            type="button"
            onClick={() => setEditingId(member.id)}
          >
            <span className="member-editor-row-name">
              <strong>{memberLabel(member)}</strong>
              <span>
                {member.pilotId || 'No Pilot ID'}
                {member.discordName && member.discordName !== memberLabel(member) ? ` · ${member.discordName}` : ''}
              </span>
            </span>
            <span className="member-editor-row-stats">
              <span>🏆 {member.trophies}</span>
              <span>{member.thoriumContributed} Th</span>
            </span>
          </button>
        ))}
        {members.length === 0 ? <p className="text-slate-400">No members match.</p> : null}
      </div>
    </div>
  )
}

function MemberEditForm({
  data,
  member,
  roster,
  onBack,
  onSave,
  onRemove,
  onStatus,
}: {
  data: TrackerData
  member: Member
  roster: RosterKey
  onBack: () => void
  onSave: (patch: Partial<Member>, roster: RosterKey) => void
  onRemove: () => void
  onStatus: (message: string) => void
}) {
  const [draft, setDraft] = useState<Member>(member)
  const [clan, setClan] = useState<RosterKey>(roster)

  function submit() {
    const name = draft.name.trim()
    const discordName = draft.discordName.trim()
    if (!name && !discordName) {
      onStatus('Enter a name.')
      return
    }
    const pilotId = draft.pilotId.trim().toUpperCase()
    if (pilotId && !isValidPilotId(pilotId)) {
      onStatus('Pilot ID must be 6 letters or numbers.')
      return
    }
    const duplicate = findDuplicate(data, { name: name || discordName, pilotId }, member.id)
    if (duplicate) {
      onStatus(`Duplicate member: ${duplicate.name}${duplicate.pilotId ? ` (${duplicate.pilotId})` : ''}`)
      return
    }
    onSave(
      {
        name: name || discordName,
        discordName,
        discordUserId: draft.discordUserId.trim(),
        pilotId,
        trophies: Number(draft.trophies) || 0,
        thoriumContributed: snapThoriumToFifty(Number(draft.thoriumContributed) || 0),
        joinDate: draft.joinDate,
        rank: (draft.rank ?? '').trim() || 'Member',
        notes: draft.notes.trim(),
        status: draft.status ?? 'Active',
        title: draft.title,
        birthday: draft.birthday,
      },
      clan,
    )
  }

  return (
    <div className="member-editor-form">
      <button className="btn btn-ghost" type="button" onClick={onBack}>
        Back to list
      </button>
      <label>
        In-game name
        <input value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} />
      </label>
      <label>
        Discord name
        <input value={draft.discordName} onChange={(event) => setDraft({ ...draft, discordName: event.target.value })} />
      </label>
      <label>
        Trophies
        <StatEditInput
          className=""
          value={Number(draft.trophies) || 0}
          ariaLabel="Trophies"
          onChange={(trophies) => setDraft({ ...draft, trophies })}
        />
      </label>
      <label>
        Thorium
        <StatEditInput
          className=""
          value={Number(draft.thoriumContributed) || 0}
          step={50}
          snap={snapThoriumToFifty}
          ariaLabel="Thorium"
          onChange={(thoriumContributed) => setDraft({ ...draft, thoriumContributed })}
        />
        <span className="text-sm text-slate-400">Thorium snaps to the nearest 50.</span>
      </label>
      <label>
        Pilot ID
        <input value={draft.pilotId} onChange={(event) => setDraft({ ...draft, pilotId: event.target.value })} />
      </label>
      <label>
        Join date
        <input type="date" value={draft.joinDate} onChange={(event) => setDraft({ ...draft, joinDate: event.target.value })} />
      </label>
      <label>
        Rank
        <input value={draft.rank ?? ''} onChange={(event) => setDraft({ ...draft, rank: event.target.value })} />
      </label>
      <label>
        Status
        <select
          value={draft.status ?? 'Active'}
          onChange={(event) => setDraft({ ...draft, status: event.target.value as MemberStatus })}
        >
          {STATUSES.map((status) => (
            <option key={status} value={status}>
              {status}
            </option>
          ))}
        </select>
      </label>
      <label>
        Clan
        <select value={clan} onChange={(event) => setClan(event.target.value as RosterKey)}>
          <option value="champions">CHOZEN</option>
          <option value="academy">CHOZEN ACADEMY</option>
        </select>
      </label>
      <label>
        Discord User ID
        <input value={draft.discordUserId} onChange={(event) => setDraft({ ...draft, discordUserId: event.target.value })} />
      </label>
      <TitlePicker
        value={draft.title}
        onChange={(title) => {
          const next = { ...draft }
          if (title) next.title = title
          else delete next.title
          setDraft(next)
        }}
      />
      <BirthdayField value={draft.birthday} onChange={(birthday) => setDraft({ ...draft, birthday })} />
      <label>
        Notes
        <input value={draft.notes} onChange={(event) => setDraft({ ...draft, notes: event.target.value })} />
      </label>
      <p className="text-sm text-slate-400">Save member updates this phone. Tap Save at the bottom of the page to publish for everyone.</p>
      <div className="member-editor-actions">
        <button className="btn btn-cyan btn-big" type="button" onClick={submit}>
          Save member
        </button>
        <button
          className="btn btn-danger btn-big"
          type="button"
          onClick={() => {
            if (window.confirm(`Remove ${memberLabel(member)} from the roster?`)) onRemove()
          }}
        >
          Remove
        </button>
      </div>
    </div>
  )
}

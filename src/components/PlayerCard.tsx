import { useState } from 'react'
import { altLabel, altsOf, mainMember } from '../lib/alts'
import { formatBirthday } from '../lib/birthdays'
import { formatJoinDate, formatNumber } from '../lib/calculations'
import { prestigeBadge } from '../lib/prestige'
import { effectiveStatus } from '../lib/status'
import type { ComputedMember, Member, MemberStatus, PrestigeTiers, SeasonArchive } from '../lib/types'
import { PrestigePill } from './ThoriumCell'

interface Props {
  member: ComputedMember
  lookupMembers: Member[]
  archives: SeasonArchive[]
  seasonTarget: number
  prestigeTiers?: PrestigeTiers
  adminMode?: boolean
  onSave?: (patch: Partial<Member>) => void
  onOpenMember?: (id: string) => void
  onClose: () => void
}

export function PlayerCard({
  member,
  lookupMembers,
  archives,
  seasonTarget,
  prestigeTiers,
  adminMode = false,
  onSave,
  onOpenMember,
  onClose,
}: Props) {
  const badge = prestigeBadge(member, seasonTarget, prestigeTiers)
  const history = archives
    .map((archive) => ({
      seasonId: archive.seasonId,
      row: archive.standings.find((entry) => entry.id === member.id || entry.name === member.name),
    }))
    .filter((entry) => entry.row)

  const maxThorium = Math.max(1, ...history.map((entry) => entry.row?.thoriumContributed ?? 0), member.thoriumContributed)
  const altTag = altLabel(lookupMembers, member)
  const main = mainMember(lookupMembers, member)
  const alts = altsOf(lookupMembers, member.id)
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState<Member>(member)

  return (
    <div className="fixed inset-0 z-[60] overflow-auto bg-black/75 p-4" onClick={onClose}>
      <div className="panel mx-auto mt-10 max-w-2xl rounded-2xl p-5" onClick={(event) => event.stopPropagation()}>
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="font-display text-xs tracking-[0.18em] text-cyan-300">{member.rank || 'Member'}</p>
            <h2 className="font-display text-2xl">{member.name}</h2>
            {member.ingameName && member.ingameName !== member.name ? (
              <p className="text-sm text-slate-400">In game: {member.ingameName}</p>
            ) : null}
            {member.aliases?.length ? <p className="text-sm text-slate-400">aka {member.aliases.join(', ')}</p> : null}
            <p className="text-slate-400">{effectiveStatus(member)}{member.statusReason ? ` · ${member.statusReason}` : ''}</p>
            {altTag ? <p className="mt-1 text-amber-200">{altTag}{main ? ` · ${main.name}` : ''}</p> : null}
            {badge ? <div className="mt-2"><PrestigePill badge={badge} /></div> : null}
          </div>
          <div className="flex gap-2">
            {adminMode ? (
              <button className="btn btn-gold" type="button" onClick={() => { setDraft(member); setEditing((value) => !value) }}>
                {editing ? 'Cancel edit' : 'Edit'}
              </button>
            ) : null}
            <button className="btn btn-ghost" type="button" onClick={onClose}>
              Close
            </button>
          </div>
        </div>
        {editing ? (
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <label className="text-xs uppercase tracking-[0.12em] text-slate-400">
              Name
              <input className="mt-1 w-full" value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} />
            </label>
            <label className="text-xs uppercase tracking-[0.12em] text-slate-400">
              Pilot ID
              <input className="mt-1 w-full" value={draft.pilotId} onChange={(event) => setDraft({ ...draft, pilotId: event.target.value })} />
            </label>
            <label className="text-xs uppercase tracking-[0.12em] text-slate-400">
              Discord display name
              <input className="mt-1 w-full" value={draft.discordDisplayName ?? ''} onChange={(event) => setDraft({ ...draft, discordDisplayName: event.target.value })} />
            </label>
            <label className="text-xs uppercase tracking-[0.12em] text-slate-400">
              Discord username
              <input className="mt-1 w-full" value={draft.discordName} onChange={(event) => setDraft({ ...draft, discordName: event.target.value })} />
            </label>
            <label className="text-xs uppercase tracking-[0.12em] text-slate-400">
              Discord user ID
              <input className="mt-1 w-full" value={draft.discordUserId} onChange={(event) => setDraft({ ...draft, discordUserId: event.target.value })} />
            </label>
            <label className="text-xs uppercase tracking-[0.12em] text-slate-400">
              Join date
              <input className="mt-1 w-full" type="date" value={draft.joinDate} onChange={(event) => setDraft({ ...draft, joinDate: event.target.value })} />
            </label>
            <label className="text-xs uppercase tracking-[0.12em] text-slate-400">
              Rank
              <input className="mt-1 w-full" value={draft.rank ?? ''} onChange={(event) => setDraft({ ...draft, rank: event.target.value })} />
            </label>
            <label className="text-xs uppercase tracking-[0.12em] text-slate-400">
              Trophies
              <input className="mt-1 w-full" type="number" value={draft.trophies} onChange={(event) => setDraft({ ...draft, trophies: Number(event.target.value) })} />
            </label>
            <label className="text-xs uppercase tracking-[0.12em] text-slate-400">
              Thorium
              <input className="mt-1 w-full" type="number" value={draft.thoriumContributed} onChange={(event) => setDraft({ ...draft, thoriumContributed: Number(event.target.value) })} />
            </label>
            <label className="text-xs uppercase tracking-[0.12em] text-slate-400">
              Status
              <select className="mt-1 w-full" value={draft.status ?? 'Active'} onChange={(event) => setDraft({ ...draft, status: event.target.value as MemberStatus })}>
                <option>Active</option>
                <option>Vacation</option>
                <option>Excused</option>
                <option>Probation</option>
                <option>Pending invite</option>
              </select>
            </label>
            <label className="text-xs uppercase tracking-[0.12em] text-slate-400">
              Birthday month
              <input className="mt-1 w-full" type="number" min={1} max={12} value={draft.birthday?.month ?? ''} onChange={(event) => setDraft({ ...draft, birthday: event.target.value ? { month: Number(event.target.value), day: draft.birthday?.day ?? 1 } : undefined })} />
            </label>
            <label className="text-xs uppercase tracking-[0.12em] text-slate-400">
              Birthday day
              <input className="mt-1 w-full" type="number" min={1} max={31} value={draft.birthday?.day ?? ''} onChange={(event) => setDraft({ ...draft, birthday: event.target.value ? { month: draft.birthday?.month ?? 1, day: Number(event.target.value) } : undefined })} />
            </label>
            <label className="text-xs uppercase tracking-[0.12em] text-slate-400">
              Status start
              <input className="mt-1 w-full" type="date" value={draft.statusStart ?? ''} onChange={(event) => setDraft({ ...draft, statusStart: event.target.value })} />
            </label>
            <label className="text-xs uppercase tracking-[0.12em] text-slate-400">
              Status end
              <input className="mt-1 w-full" type="date" value={draft.statusEnd ?? ''} onChange={(event) => setDraft({ ...draft, statusEnd: event.target.value })} />
            </label>
            <label className="text-xs uppercase tracking-[0.12em] text-slate-400 sm:col-span-2">
              Status reason
              <input className="mt-1 w-full" value={draft.statusReason ?? ''} onChange={(event) => setDraft({ ...draft, statusReason: event.target.value })} />
            </label>
            <label className="text-xs uppercase tracking-[0.12em] text-slate-400">
              Alt of
              <select className="mt-1 w-full" value={draft.altOf ?? ''} onChange={(event) => setDraft({ ...draft, altOf: event.target.value || undefined })}>
                <option value="">Main account</option>
                {lookupMembers.filter((entry) => entry.id !== member.id).map((entry) => (
                  <option key={entry.id} value={entry.id}>{entry.name}</option>
                ))}
              </select>
            </label>
            <label className="text-xs uppercase tracking-[0.12em] text-slate-400 sm:col-span-2">
              Aliases
              <input
                className="mt-1 w-full"
                value={(draft.aliases ?? []).join(', ')}
                onChange={(event) => setDraft({ ...draft, aliases: event.target.value.split(',').map((item) => item.trim()).filter(Boolean) })}
              />
            </label>
            <label className="text-xs uppercase tracking-[0.12em] text-slate-400 sm:col-span-2">
              Notes
              <input className="mt-1 w-full" value={draft.notes} onChange={(event) => setDraft({ ...draft, notes: event.target.value })} />
            </label>
            <label className="flex items-center gap-2 text-sm text-slate-300 sm:col-span-2">
              <input type="checkbox" checked={Boolean(draft.pendingDiscord)} onChange={(event) => setDraft({ ...draft, pendingDiscord: event.target.checked })} />
              Pending Discord invite
            </label>
            <div className="sm:col-span-2">
              <button
                className="btn btn-cyan"
                type="button"
                onClick={() => {
                  onSave?.(draft)
                  setEditing(false)
                }}
              >
                Save player
              </button>
            </div>
          </div>
        ) : (
          <>
            <dl className="mt-4 grid gap-3 sm:grid-cols-2">
              <div>
                <dt className="text-xs uppercase tracking-[0.14em] text-slate-400">Pilot ID</dt>
                <dd className="mt-1 flex items-center gap-2 font-mono-num">
                  {member.pilotId || '—'}
                  {member.pilotId ? (
                    <button
                      className="btn btn-ghost"
                      type="button"
                      onClick={() => navigator.clipboard.writeText(member.pilotId)}
                    >
                      Copy
                    </button>
                  ) : null}
                </dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-[0.14em] text-slate-400">Discord</dt>
                <dd>{member.discordDisplayName || member.discordName || '—'}</dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-[0.14em] text-slate-400">Join Date</dt>
                <dd>
                  {formatJoinDate(member.joinDate)} · {member.daysInClan} days {member.tenureBadge}
                </dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-[0.14em] text-slate-400">Birthday</dt>
                <dd>
                  {member.birthday
                    ? `${formatBirthday(member.birthday)}${member.birthday.unconfirmed ? ' (confirm date)' : ''}`
                    : main?.birthday
                      ? `${formatBirthday(main.birthday)} · main account`
                      : '—'}
                </dd>
              </div>
            </dl>
            {alts.length > 0 ? (
              <div className="mt-4">
                <p className="text-xs uppercase tracking-[0.14em] text-slate-400">Alt accounts</p>
                <ul className="mt-2 space-y-1">
                  {alts.map((alt) => (
                    <li key={alt.id}>
                      <button className="text-cyan-200" type="button" onClick={() => onOpenMember?.(alt.id)}>
                        {alt.name}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl bg-black/20 p-3">
                <p className="text-xs uppercase tracking-[0.14em] text-slate-400">Trophies vs target</p>
                <p className="font-mono-num text-lg">
                  {formatNumber(member.trophies)} / {formatNumber(member.rowTrophyTarget)}
                </p>
              </div>
              <div className="rounded-xl bg-black/20 p-3">
                <p className="text-xs uppercase tracking-[0.14em] text-slate-400">Thorium vs target</p>
                <p className="font-mono-num text-lg">
                  {formatNumber(member.thoriumContributed)} / {formatNumber(member.rowThoriumTarget)}
                </p>
              </div>
            </div>
            <div className="mt-5">
              <p className="text-xs uppercase tracking-[0.14em] text-slate-400">Season history</p>
              {history.length === 0 && <p className="mt-2 text-slate-500">No archived seasons yet.</p>}
              <div className="mt-3 flex items-end gap-2">
                {history.map((entry) => (
                  <div key={entry.seasonId} className="flex w-12 flex-col items-center gap-1">
                    <div
                      className="w-8 rounded-t bg-cyan-400/80"
                      style={{ height: `${Math.max(8, ((entry.row?.thoriumContributed ?? 0) / maxThorium) * 96)}px` }}
                      title={`${entry.seasonId}: ${entry.row?.thoriumContributed ?? 0} Thorium`}
                    />
                    <span className="text-[10px] text-slate-400">{entry.seasonId}</span>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  )
}

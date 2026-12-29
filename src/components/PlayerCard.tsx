import { useState } from 'react'
import { altLabel, altsOf, mainMember } from '../lib/alts'
import { formatBirthday } from '../lib/birthdays'
import { formatJoinDate, formatNumber, memberDisplayName } from '../lib/calculations'
import { prestigeBadge } from '../lib/prestige'
import { effectiveStatus } from '../lib/status'
import type { ComputedMember, Member, MemberStatus, PrestigeTiers, SeasonArchive } from '../lib/types'
import { BirthdayField } from './BirthdayField'
import { HelpTip } from './HelpTip'
import { PrestigePill } from './ThoriumCell'
import { ThoriumIcon } from './ThoriumIcon'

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
            <h2 className="font-display text-2xl">{memberDisplayName(member)}</h2>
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
            <label className="text-sm text-slate-300">
              💬 Discord Username
              <HelpTip text="The Discord name this player uses." />
              <input className="mt-1 w-full text-lg" value={draft.discordName} onChange={(event) => setDraft({ ...draft, discordName: event.target.value, name: draft.name || event.target.value })} />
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
                  <span className="thorium-amount">Thorium <ThoriumIcon /></span>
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
                    {lookupMembers.filter((entry) => entry.id !== member.id).map((entry) => (
                      <option key={entry.id} value={entry.id}>{entry.discordName || entry.name}</option>
                    ))}
                  </select>
                </label>
                <label className="text-sm text-slate-300">
                  Status start
                  <input className="mt-1 w-full" type="date" value={draft.statusStart ?? ''} onChange={(event) => setDraft({ ...draft, statusStart: event.target.value })} />
                </label>
                <label className="text-sm text-slate-300">
                  Status end
                  <input className="mt-1 w-full" type="date" value={draft.statusEnd ?? ''} onChange={(event) => setDraft({ ...draft, statusEnd: event.target.value })} />
                </label>
                <label className="text-sm text-slate-300 sm:col-span-2">
                  Status reason
                  <input className="mt-1 w-full" value={draft.statusReason ?? ''} onChange={(event) => setDraft({ ...draft, statusReason: event.target.value })} />
                </label>
                <label className="text-sm text-slate-300 sm:col-span-2">
                  Aliases
                  <input
                    className="mt-1 w-full"
                    value={(draft.aliases ?? []).join(', ')}
                    onChange={(event) => setDraft({ ...draft, aliases: event.target.value.split(',').map((item) => item.trim()).filter(Boolean) })}
                  />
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
                onClick={() => {
                  const next = { ...draft, name: draft.name.trim() || draft.discordName.trim() }
                  onSave?.(next)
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
                <p className="thorium-amount text-xs uppercase tracking-[0.14em] text-slate-400">
                  Thorium vs target <ThoriumIcon />
                </p>
                <p className="thorium-amount font-mono-num text-lg">
                  {formatNumber(member.thoriumContributed)} / {formatNumber(member.rowThoriumTarget)} <ThoriumIcon />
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

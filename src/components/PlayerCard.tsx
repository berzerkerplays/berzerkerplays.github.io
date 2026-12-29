import { useState } from 'react'
import { altLabel, mainMember } from '../lib/alts'
import { formatBirthday } from '../lib/birthdays'
import { formatJoinDate, formatNumber, memberDisplayName, TENURE_LEGEND } from '../lib/calculations'
import { thoriumStreak } from '../lib/streaks'
import type { ComputedMember, Member, SeasonArchive } from '../lib/types'
import { saveCardPhoto } from '../lib/cardPhoto'
import { BirthdayField } from './BirthdayField'
import { CardPhoto } from './CardPhoto'
import { ThoriumIcon } from './ThoriumIcon'

interface Props {
  member: ComputedMember
  lookupMembers: Member[]
  archives: SeasonArchive[]
  seasonTarget: number
  editRoster?: boolean
  onSave?: (patch: Partial<Member>) => void
  onPhotoChange?: (cardPhoto: string) => void
  onRemove?: () => void
  onClose: () => void
}

function statusLabel(tone: ComputedMember['thoriumTone']): string {
  if (tone === 'green') return 'Season done'
  if (tone === 'yellow') return 'On pace'
  return 'Behind'
}

export function PlayerCard({
  member,
  lookupMembers,
  archives,
  seasonTarget,
  editRoster = false,
  onSave,
  onPhotoChange,
  onRemove,
  onClose,
}: Props) {
  const streak = thoriumStreak(member, seasonTarget, archives)
  const altTag = altLabel(lookupMembers, member)
  const main = mainMember(lookupMembers, member)
  const [draft, setDraft] = useState<Member>(member)
  const [photoBusy, setPhotoBusy] = useState(false)
  const [photoStatus, setPhotoStatus] = useState('')
  const birthday = member.birthday ?? main?.birthday

  async function changePhoto(file?: File, remove = false) {
    setPhotoBusy(true)
    setPhotoStatus('')
    try {
      const cardPhoto = await saveCardPhoto({ memberId: member.id, pilotId: member.pilotId, file, remove })
      onPhotoChange?.(cardPhoto)
      setPhotoStatus(remove ? 'Photo removed.' : 'Photo saved.')
    } catch (error) {
      setPhotoStatus(error instanceof Error ? error.message : 'Could not save the photo.')
    } finally {
      setPhotoBusy(false)
    }
  }

  return (
    <div className="fixed inset-0 z-[60] overflow-auto bg-black/75 p-4" onClick={onClose}>
      <article className="player-card" onClick={(event) => event.stopPropagation()}>
        <div className="player-card-top">
          <img className="player-card-logo" src="/img/berzerker-logo.jpg" alt="BERZERKER" />
          <div className={`player-card-streak ${streak > 0 ? 'player-card-streak-on' : ''}`} title="Season Thorium streak">
            🔥 {streak}
          </div>
          <div className="player-card-avatar">
            <CardPhoto member={member} size={104} />
          </div>
          <p className="font-display text-xs tracking-[0.18em] text-amber-300">{member.rank || 'Member'}</p>
          <h2 className="font-display text-2xl text-cyan-100">{member.discordName || memberDisplayName(member)}</h2>
          {altTag ? <p className="text-sm text-amber-200">{altTag}</p> : null}
        </div>

        {editRoster ? (
          <div className="grid gap-3 p-4 sm:grid-cols-2">
            <div className="flex flex-wrap gap-2 sm:col-span-2">
              <label className="btn btn-gold">
                {member.cardPhoto ? 'Replace photo' : 'Upload photo'}
                <input
                  className="hidden"
                  type="file"
                  accept="image/*"
                  disabled={photoBusy}
                  onChange={(event) => {
                    const file = event.target.files?.[0]
                    event.target.value = ''
                    if (file) void changePhoto(file)
                  }}
                />
              </label>
              {member.cardPhoto ? (
                <button className="btn btn-ghost" type="button" disabled={photoBusy} onClick={() => void changePhoto(undefined, true)}>
                  Remove photo
                </button>
              ) : null}
            </div>
            {photoStatus ? <p className="text-sm text-amber-200 sm:col-span-2">{photoStatus}</p> : null}
            <label className="text-sm text-slate-300">
              Discord name
              <input className="mt-1 w-full" value={draft.discordName} onChange={(event) => setDraft({ ...draft, discordName: event.target.value })} />
            </label>
            <label className="text-sm text-slate-300">
              Discord User ID
              <input className="mt-1 w-full" value={draft.discordUserId} onChange={(event) => setDraft({ ...draft, discordUserId: event.target.value })} />
            </label>
            <label className="text-sm text-slate-300">
              Pilot ID
              <input className="mt-1 w-full" value={draft.pilotId} onChange={(event) => setDraft({ ...draft, pilotId: event.target.value })} />
            </label>
            <label className="text-sm text-slate-300">
              Rank
              <input className="mt-1 w-full" value={draft.rank ?? ''} onChange={(event) => setDraft({ ...draft, rank: event.target.value })} />
            </label>
            <label className="text-sm text-slate-300">
              Join date
              <input className="mt-1 w-full" type="date" value={draft.joinDate} onChange={(event) => setDraft({ ...draft, joinDate: event.target.value })} />
            </label>
            <BirthdayField value={draft.birthday} onChange={(birthdayValue) => setDraft({ ...draft, birthday: birthdayValue })} />
            <label className="text-sm text-slate-300">
              Trophies
              <input className="mt-1 w-full" type="number" value={draft.trophies} onChange={(event) => setDraft({ ...draft, trophies: Number(event.target.value) })} />
            </label>
            <label className="text-sm text-slate-300">
              <span className="thorium-amount">Thorium <ThoriumIcon /></span>
              <input className="mt-1 w-full" type="number" value={draft.thoriumContributed} onChange={(event) => setDraft({ ...draft, thoriumContributed: Number(event.target.value) })} />
            </label>
            <label className="text-sm text-slate-300 sm:col-span-2">
              Notes
              <input className="mt-1 w-full" value={draft.notes} onChange={(event) => setDraft({ ...draft, notes: event.target.value })} />
            </label>
            <div className="flex flex-wrap gap-2 sm:col-span-2">
              <button
                className="btn btn-cyan"
                type="button"
                onClick={() => {
                  onSave?.({ ...draft, name: draft.name.trim() || draft.discordName.trim() })
                  onClose()
                }}
              >
                Save
              </button>
              <button className="btn btn-ghost" type="button" onClick={onClose}>
                Cancel
              </button>
              <button
                className="btn btn-danger"
                type="button"
                onClick={() => {
                  if (window.confirm(`Remove ${member.discordName || member.name} from the roster?`)) onRemove?.()
                }}
              >
                Remove
              </button>
            </div>
          </div>
        ) : (
          <>
            <dl className="player-card-stats">
              <div className="player-card-stat">
                <dt>Pilot ID</dt>
                <dd className="font-mono-num">{member.pilotId || 'none'}</dd>
              </div>
              <div className="player-card-stat">
                <dt>Join date</dt>
                <dd className="font-mono-num">{formatJoinDate(member.joinDate)}</dd>
              </div>
              <div className="player-card-stat">
                <dt>Days in clan</dt>
                <dd title={TENURE_LEGEND}>
                  {member.daysInClan} {member.tenureBadge}
                </dd>
              </div>
              <div className="player-card-stat">
                <dt>Birthday</dt>
                <dd>
                  {birthday
                    ? `${formatBirthday(birthday)}${member.birthday?.unconfirmed ? ' (confirm date)' : ''}`
                    : 'none'}
                </dd>
              </div>
              <div className="player-card-stat">
                <dt>Trophies</dt>
                <dd className="font-mono-num">{formatNumber(member.trophies)} 🏆</dd>
              </div>
              <div className="player-card-stat">
                <dt>Thorium</dt>
                <dd className={`thorium-amount font-mono-num tone-${member.thoriumTone}`}>
                  {formatNumber(member.thoriumContributed)} <ThoriumIcon />
                </dd>
                <p className={`text-xs uppercase tracking-[0.08em] tone-${member.thoriumTone}`}>{statusLabel(member.thoriumTone)}</p>
              </div>
              <div className="player-card-stat" style={{ gridColumn: '1 / -1' }}>
                <dt>Notes</dt>
                <dd>{member.notes || 'none'}</dd>
              </div>
            </dl>
            <div className="px-4 pb-4">
              <button className="btn btn-ghost w-full" type="button" onClick={onClose}>
                Close
              </button>
            </div>
          </>
        )}
      </article>
    </div>
  )
}

import { useState } from 'react'
import { altLabel, mainMember } from '../lib/alts'
import { isBirthdayToday } from '../lib/birthdays'
import { formatNumber, memberDisplayName, snapThoriumToFifty, TENURE_LEGEND } from '../lib/calculations'
import { cardBirthdayText, cardDiscordLine, cardJoinedLine, cardPilotLine, cardStreakBadge, cardTagName } from '../lib/cardLayout'
import { thoriumStreak } from '../lib/streaks'
import type { ComputedMember, Member, SeasonArchive } from '../lib/types'
import { beginCardFileExport, cardFileName, renderCardGif, renderCardPng, saveOrShareFile } from '../lib/cardExport'
import { saveCardPhoto } from '../lib/cardPhoto'
import { findTitle } from '../lib/titles'
import { BirthdayField } from './BirthdayField'
import { CardPhoto } from './CardPhoto'
import { Modal } from './Modal'
import { StatEditInput } from './StatEditInput'
import { ThoriumIcon } from './ThoriumIcon'
import { TitlePicker } from './TitlePicker'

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

function CardHeader({
  member,
  birthdayToday,
  altTag,
}: {
  member: ComputedMember
  birthdayToday: boolean
  altTag: string | null
}) {
  return (
    <div className="player-card-top">
      <img className="player-card-logo" src="/img/berzerker-logo.jpg" alt="BERZERKER" />
      <div className="player-card-identity">
        <h2 className="player-card-name">
          <span>{cardTagName(member)}</span>
          {birthdayToday ? <span className="birthday-today-badge">🥳🎂</span> : null}
        </h2>
        {findTitle(member.title) ? (
          <p className="player-card-title">
            {findTitle(member.title)?.icon ? <img src={findTitle(member.title)?.icon} alt="" /> : null}
            <span>{findTitle(member.title)?.name}</span>
          </p>
        ) : null}
        {altTag ? <p className="player-card-alt">{altTag}</p> : null}
      </div>
    </div>
  )
}

function CardPhotoWindow({ member }: { member: ComputedMember }) {
  return (
    <div className="player-card-window">
      <div className="player-card-floor" aria-hidden="true">
        <span />
        <span />
      </div>
      <div className="player-card-floor-glow" aria-hidden="true" />
      <div className="player-card-photo">
        <CardPhoto member={member} fill />
      </div>
    </div>
  )
}

function CardFooter({ streak }: { streak: number }) {
  return (
    <div className="player-card-footer">
      <span className="player-card-footer-line" aria-hidden="true" />
      <p className={`player-card-streak-badge ${streak > 0 ? 'player-card-streak-badge-on' : ''}`}>{cardStreakBadge(streak)}</p>
      <span className="player-card-footer-line" aria-hidden="true" />
    </div>
  )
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
  const streak = thoriumStreak(member, member.thoriumShare || seasonTarget, archives)
  const altTag = altLabel(lookupMembers, member)
  const main = mainMember(lookupMembers, member)
  const [draft, setDraft] = useState<Member>(member)
  const [editingCard, setEditingCard] = useState(false)
  const [photoBusy, setPhotoBusy] = useState(false)
  const [photoStatus, setPhotoStatus] = useState('')
  const [exportBusy, setExportBusy] = useState<'gif' | 'png' | ''>('')
  const [exportStatus, setExportStatus] = useState('')
  const birthday = member.birthday ?? main?.birthday
  const displayName = member.discordName || memberDisplayName(member)

  async function downloadCard(kind: 'gif' | 'png') {
    const exportTarget = beginCardFileExport()
    setExportBusy(kind)
    setExportStatus('')
    try {
      const blob =
        kind === 'gif'
          ? await renderCardGif({ member, lookupMembers, archives, seasonTarget })
          : await renderCardPng({ member, lookupMembers, archives, seasonTarget })
      const saved = await saveOrShareFile(blob, cardFileName(displayName, kind), exportTarget)
      if (saved === 'opened') setExportStatus(kind === 'gif' ? 'GIF opened in a new tab.' : 'PNG opened in a new tab.')
    } catch (error) {
      exportTarget?.close()
      setExportStatus(error instanceof Error ? error.message : 'Could not make the card file.')
    } finally {
      setExportBusy('')
    }
  }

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
    <Modal title={displayName} onClose={onClose} variant="card">
      <div className="player-card-shell">
      <article className={`player-card ${editingCard ? 'player-card-editing' : ''}`}>
        <CardHeader member={member} birthdayToday={isBirthdayToday(birthday)} altTag={altTag} />
        <CardPhotoWindow member={member} />

        <div className="player-card-lower">
        {editingCard ? (
          <div className="player-card-edit">
            <div className="flex flex-wrap gap-2">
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
            {photoStatus ? <p className="text-sm text-red-200">{photoStatus}</p> : null}
            <label className="text-sm text-slate-200">
              In-game name
              <input className="mt-1 w-full" value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} />
            </label>
            <label className="text-sm text-slate-200">
              Discord name
              <input className="mt-1 w-full" value={draft.discordName} onChange={(event) => setDraft({ ...draft, discordName: event.target.value })} />
            </label>
            <label className="text-sm text-slate-200">
              Discord User ID
              <input className="mt-1 w-full" value={draft.discordUserId} onChange={(event) => setDraft({ ...draft, discordUserId: event.target.value })} />
            </label>
            <label className="text-sm text-slate-200">
              Pilot ID
              <input className="mt-1 w-full" value={draft.pilotId} onChange={(event) => setDraft({ ...draft, pilotId: event.target.value })} />
            </label>
            <label className="text-sm text-slate-200">
              Rank
              <input className="mt-1 w-full" value={draft.rank ?? ''} onChange={(event) => setDraft({ ...draft, rank: event.target.value })} />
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
            <label className="text-sm text-slate-200">
              Join date
              <input className="mt-1 w-full" type="date" value={draft.joinDate} onChange={(event) => setDraft({ ...draft, joinDate: event.target.value })} />
            </label>
            <BirthdayField value={draft.birthday} onChange={(birthdayValue) => setDraft({ ...draft, birthday: birthdayValue })} />
            <label className="text-sm text-slate-200">
              Trophies
              <StatEditInput
                className="mt-1 w-full"
                value={Number(draft.trophies) || 0}
                ariaLabel="Trophies"
                onChange={(trophies) => setDraft({ ...draft, trophies })}
              />
            </label>
            <label className="text-sm text-slate-200">
              <span className="thorium-amount"><ThoriumIcon /> Thorium</span>
              <StatEditInput
                className="mt-1 w-full"
                value={Number(draft.thoriumContributed) || 0}
                step={50}
                snap={snapThoriumToFifty}
                ariaLabel="Thorium"
                onChange={(thoriumContributed) => setDraft({ ...draft, thoriumContributed })}
              />
            </label>
            <label className="text-sm text-slate-200">
              Carry-over from last season
              <input
                className="mt-1 w-full"
                type="number"
                min={0}
                step={50}
                value={draft.thoriumCarryOver ?? 0}
                onChange={(event) => setDraft({ ...draft, thoriumCarryOver: Math.max(0, Number(event.target.value) || 0) })}
              />
            </label>
            <button
              className="btn btn-ghost"
              type="button"
              onClick={() => setDraft({ ...draft, thoriumCarryOver: 0 })}
            >
              Clear carry-over
            </button>
            <label className="flex items-center gap-2 text-sm text-slate-200">
              <input
                type="checkbox"
                checked={Boolean(draft.naughtyManual)}
                onChange={(event) => setDraft({ ...draft, naughtyManual: event.target.checked })}
              />
              Misconduct on Naughty List
            </label>
            <label className="text-sm text-slate-200">
              Notes
              <input className="mt-1 w-full" value={draft.notes} onChange={(event) => setDraft({ ...draft, notes: event.target.value })} />
            </label>
            <div className="flex flex-wrap gap-2">
              <button
                className="btn btn-cyan"
                type="button"
                onClick={() => {
                  onSave?.({
                    ...draft,
                    name: draft.name.trim() || draft.discordName.trim(),
                    title: draft.title,
                    cardPhoto: member.cardPhoto,
                    trophies: Number(draft.trophies) || 0,
                    thoriumContributed: snapThoriumToFifty(Number(draft.thoriumContributed) || 0),
                  })
                  setEditingCard(false)
                }}
              >
                Save
              </button>
              <button
                className="btn btn-ghost"
                type="button"
                onClick={() => {
                  setDraft(member)
                  setEditingCard(false)
                }}
              >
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
                <dt>Thorium</dt>
                <dd className={`thorium-amount font-mono-num tone-${member.thoriumTone}`}>
                  <ThoriumIcon /> {formatNumber(member.thoriumContributed)}
                </dd>
              </div>
              <div className="player-card-stat">
                <dt>Trophies</dt>
                <dd className="font-mono-num">🏆 {formatNumber(member.trophies)}</dd>
              </div>
              <div className="player-card-stat">
                <dt>Days in Clan</dt>
                <dd className="font-mono-num" title={TENURE_LEGEND}>
                  {member.tenureBadge} {member.daysInClan}
                </dd>
              </div>
            </dl>

            <div className="player-card-ability">
              <p>
                <span>PILOT ID:</span> {cardPilotLine(member)}
              </p>
              <p>
                <span>JOINED:</span> {cardJoinedLine(member)}
              </p>
              <p className="player-card-ability-wide">
                <span>DISCORD:</span> {cardDiscordLine(member)}
              </p>
              <p className={(member.thoriumCarryOver ?? 0) > 0 ? undefined : 'player-card-ability-wide'}>
                <span>BIRTHDAY:</span> {cardBirthdayText(birthday)}
                {birthday?.unconfirmed ? ' (confirm date)' : ''}
              </p>
              {(member.thoriumCarryOver ?? 0) > 0 ? (
                <p>
                  <span>OWES:</span> {formatNumber(member.thoriumCarryOver ?? 0)}
                </p>
              ) : null}
              <p className="player-card-ability-wide">
                <span>NOTES:</span> {member.notes?.trim() || 'none'}
              </p>
            </div>
          </>
        )}

        <CardFooter streak={streak} />
        </div>
      </article>

        {editingCard ? null : (
          <div className="player-card-actions">
            <div className="player-card-downloads">
              <button className="btn player-card-download" type="button" disabled={Boolean(exportBusy)} onClick={() => void downloadCard('gif')}>
                ⬇ Download GIF
              </button>
              <button className="btn btn-ghost" type="button" disabled={Boolean(exportBusy)} onClick={() => void downloadCard('png')}>
                Download PNG
              </button>
            </div>
            {exportBusy ? (
              <p className="player-card-spinner">
                <span className="player-card-spin" aria-hidden="true" />
                {exportBusy === 'gif' ? 'Making your GIF...' : 'Making your PNG...'}
              </p>
            ) : null}
            {exportStatus ? <p className="player-card-export-status">{exportStatus}</p> : null}
            {editRoster ? (
              <button
                className="btn player-card-edit-btn"
                type="button"
                onClick={() => {
                  setDraft(member)
                  setEditingCard(true)
                }}
              >
                Edit
              </button>
            ) : null}
          </div>
        )}
      </div>
    </Modal>
  )
}

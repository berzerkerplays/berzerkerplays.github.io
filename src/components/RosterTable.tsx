import { useState } from 'react'
import { formatNumber, TENURE_LEGEND } from '../lib/calculations'
import { thoriumStreak } from '../lib/streaks'
import type { ComputedMember, Member, SeasonArchive } from '../lib/types'
import { StackedName } from './StackedName'
import { StatAmount } from './StatAmount'
import { ThoriumCell } from './ThoriumCell'
import { ThoriumIcon } from './ThoriumIcon'

interface Props {
  members: ComputedMember[]
  lookupMembers?: Member[]
  seasonThoriumTarget: number
  archives?: SeasonArchive[]
  emptyMessage?: string
  editing?: boolean
  onOpen?: (member: ComputedMember) => void
  onStatChange?: (memberId: string, field: 'trophies' | 'thorium', value: number) => void
  onNotesChange?: (memberId: string, notes: string) => void
  onMove?: (memberId: string, direction: -1 | 1) => void
  onReorder?: (memberId: string, targetId: string) => void
}

function canDragRows() {
  return typeof window !== 'undefined' && window.matchMedia('(min-width: 768px)').matches
}

export function RosterTable({
  members,
  seasonThoriumTarget,
  archives = [],
  emptyMessage = 'No members match this view.',
  editing = false,
  onOpen,
  onStatChange,
  onNotesChange,
  onMove,
  onReorder,
}: Props) {
  const [draggingId, setDraggingId] = useState('')
  const [dropId, setDropId] = useState('')
  const dragEnabled = editing && canDragRows()

  return (
    <div className="panel table-wrap rounded-2xl">
      <table className={`roster ${editing ? 'roster-editing' : ''}`}>
        <thead>
          <tr>
            <th>#</th>
            <th>Discord Name</th>
            <th>Pilot ID</th>
            <th>Days in Clan</th>
            <th>Trophies</th>
            <th>
              <span className="thorium-amount">
                <ThoriumIcon /> Thorium
              </span>
            </th>
            <th>Season Days</th>
            <th>Notes</th>
          </tr>
        </thead>
        <tbody>
          {members.length === 0 && (
            <tr>
              <td colSpan={8} className="py-10 text-center text-slate-500">
                {emptyMessage}
              </td>
            </tr>
          )}
          {members.map((member, index) => {
            const streak = thoriumStreak(member, member.thoriumShare || seasonThoriumTarget, archives)
            const label = member.discordName || member.name
            return (
              <tr
                key={member.id}
                id={`member-${member.id}`}
                className={`${draggingId === member.id ? 'roster-row-dragging' : ''} ${dropId === member.id ? 'roster-row-drop' : ''}`}
                onDragOver={(event) => {
                  if (!dragEnabled || !draggingId || draggingId === member.id) return
                  event.preventDefault()
                  event.dataTransfer.dropEffect = 'move'
                  setDropId(member.id)
                }}
                onDrop={(event) => {
                  if (!dragEnabled) return
                  event.preventDefault()
                  const fromId = event.dataTransfer.getData('text/plain') || draggingId
                  if (fromId) onReorder?.(fromId, member.id)
                  setDraggingId('')
                  setDropId('')
                }}
              >
                <td className="roster-order-cell font-mono-num text-slate-400">
                  {editing ? (
                    <div className="lineup-move">
                      {dragEnabled ? (
                        <span
                          className="lineup-drag-handle"
                          draggable
                          title="Drag to reorder"
                          aria-label={`Drag ${label} to reorder`}
                          onDragStart={(event) => {
                            event.dataTransfer.effectAllowed = 'move'
                            event.dataTransfer.setData('text/plain', member.id)
                            setDraggingId(member.id)
                          }}
                          onDragEnd={() => {
                            setDraggingId('')
                            setDropId('')
                          }}
                        >
                          ⋮⋮
                        </span>
                      ) : null}
                      <button
                        className="lineup-move-btn"
                        type="button"
                        disabled={index === 0}
                        aria-label={`Move ${label} up`}
                        onClick={() => onMove?.(member.id, -1)}
                      >
                        ▲
                      </button>
                      <span className="lineup-move-order">{member.order}</span>
                      <button
                        className="lineup-move-btn"
                        type="button"
                        disabled={index === members.length - 1}
                        aria-label={`Move ${label} down`}
                        onClick={() => onMove?.(member.id, 1)}
                      >
                        ▼
                      </button>
                    </div>
                  ) : (
                    member.order
                  )}
                </td>
                <td className="roster-name-cell">
                  <button className="stacked-name-btn" type="button" title={member.discordName || member.name} onClick={() => onOpen?.(member)}>
                    <StackedName member={member} />
                  </button>
                </td>
                <td className="font-mono-num text-cyan-200">{member.pilotId || 'none'}</td>
                <td className="font-mono-num" title={TENURE_LEGEND}>
                  {member.daysInClan} {member.tenureBadge}
                </td>
                <td className={`trophy-cell thorium-block thorium-block-${member.trophyTone} font-mono-num`}>
                  {editing ? (
                    <label className="lineup-edit-field">
                      <span aria-hidden="true">🏆</span>
                      <input
                        className="lineup-edit-input"
                        type="number"
                        inputMode="numeric"
                        min={0}
                        value={member.trophies}
                        aria-label={`Trophies for ${label}`}
                        onChange={(event) => onStatChange?.(member.id, 'trophies', Math.max(0, Number(event.target.value) || 0))}
                      />
                    </label>
                  ) : (
                    <StatAmount icon={<span aria-hidden="true">🏆</span>} value={formatNumber(member.trophies)} />
                  )}
                </td>
                <td className={`thorium-block thorium-block-${member.thoriumTone}`}>
                  <ThoriumCell
                    member={member}
                    seasonTarget={seasonThoriumTarget}
                    editing={editing}
                    onThoriumChange={(value) => onStatChange?.(member.id, 'thorium', value)}
                  />
                </td>
                <td className="font-mono-num">{member.seasonDays}</td>
                <td className="roster-notes-cell max-w-xs text-slate-300" title={member.notes}>
                  {streak > 0 ? <span className="roster-streak">Season streak {streak}</span> : null}
                  {editing ? (
                    <input
                      className="lineup-edit-input lineup-edit-notes"
                      type="text"
                      value={member.notes}
                      placeholder="none"
                      aria-label={`Notes for ${label}`}
                      onChange={(event) => onNotesChange?.(member.id, event.target.value)}
                    />
                  ) : (
                    <span className="roster-note-text">{member.notes || 'none'}</span>
                  )}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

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
}: Props) {
  return (
    <div className="panel table-wrap rounded-2xl">
      <table className="roster">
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
          {members.map((member) => {
            const streak = thoriumStreak(member, seasonThoriumTarget, archives)
            return (
              <tr key={member.id} id={`member-${member.id}`}>
                <td className="font-mono-num text-slate-400">{member.order}</td>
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
                        aria-label={`Trophies for ${member.discordName || member.name}`}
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
                      aria-label={`Notes for ${member.discordName || member.name}`}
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

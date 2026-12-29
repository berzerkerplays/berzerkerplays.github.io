import { altLabel } from '../lib/alts'
import { formatBirthday, isBirthdayToday } from '../lib/birthdays'
import { formatJoinDate, formatNumber, memberDisplayName, TENURE_LEGEND } from '../lib/calculations'
import { streakLabel, thoriumStreak } from '../lib/streaks'
import type { ComputedMember, Member, SeasonArchive } from '../lib/types'
import { ThoriumCell } from './ThoriumCell'
import { ThoriumIcon } from './ThoriumIcon'

interface Props {
  members: ComputedMember[]
  lookupMembers?: Member[]
  seasonThoriumTarget: number
  archives?: SeasonArchive[]
  emptyMessage?: string
  pinnedId?: string
  onPin?: (id: string) => void
  onOpen?: (member: ComputedMember) => void
  notesEditable?: boolean
  onNotesChange?: (id: string, notes: string) => void
}

export function RosterTable({
  members,
  lookupMembers,
  seasonThoriumTarget,
  archives = [],
  emptyMessage = 'No members match this view.',
  pinnedId = '',
  onPin,
  onOpen,
  notesEditable = false,
  onNotesChange,
}: Props) {
  const rosterLookup = lookupMembers ?? members
  return (
    <div className="panel table-wrap rounded-2xl">
      <table className="roster">
        <thead>
          <tr>
            <th></th>
            <th>#</th>
            <th>Discord Name</th>
            <th>Pilot ID</th>
            <th>Join Date</th>
            <th>Days in Clan</th>
            <th>Trophies</th>
            <th>
              <span className="thorium-amount">
                Thorium <ThoriumIcon />
              </span>
            </th>
            <th>Season Days</th>
            <th>Notes</th>
          </tr>
        </thead>
        <tbody>
          {members.length === 0 && (
            <tr>
              <td colSpan={10} className="py-10 text-center text-slate-500">
                {emptyMessage}
              </td>
            </tr>
          )}
          {members.map((member) => {
            const altTag = altLabel(rosterLookup, member)
            const streak = streakLabel(thoriumStreak(member, seasonThoriumTarget, archives))
            return (
              <tr
                key={member.id}
                id={`member-${member.id}`}
                className={`${isBirthdayToday(member.birthday) ? 'birthday-today' : ''} ${pinnedId === member.id ? 'pinned-row' : ''}`}
              >
                <td>
                  <button
                    className="text-lg"
                    type="button"
                    title="Pin my row"
                    onClick={() => onPin?.(pinnedId === member.id ? '' : member.id)}
                  >
                    {pinnedId === member.id ? '★' : '☆'}
                  </button>
                </td>
                <td className="font-mono-num text-slate-400">{member.order}</td>
                <td className="font-semibold">
                  <button className="text-left" type="button" onClick={() => onOpen?.(member)}>
                    {member.discordName ? (
                      member.discordName
                    ) : (
                      <span className="italic text-slate-400">{memberDisplayName(member)}</span>
                    )}
                    {member.discordName && member.name && member.discordName !== member.name ? (
                      <span className="ml-2 text-xs font-normal text-slate-400">{member.name}</span>
                    ) : null}
                    {member.ingameName && member.ingameName !== member.name ? (
                      <span className="ml-2 text-xs font-normal text-slate-500">{member.ingameName}</span>
                    ) : null}
                    {streak ? <span className="ml-2">{streak}</span> : null}
                  </button>
                  {member.birthday ? (
                    <span className="ml-2 text-pink-200">
                      🎂 {formatBirthday(member.birthday)}
                      {member.birthday.unconfirmed ? ' (confirm date)' : ''}
                    </span>
                  ) : null}
                  {member.pendingDiscord || (!member.discordName && !member.discordUserId) ? (
                    <span className="ml-2 rounded bg-indigo-500/20 px-2 py-0.5 text-xs text-indigo-200">Invite to Discord</span>
                  ) : null}
                  {altTag ? (
                    <span className="ml-2 rounded bg-amber-500/20 px-2 py-0.5 text-xs text-amber-100">{altTag}</span>
                  ) : null}
                  {pinnedId === member.id ? (
                    <span className={`ml-2 text-xs ${member.thoriumOwed >= 50 ? 'tone-red' : 'tone-green'}`}>
                      {member.thoriumOwed >= 50 ? `OWES ${member.thoriumOwed}` : 'GREEN'}
                    </span>
                  ) : null}
                </td>
                <td className="font-mono-num text-cyan-200">{member.pilotId || 'none'}</td>
                <td className="font-mono-num">{formatJoinDate(member.joinDate)}</td>
                <td className="font-mono-num" title={TENURE_LEGEND}>
                  {member.daysInClan} {member.tenureBadge}
                </td>
                <td className={`font-mono-num bg-tone-${member.trophyTone} tone-${member.trophyTone}`}>
                  <span className="thorium-amount">
                    {formatNumber(member.trophies)} <span aria-hidden="true">🏆</span>
                  </span>
                </td>
                <td>
                  <ThoriumCell member={member} seasonTarget={seasonThoriumTarget} />
                </td>
                <td className="font-mono-num">{member.seasonDays}</td>
                <td className="max-w-xs text-slate-300" title={member.notes}>
                  {notesEditable ? (
                    <input
                      className="w-44"
                      value={member.notes}
                      placeholder="Vacation until Jan 10"
                      onChange={(event) => onNotesChange?.(member.id, event.target.value)}
                    />
                  ) : (
                    member.notes || 'none'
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

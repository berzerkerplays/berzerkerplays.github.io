import { isBirthdayToday } from '../lib/birthdays'
import { formatJoinDate, formatNumber, memberDisplayName, TENURE_LEGEND } from '../lib/calculations'
import type { ComputedMember, Member, SeasonArchive } from '../lib/types'
import { ThoriumCell } from './ThoriumCell'
import { ThoriumIcon } from './ThoriumIcon'

interface Props {
  members: ComputedMember[]
  lookupMembers?: Member[]
  seasonThoriumTarget: number
  archives?: SeasonArchive[]
  emptyMessage?: string
  onOpen?: (member: ComputedMember) => void
}

export function RosterTable({
  members,
  seasonThoriumTarget,
  archives = [],
  emptyMessage = 'No members match this view.',
  onOpen,
}: Props) {
  return (
    <div className="panel table-wrap rounded-2xl">
      <table className="roster">
        <thead>
          <tr>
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
              <td colSpan={9} className="py-10 text-center text-slate-500">
                {emptyMessage}
              </td>
            </tr>
          )}
          {members.map((member) => {
            const ingame = member.ingameName || (member.name && member.name !== member.discordName ? member.name : '')
            return (
              <tr key={member.id} id={`member-${member.id}`} className={isBirthdayToday(member.birthday) ? 'birthday-today' : ''}>
                <td className="font-mono-num text-slate-400">{member.order}</td>
                <td className="font-semibold">
                  <button className="text-left" type="button" onClick={() => onOpen?.(member)}>
                    {member.discordName ? member.discordName : <span className="italic text-slate-400">{memberDisplayName(member)}</span>}
                    {ingame ? <span className="ml-2 text-xs font-normal text-slate-400">{ingame}</span> : null}
                  </button>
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
                  <ThoriumCell member={member} seasonTarget={seasonThoriumTarget} archives={archives} />
                </td>
                <td className="font-mono-num">{member.seasonDays}</td>
                <td className="max-w-xs text-slate-300" title={member.notes}>
                  {member.notes || 'none'}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

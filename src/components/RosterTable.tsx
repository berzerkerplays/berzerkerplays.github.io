import { formatJoinDate, formatNumber, TENURE_LEGEND } from '../lib/calculations'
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
              <td colSpan={9} className="py-10 text-center text-slate-500">
                {emptyMessage}
              </td>
            </tr>
          )}
          {members.map((member) => {
            return (
              <tr key={member.id} id={`member-${member.id}`}>
                <td className="font-mono-num text-slate-400">{member.order}</td>
                <td className="roster-name-cell">
                  <button className="stacked-name-btn" type="button" title={member.discordName || member.name} onClick={() => onOpen?.(member)}>
                    <StackedName member={member} />
                  </button>
                </td>
                <td className="font-mono-num text-cyan-200">{member.pilotId || 'none'}</td>
                <td className="font-mono-num">{formatJoinDate(member.joinDate)}</td>
                <td className="font-mono-num" title={TENURE_LEGEND}>
                  {member.daysInClan} {member.tenureBadge}
                </td>
                <td className={`trophy-cell font-mono-num trophy-${member.trophyTone === 'green' ? 'met' : 'soft'}`}>
                  <StatAmount icon={<span aria-hidden="true">🏆</span>} value={formatNumber(member.trophies)} />
                </td>
                <td className={`thorium-block thorium-block-${member.thoriumTone}`}>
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

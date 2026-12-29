import { formatJoinDate, formatNumber } from '../lib/calculations'
import type { ComputedMember } from '../lib/types'

interface Props {
  members: ComputedMember[]
  emptyMessage?: string
}

export function RosterTable({ members, emptyMessage = 'No members match this view.' }: Props) {
  return (
    <div className="panel table-wrap rounded-2xl">
      <table className="roster">
        <thead>
          <tr>
            <th>#</th>
            <th>Name</th>
            <th>Pilot ID</th>
            <th>Discord Name</th>
            <th>Join Date</th>
            <th>Days in Clan</th>
            <th>Trophies</th>
            <th>Thorium Contributed</th>
            <th>Season Days</th>
            <th>Thorium Owed</th>
            <th>Notes</th>
          </tr>
        </thead>
        <tbody>
          {members.length === 0 && (
            <tr>
              <td colSpan={11} className="py-10 text-center text-slate-500">
                {emptyMessage}
              </td>
            </tr>
          )}
          {members.map((member) => (
            <tr key={member.id}>
              <td className="font-mono-num text-slate-400">{member.order}</td>
              <td className="font-semibold">{member.name}</td>
              <td className="font-mono-num text-cyan-200">{member.pilotId || '—'}</td>
              <td>{member.discordName || '—'}</td>
              <td className="font-mono-num">{formatJoinDate(member.joinDate)}</td>
              <td className="font-mono-num">
                {member.daysInClan} {member.tenureBadge}
              </td>
              <td className={`font-mono-num bg-tone-${member.trophyTone} tone-${member.trophyTone}`}>
                {formatNumber(member.trophies)}
              </td>
              <td className={`font-mono-num bg-tone-${member.thoriumTone} tone-${member.thoriumTone}`}>
                {formatNumber(member.thoriumContributed)}
              </td>
              <td className="font-mono-num">{member.seasonDays}</td>
              <td className={`font-mono-num ${member.thoriumOwed >= 50 ? 'tone-red' : 'tone-green'}`}>
                {formatNumber(member.thoriumOwed)}
              </td>
              <td className="max-w-xs truncate text-slate-300" title={member.notes}>
                {member.notes || '—'}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

import { formatBirthday } from '../lib/birthdays'
import { formatJoinDate, formatNumber } from '../lib/calculations'
import { prestigeBadge } from '../lib/prestige'
import { effectiveStatus } from '../lib/status'
import type { ComputedMember, PrestigeTiers, SeasonArchive } from '../lib/types'
import { PrestigePill } from './ThoriumCell'

interface Props {
  member: ComputedMember
  archives: SeasonArchive[]
  seasonTarget: number
  prestigeTiers?: PrestigeTiers
  onClose: () => void
}

export function PlayerCard({ member, archives, seasonTarget, prestigeTiers, onClose }: Props) {
  const badge = prestigeBadge(member, seasonTarget, prestigeTiers)
  const history = archives
    .map((archive) => ({
      seasonId: archive.seasonId,
      row: archive.standings.find((entry) => entry.id === member.id || entry.name === member.name),
    }))
    .filter((entry) => entry.row)

  const maxThorium = Math.max(1, ...history.map((entry) => entry.row?.thoriumContributed ?? 0), member.thoriumContributed)

  return (
    <div className="fixed inset-0 z-[60] overflow-auto bg-black/75 p-4" onClick={onClose}>
      <div className="panel mx-auto mt-10 max-w-2xl rounded-2xl p-5" onClick={(event) => event.stopPropagation()}>
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="font-display text-xs tracking-[0.18em] text-cyan-300">{member.rank || 'Member'}</p>
            <h2 className="font-display text-2xl">{member.name}</h2>
            <p className="text-slate-400">{effectiveStatus(member)}{member.statusReason ? ` · ${member.statusReason}` : ''}</p>
            {badge ? <div className="mt-2"><PrestigePill badge={badge} /></div> : null}
          </div>
          <button className="btn btn-ghost" type="button" onClick={onClose}>
            Close
          </button>
        </div>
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
            <dd>{member.discordName || '—'}</dd>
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
                : '—'}
            </dd>
          </div>
        </dl>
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
      </div>
    </div>
  )
}

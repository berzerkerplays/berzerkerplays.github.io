import { useState } from 'react'
import { formatNumber, TENURE_LEGEND } from '../lib/calculations'
import { seasonHistoryLabel, seasonNaughtyList } from '../lib/seasons'
import type { SeasonArchive, SeasonArchiveMember } from '../lib/types'
import { StackedName } from './StackedName'
import { StatAmount } from './StatAmount'
import { ThoriumIcon } from './ThoriumIcon'

interface Props {
  archives: SeasonArchive[]
}

function historyLineup(archive: SeasonArchive): SeasonArchiveMember[] {
  if (archive.lineup?.length) return archive.lineup
  return [...archive.standings].sort((a, b) => (a.order ?? 0) - (b.order ?? 0) || a.name.localeCompare(b.name))
}

function HistoryLineupTable({ archive }: { archive: SeasonArchive }) {
  const members = historyLineup(archive)
  const seasonTarget = archive.seasonThoriumTarget
  if (!members.length) return null

  return (
    <div className="history-lineup">
      <h3 className="font-display text-lg text-cyan-200">CHOZEN lineup</h3>
      <div className="panel table-wrap rounded-2xl">
        <table className="roster">
          <thead>
            <tr>
              <th>#</th>
              <th>Player / Discord</th>
              <th>Pilot ID</th>
              <th>Days in Clan</th>
              <th>Trophies</th>
              <th>
                <span className="thorium-amount">
                  <ThoriumIcon /> Thorium
                </span>
              </th>
              <th>Notes</th>
            </tr>
          </thead>
          <tbody>
            {members.map((member, index) => {
              const goal = member.thoriumGoal ?? seasonTarget
              return (
                <tr key={member.id}>
                  <td className="roster-order-cell font-mono-num text-slate-400">{member.order ?? index + 1}</td>
                  <td className="roster-name-cell">
                    <StackedName
                      member={{
                        name: member.name,
                        discordName: member.discordName ?? '',
                        ingameName: member.ingameName,
                        title: member.title,
                      }}
                      showBirthday={false}
                    />
                  </td>
                  <td className="font-mono-num text-cyan-200">{member.pilotId || 'none'}</td>
                  <td className="font-mono-num" title={TENURE_LEGEND}>
                    {typeof member.daysInClan === 'number' ? `${member.daysInClan} ${member.tenureBadge ?? ''}`.trim() : '—'}
                  </td>
                  <td className={`trophy-cell thorium-block thorium-block-${member.trophyTone ?? 'neutral'} font-mono-num`}>
                    <StatAmount icon={<span aria-hidden="true">🏆</span>} value={formatNumber(member.trophies)} />
                  </td>
                  <td className={`thorium-block thorium-block-${member.thoriumTone ?? 'neutral'}`}>
                    <div className="thorium-cell">
                      <div className="thorium-main">
                        <StatAmount
                          className={`font-mono-num tone-${member.thoriumTone ?? 'neutral'}`}
                          icon={<ThoriumIcon />}
                          value={formatNumber(member.thoriumContributed)}
                        />
                      </div>
                      {typeof goal === 'number' ? (
                        <p className="thorium-progress font-mono-num">
                          / {formatNumber(goal)} {member.thoriumProrated ? '(prorated)' : 'goal'}
                        </p>
                      ) : null}
                      {(member.thoriumCarryOver ?? 0) > 0 ? (
                        <p className="thorium-carry">Owes {formatNumber(member.thoriumCarryOver ?? 0)} from last season</p>
                      ) : null}
                    </div>
                  </td>
                  <td className="roster-notes-cell max-w-xs text-slate-300" title={member.notes}>
                    <span className="roster-note-text">{member.notes || 'none'}</span>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export function ClanHistory({ archives }: Props) {
  const [openLineups, setOpenLineups] = useState<Record<string, boolean>>({})

  if (!archives.length) {
    return <section className="panel rounded-2xl p-6 text-slate-400">No past seasons archived yet.</section>
  }

  return (
    <section className="space-y-4">
      {archives.map((archive) => {
        const lineupOpen = openLineups[archive.seasonId] ?? true
        return (
          <article key={archive.seasonId} className="panel rounded-2xl p-4">
            <h2 className="font-display text-xl text-cyan-200">{seasonHistoryLabel(archive)}</h2>
            <p className="text-sm text-slate-400">Started {archive.seasonStart}</p>
            <div className="history-summary mt-3 grid gap-3 md:grid-cols-3">
              <div>
                <p className="history-summary-label text-xs uppercase tracking-[0.14em] text-amber-200">Top Trophies</p>
                <div className="history-summary-list">
                  {archive.topTrophies.map((member) => (
                    <p key={member.id}>
                      {member.name} · 🏆 {formatNumber(member.trophies)}
                    </p>
                  ))}
                </div>
              </div>
              <div>
                <p className="history-summary-label thorium-amount text-xs uppercase tracking-[0.14em] text-cyan-200">
                  <ThoriumIcon /> Thorium Legends
                </p>
                <div className="history-summary-list">
                  {(archive.topGivers ?? archive.topThorium).map((member) => (
                    <p key={member.id} className="thorium-amount">
                      {member.name} · <ThoriumIcon /> {formatNumber(member.thoriumContributed)}
                    </p>
                  ))}
                </div>
              </div>
              <div>
                <p className="history-summary-label text-xs uppercase tracking-[0.14em] text-rose-200">Naughty List</p>
                <div className="history-summary-list">
                  {seasonNaughtyList(archive).length ? (
                    seasonNaughtyList(archive).map((member) => (
                      <p key={member.id} className="thorium-amount">
                        {member.name} · owed <ThoriumIcon /> {formatNumber(member.thoriumOwed)}
                      </p>
                    ))
                  ) : (
                    <p>Nobody missed the Thorium goal</p>
                  )}
                </div>
              </div>
            </div>
            <p className="thorium-amount mt-3 text-sm text-slate-400">
              {archive.completedThoriumGoal.length} completed the <ThoriumIcon /> goal
            </p>
            {historyLineup(archive).length ? (
              <div className="mt-4">
                <button
                  className="btn btn-ghost"
                  type="button"
                  aria-expanded={lineupOpen}
                  onClick={() =>
                    setOpenLineups((current) => ({ ...current, [archive.seasonId]: !lineupOpen }))
                  }
                >
                  {lineupOpen ? 'Hide season lineup' : 'Show season lineup'}
                </button>
                {lineupOpen ? <HistoryLineupTable archive={archive} /> : null}
              </div>
            ) : null}
          </article>
        )
      })}
    </section>
  )
}

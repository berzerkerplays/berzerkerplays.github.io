import { formatNumber } from '../lib/calculations'
import type { SeasonArchive } from '../lib/types'
import { ThoriumIcon } from './ThoriumIcon'

interface Props {
  archives: SeasonArchive[]
}

export function ClanHistory({ archives }: Props) {
  if (!archives.length) {
    return <section className="panel rounded-2xl p-6 text-slate-400">No past seasons archived yet.</section>
  }

  return (
    <section className="space-y-4">
      {archives.map((archive) => (
        <article key={archive.seasonId} className="panel rounded-2xl p-4">
          <h2 className="font-display text-xl text-cyan-200">Season {archive.seasonId}</h2>
          <p className="text-sm text-slate-400">Started {archive.seasonStart}</p>
          <div className="mt-3 grid gap-3 md:grid-cols-3">
            <div>
              <p className="text-xs uppercase tracking-[0.14em] text-amber-200">Top Trophies</p>
              {archive.topTrophies.map((member) => (
                <p key={member.id}>{member.name} · 🏆 {formatNumber(member.trophies)}</p>
              ))}
            </div>
            <div>
              <p className="thorium-amount text-xs uppercase tracking-[0.14em] text-cyan-200">
                <ThoriumIcon /> Thorium Legends
              </p>
              {(archive.topGivers ?? archive.topThorium).map((member) => (
                <p key={member.id} className="thorium-amount">
                  {member.name} · <ThoriumIcon /> {formatNumber(member.thoriumContributed)}
                </p>
              ))}
            </div>
            <div>
              <p className="text-xs uppercase tracking-[0.14em] text-pink-200">MVPs / 4,500 club</p>
              <p>{archive.mvps.map((member) => member.name).join(', ') || 'none'}</p>
              <p className="thorium-amount mt-2 text-sm text-slate-400">
                {archive.completedThoriumGoal.length} completed the <ThoriumIcon /> goal
              </p>
            </div>
          </div>
        </article>
      ))}
    </section>
  )
}

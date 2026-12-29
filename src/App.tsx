import { useEffect, useMemo, useState } from 'react'
import { AdminPanel } from './components/AdminPanel'
import { BirthdaysPanel } from './components/BirthdaysPanel'
import { ClanHistory } from './components/ClanHistory'
import { ClanHub } from './components/ClanHub'
import { KpiBar } from './components/KpiBar'
import { Leaderboards } from './components/Leaderboards'
import { PendingInvites } from './components/PendingInvites'
import { PlayerCard } from './components/PlayerCard'
import { RosterTable } from './components/RosterTable'
import { ThoriumLegends } from './components/ThoriumLegends'
import { computeRoster, rosterTotals, seasonClock } from './lib/calculations'
import { formatUpdatedAtPt } from './lib/time'
import { DRAFT_STORAGE_KEY, TOKEN_STORAGE_KEY } from './lib/github'
import { trackerToJson } from './lib/io'
import { parseTrackerJson } from './lib/io'
import { readPinnedMemberId, writePinnedMemberId } from './lib/pins'
import type { ComputedMember, FilterKey, RosterKey, SeasonArchive, SeasonIndex, TrackerData } from './lib/types'

type PublicTab = 'roster' | 'history'

async function loadTracker(): Promise<TrackerData> {
  const response = await fetch(`/data/tracker.json?t=${Date.now()}`, { cache: 'no-store' })
  if (!response.ok) throw new Error(`Could not load tracker data (${response.status})`)
  return parseTrackerJson(await response.text())
}

async function loadArchives(): Promise<SeasonArchive[]> {
  const indexResponse = await fetch(`/data/seasons/index.json?t=${Date.now()}`, { cache: 'no-store' })
  if (!indexResponse.ok) return []
  const index = (await indexResponse.json()) as SeasonIndex
  const archives = await Promise.all(
    (index.seasons ?? []).map(async (entry) => {
      const response = await fetch(`/data/seasons/${entry.seasonId}.json?t=${Date.now()}`, { cache: 'no-store' })
      if (!response.ok) return null
      return (await response.json()) as SeasonArchive
    }),
  )
  return archives.filter((entry): entry is SeasonArchive => Boolean(entry))
}

export default function App() {
  const [data, setData] = useState<TrackerData | null>(null)
  const [archives, setArchives] = useState<SeasonArchive[]>([])
  const [error, setError] = useState('')
  const [rosterKey, setRosterKey] = useState<RosterKey>('champions')
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<FilterKey>('all')
  const [adminOpen, setAdminOpen] = useState(false)
  const [usingDraft, setUsingDraft] = useState(false)
  const [tab, setTab] = useState<PublicTab>('roster')
  const [pinnedId, setPinnedId] = useState(() => readPinnedMemberId())
  const [selected, setSelected] = useState<ComputedMember | null>(null)
  const [adminMode, setAdminMode] = useState(() => Boolean(localStorage.getItem(TOKEN_STORAGE_KEY)))

  useEffect(() => {
    loadTracker()
      .then((tracker) => {
        const draft = localStorage.getItem(DRAFT_STORAGE_KEY)
        const next = draft ? parseTrackerJson(draft) : tracker
        if (draft) setUsingDraft(true)
        setData(next)
        if (!readPinnedMemberId() && next.creatorPilotId) {
          const main = next.rosters.champions.find((member) => member.pilotId === next.creatorPilotId)
          if (main) {
            setPinnedId(main.id)
            writePinnedMemberId(main.id)
          }
        }
      })
      .catch((err: unknown) => setError(err instanceof Error ? err.message : 'Failed to load tracker'))
    loadArchives().then(setArchives).catch(() => setArchives([]))
  }, [])

  const clock = useMemo(() => (data ? seasonClock(data.season) : null), [data])
  const birthdayMonth = clock ? Number(clock.todayIso.slice(5, 7)) : 1
  const computed = useMemo(() => {
    if (!data || !clock) return []
    return computeRoster(data.rosters[rosterKey], data.season, clock)
  }, [data, clock, rosterKey])

  const chozenRoster = useMemo(() => {
    if (!data || !clock) return []
    return computeRoster(data.rosters.champions, data.season, clock)
  }, [data, clock])

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase()
    let rows = computed.filter((member) => {
      if (!needle) return true
      return [member.name, member.ingameName ?? '', member.discordName, member.pilotId, ...(member.aliases ?? [])].some((value) =>
        value.toLowerCase().includes(needle),
      )
    })
    if (filter === 'owes') rows = rows.filter((member) => member.thoriumOwed > 0)
    if (filter === 'over') rows = rows.filter((member) => data && member.thoriumContributed > data.season.seasonThoriumTarget)
    if (filter === 'birthdays') {
      rows = rows.filter((member) => member.birthday?.month === birthdayMonth)
    }
    const sorted = [...rows]
    if (filter === 'rank') sorted.sort((a, b) => b.daysInClan - a.daysInClan || a.order - b.order)
    if (pinnedId) {
      sorted.sort((a, b) => Number(b.id === pinnedId) - Number(a.id === pinnedId))
    }
    return sorted
  }, [computed, query, filter, pinnedId, data, birthdayMonth])

  useEffect(() => {
    if (!query.trim() || visible.length !== 1) return
    document.getElementById(`member-${visible[0].id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }, [query, visible])

  const totals = rosterTotals(computed)

  if (error) {
    return <main className="p-8 text-red-300">{error}</main>
  }
  if (!data || !clock) {
    return <main className="p-8 text-cyan-200">Loading CHOZEN tracker…</main>
  }

  const lookupMembers = [...data.rosters.champions, ...data.rosters.academy]

  return (
    <div className="relative mx-auto max-w-[1500px] space-y-5 px-4 py-6 md:px-6">
      <section className="panel rounded-2xl p-4">
        <label className="block text-lg text-slate-200">
          🔎 Find a player
          <input
            className="mt-2 w-full text-lg"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Type a name, Discord, or Pilot ID"
          />
        </label>
      </section>

      <header className="panel flex flex-wrap items-center justify-between gap-4 rounded-2xl px-5 py-4">
        <div>
          <p className="font-display text-xs tracking-[0.28em] text-amber-300">CHOZEN · WAR ROBOTS</p>
          <h1 className="font-display text-3xl text-cyan-200 md:text-4xl">BERZ GANG TRACKER</h1>
          <p className="text-slate-400">
            Season day {clock.seasonDaysPassed} · {clock.seasonDaysLeft} days left · updated {formatUpdatedAtPt(data.updatedAt)}
            {usingDraft ? ' · local draft preview' : ''}
          </p>
        </div>
        <div className="flex flex-col items-end gap-2">
          <ClanHub data={data} />
          <div className="flex flex-wrap gap-2">
            <button
              className="btn btn-ghost"
              type="button"
              onClick={() => {
                localStorage.removeItem(DRAFT_STORAGE_KEY)
                setUsingDraft(false)
                loadTracker().then(setData).catch((err: unknown) => setError(err instanceof Error ? err.message : 'Reload failed'))
              }}
            >
              Refresh
            </button>
            <button className="btn btn-gold" type="button" onClick={() => setAdminOpen(true)}>
              Admin
            </button>
          </div>
        </div>
      </header>

      <div className="flex flex-wrap gap-2">
        <button className={`btn ${tab === 'roster' ? 'btn-cyan' : 'btn-ghost'}`} type="button" onClick={() => setTab('roster')}>
          ROSTER
        </button>
        <button className={`btn ${tab === 'history' ? 'btn-cyan' : 'btn-ghost'}`} type="button" onClick={() => setTab('history')}>
          CLAN HISTORY
        </button>
      </div>

      {tab === 'roster' && (
        <>
          <div className="flex flex-wrap gap-2">
            <button className={`btn ${rosterKey === 'champions' ? 'btn-cyan' : 'btn-ghost'}`} type="button" onClick={() => setRosterKey('champions')}>
              CHAMPIONS
            </button>
            <button className={`btn ${rosterKey === 'academy' ? 'btn-cyan' : 'btn-ghost'}`} type="button" onClick={() => setRosterKey('academy')}>
              CHOZEN ACADEMY
            </button>
          </div>

          <KpiBar
            season={data.season}
            clock={clock}
            rosterCount={computed.length}
            totalThorium={totals.thorium}
            totalTrophies={totals.trophies}
          />

          <Leaderboards members={computed} lookupMembers={lookupMembers} />
          {rosterKey === 'champions' && <ThoriumLegends data={data} members={chozenRoster} archives={archives} />}
          <BirthdaysPanel data={data} />

          <section className="panel rounded-2xl p-4">
            <p className="mb-3 text-lg text-slate-100">Show players</p>
            <div className="filter-chips">
              {(
                [
                  ['all', 'All'],
                  ['owes', 'Owes'],
                  ['over', 'Over requirement'],
                  ['birthdays', 'Birthdays this month'],
                  ['rank', 'Rank'],
                ] as [FilterKey, string][]
              ).map(([key, label]) => (
                <button
                  key={key}
                  className={`filter-chip ${filter === key ? 'filter-chip-on' : ''}`}
                  type="button"
                  onClick={() => setFilter(key)}
                >
                  {label}
                </button>
              ))}
            </div>
          </section>

          <PendingInvites
            members={data.pendingInvites ?? []}
            admin={adminMode}
            onChange={(id, patch) => {
              const next = structuredClone(data)
              next.pendingInvites = (next.pendingInvites ?? []).map((member) => (member.id === id ? { ...member, ...patch } : member))
              next.updatedAt = new Date().toISOString()
              localStorage.setItem(DRAFT_STORAGE_KEY, trackerToJson(next))
              setData(next)
              setUsingDraft(true)
            }}
          />

          <RosterTable
            members={visible}
            lookupMembers={lookupMembers}
            seasonThoriumTarget={data.season.seasonThoriumTarget}
            prestigeTiers={data.prestigeTiers}
            emptyMessage={
              rosterKey === 'academy' && data.rosters.academy.length === 0
                ? 'CHOZEN ACADEMY is ready for overflow members.'
                : 'No members match this view.'
            }
            pinnedId={pinnedId}
            onPin={(id) => {
              setPinnedId(id)
              writePinnedMemberId(id)
            }}
            onOpen={setSelected}
            notesEditable={adminMode}
            onNotesChange={(id, notes) => {
              const next = structuredClone(data)
              for (const roster of ['champions', 'academy'] as const) {
                const index = next.rosters[roster].findIndex((member) => member.id === id)
                if (index >= 0) next.rosters[roster][index] = { ...next.rosters[roster][index], notes }
              }
              next.updatedAt = new Date().toISOString()
              localStorage.setItem(DRAFT_STORAGE_KEY, trackerToJson(next))
              setData(next)
              setUsingDraft(true)
            }}
          />
        </>
      )}

      {tab === 'history' && <ClanHistory archives={archives} />}

      <footer className="pb-8 text-center text-sm text-slate-500">
        Public clan tracker · no login · data from GitHub Pages
      </footer>

      {selected && (
        <PlayerCard
          member={selected}
          lookupMembers={lookupMembers}
          archives={archives}
          seasonTarget={data.season.seasonThoriumTarget}
          prestigeTiers={data.prestigeTiers}
          adminMode={adminMode}
          onOpenMember={(id) => {
            const next = [...computeRoster(data.rosters.champions, data.season, clock), ...computeRoster(data.rosters.academy, data.season, clock)].find((member) => member.id === id)
            if (next) setSelected(next)
          }}
          onSave={(patch) => {
            const next = structuredClone(data)
            for (const roster of ['champions', 'academy'] as const) {
              const index = next.rosters[roster].findIndex((member) => member.id === selected.id)
              if (index >= 0) next.rosters[roster][index] = { ...next.rosters[roster][index], ...patch }
            }
            next.updatedAt = new Date().toISOString()
            localStorage.setItem(DRAFT_STORAGE_KEY, trackerToJson(next))
            setData(next)
            setUsingDraft(true)
            const refreshed = [...computeRoster(next.rosters.champions, next.season, clock), ...computeRoster(next.rosters.academy, next.season, clock)].find((member) => member.id === selected.id)
            if (refreshed) setSelected(refreshed)
          }}
          onClose={() => setSelected(null)}
        />
      )}

      {adminOpen && (
        <AdminPanel
          data={data}
          onClose={() => setAdminOpen(false)}
          onUnlocked={() => setAdminMode(true)}
          onApply={(next) => {
            setData(next)
            setUsingDraft(true)
          }}
        />
      )}
    </div>
  )
}

import { useEffect, useMemo, useState } from 'react'
import { AdminPanel } from './components/AdminPanel'
import { KpiBar } from './components/KpiBar'
import { Leaderboards } from './components/Leaderboards'
import { RosterTable } from './components/RosterTable'
import {
  computeRoster,
  rosterTotals,
  seasonClock,
} from './lib/calculations'
import { DRAFT_STORAGE_KEY } from './lib/github'
import { parseTrackerJson } from './lib/io'
import type { FilterKey, RosterKey, SortKey, TrackerData } from './lib/types'

async function loadTracker(): Promise<TrackerData> {
  const response = await fetch(`/data/tracker.json?t=${Date.now()}`, { cache: 'no-store' })
  if (!response.ok) throw new Error(`Could not load tracker data (${response.status})`)
  return parseTrackerJson(await response.text())
}

export default function App() {
  const [data, setData] = useState<TrackerData | null>(null)
  const [error, setError] = useState('')
  const [rosterKey, setRosterKey] = useState<RosterKey>('champions')
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<FilterKey>('all')
  const [sort, setSort] = useState<SortKey>('order')
  const [adminOpen, setAdminOpen] = useState(false)
  const [usingDraft, setUsingDraft] = useState(false)

  useEffect(() => {
    loadTracker()
      .then((tracker) => {
        const draft = localStorage.getItem(DRAFT_STORAGE_KEY)
        if (draft) {
          setData(parseTrackerJson(draft))
          setUsingDraft(true)
        } else {
          setData(tracker)
        }
      })
      .catch((err: unknown) => setError(err instanceof Error ? err.message : 'Failed to load tracker'))
  }, [])

  const clock = useMemo(() => (data ? seasonClock(data.season) : null), [data])
  const computed = useMemo(() => {
    if (!data || !clock) return []
    return computeRoster(data.rosters[rosterKey], data.season, clock)
  }, [data, clock, rosterKey])

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase()
    let rows = computed.filter((member) => {
      if (!needle) return true
      return [member.name, member.discordName, member.pilotId].some((value) =>
        value.toLowerCase().includes(needle),
      )
    })
    if (filter === 'onTrack') rows = rows.filter((member) => member.onTrack)
    if (filter === 'low') rows = rows.filter((member) => member.lowContributor)
    const sorted = [...rows]
    if (sort === 'trophies') sorted.sort((a, b) => b.trophies - a.trophies || a.order - b.order)
    if (sort === 'thorium') sorted.sort((a, b) => b.thoriumContributed - a.thoriumContributed || a.order - b.order)
    if (sort === 'owed') sorted.sort((a, b) => b.thoriumOwed - a.thoriumOwed || a.order - b.order)
    if (sort === 'days') sorted.sort((a, b) => b.daysInClan - a.daysInClan || a.order - b.order)
    return sorted
  }, [computed, query, filter, sort])

  const totals = rosterTotals(computed)

  if (error) {
    return <main className="p-8 text-red-300">{error}</main>
  }
  if (!data || !clock) {
    return <main className="p-8 text-cyan-200">Loading BERZ GANG TRACKER…</main>
  }

  return (
    <div className="relative mx-auto max-w-[1500px] space-y-5 px-4 py-6 md:px-6">
      <header className="panel flex flex-wrap items-center justify-between gap-4 rounded-2xl px-5 py-4">
        <div>
          <p className="font-display text-xs tracking-[0.28em] text-amber-300">CHOZEN CLAN · WAR ROBOTS</p>
          <h1 className="font-display text-3xl text-cyan-200 md:text-4xl">BERZ GANG TRACKER</h1>
          <p className="text-slate-400">
            Season day {clock.seasonDaysPassed} · {clock.seasonDaysLeft} days left · updated {new Date(data.updatedAt).toLocaleString()}
            {usingDraft ? ' · local draft preview' : ''}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <a className="btn btn-ghost" href={data.webshopUrl} target="_blank" rel="noreferrer">
            Free Thorium
          </a>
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
      </header>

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

      <Leaderboards members={computed} />

      <section className="panel flex flex-wrap items-end gap-3 rounded-2xl p-4">
        <label className="min-w-56 flex-1 text-xs uppercase tracking-[0.14em] text-slate-400">
          Search Name, Discord, or Pilot ID
          <input className="mt-1 w-full" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search roster" />
        </label>
        <label className="text-xs uppercase tracking-[0.14em] text-slate-400">
          Filter
          <select className="mt-1 block" value={filter} onChange={(event) => setFilter(event.target.value as FilterKey)}>
            <option value="all">All</option>
            <option value="onTrack">On Track</option>
            <option value="low">Low Contributors</option>
          </select>
        </label>
        <label className="text-xs uppercase tracking-[0.14em] text-slate-400">
          Sort
          <select className="mt-1 block" value={sort} onChange={(event) => setSort(event.target.value as SortKey)}>
            <option value="order">War Robots order</option>
            <option value="trophies">Trophies</option>
            <option value="thorium">Thorium</option>
            <option value="owed">Owed</option>
            <option value="days">Days in Clan</option>
          </select>
        </label>
      </section>

      <RosterTable
        members={visible}
        emptyMessage={
          rosterKey === 'academy' && data.rosters.academy.length === 0
            ? 'CHOZEN ACADEMY is ready for academy members.'
            : 'No members match this view.'
        }
      />

      <footer className="pb-8 text-center text-sm text-slate-500">
        Public clan tracker · no login · data from GitHub Pages
      </footer>

      {adminOpen && (
        <AdminPanel
          data={data}
          onClose={() => setAdminOpen(false)}
          onApply={(next) => {
            setData(next)
            setUsingDraft(true)
          }}
        />
      )}
    </div>
  )
}

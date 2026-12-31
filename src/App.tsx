import { useEffect, useMemo, useState } from 'react'
import { AddMemberForm } from './components/AddMemberForm'
import { CalendarPanel } from './components/CalendarPanel'
import { ClanHistory } from './components/ClanHistory'
import { ClanHub } from './components/ClanHub'
import { RosterSummary } from './components/KpiBar'
import { Leaderboards } from './components/Leaderboards'
import { MemberEditor } from './components/MemberEditor'
import { Modal } from './components/Modal'
import { OfficerBar } from './components/OfficerBar'
import { OwnerUnlock } from './components/OwnerUnlock'
import { PendingInvites } from './components/PendingInvites'
import { PlayerCard } from './components/PlayerCard'
import { RemoveMemberPanel } from './components/RemoveMemberPanel'
import { RosterTable } from './components/RosterTable'
import { SeasonPanel } from './components/SeasonPanel'
import { UpdateWizard } from './components/UpdateWizard'
import { createBackendPublisher, fetchOfficerSession, loadWorkerUrl, type OfficerSession } from './lib/backendPublisher'
import { attachKnownCardPhoto, preserveCardPhotos } from './lib/cardPhotos'
import { cloneTracker, computeRoster, resolvedSeasonEnd, rosterTotals, seasonClock, seasonEndInstant, seasonEndWindowOpen, snapThoriumToFifty } from './lib/calculations'
import { buildDiscordPayload } from './lib/discordMessages'
import { DRAFT_STORAGE_KEY, loadGithubToken } from './lib/github'
import { createGithubTokenPublisher } from './lib/githubPublisher'
import { parseTrackerJson, trackerToJson } from './lib/io'
import { appendChangeLog, applyLineupDrafts, applyLineupOrders, denyPendingInvite, findMemberRoster, moveIdByNeighbor, moveIdToTarget, patchMember, restorePendingInvite, retireMember, type LineupDraft } from './lib/members'
import { memberMatchesSearch } from './lib/memberSearch'
import type { Publisher } from './lib/publisher'
import { buildSeasonArchive, resetSeasonStats } from './lib/seasons'
import { formatSeasonCountdown, formatSeasonEndPt } from './lib/time'
import { todayIso } from './lib/calculations'
import { fetchPreviousTrackerJson } from './lib/undo'
import type { ComputedMember, FilterKey, RosterKey, SeasonArchive, SeasonIndex, TrackerData } from './lib/types'

type PublicTab = 'roster' | 'history'
type OfficerPanel = 'add' | 'remove' | 'season' | 'update' | 'post' | 'edit' | 'unlock' | ''
const OWNER_DISCORD_ID = '989976926275928144'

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
  const [filter, setFilter] = useState<FilterKey>('all')
  const [search, setSearch] = useState('')
  const [now, setNow] = useState(() => new Date())
  const [usingDraft, setUsingDraft] = useState(false)
  const [tab, setTab] = useState<PublicTab>('roster')
  const [selected, setSelected] = useState<ComputedMember | null>(null)
  const [workerUrl, setWorkerUrl] = useState('')
  const [session, setSession] = useState<OfficerSession>({ signedIn: false })
  const [officerMode, setOfficerMode] = useState(false)
  const [githubToken, setGithubToken] = useState(() => loadGithubToken())
  const [lineupEditing, setLineupEditing] = useState(false)
  const [lineupDrafts, setLineupDrafts] = useState<Record<string, LineupDraft>>({})
  const [lineupOrders, setLineupOrders] = useState<Partial<Record<RosterKey, string[]>>>({})
  const [panel, setPanel] = useState<OfficerPanel>('')
  const [changeCount, setChangeCount] = useState(0)
  const [undoStack, setUndoStack] = useState<TrackerData[]>([])
  const [savedReady, setSavedReady] = useState(false)
  const [toast, setToast] = useState('')
  const [busy, setBusy] = useState(false)
  const [pendingArchive, setPendingArchive] = useState<SeasonArchive | null>(null)
  const [confirmEnd, setConfirmEnd] = useState(false)
  const [status, setStatus] = useState('')

  useEffect(() => {
    loadTracker()
      .then((tracker) => {
        const draft = localStorage.getItem(DRAFT_STORAGE_KEY)
        const next = draft ? parseTrackerJson(draft) : tracker
        if (draft) {
          setUsingDraft(true)
          setChangeCount(1)
        }
        setData(next)
      })
      .catch((err: unknown) => setError(err instanceof Error ? err.message : 'Failed to load tracker'))
    loadArchives().then(setArchives).catch(() => setArchives([]))
    loadWorkerUrl()
      .then(async (url) => {
        setWorkerUrl(url)
        setSession(await fetchOfficerSession(url))
      })
      .catch(() => setSession({ signedIn: false }))
  }, [])

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 15_000)
    return () => window.clearInterval(timer)
  }, [])

  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => {
      if (changeCount <= 0) return
      event.preventDefault()
      event.returnValue = ''
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [changeCount])

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(''), 2500)
    return () => window.clearTimeout(timer)
  }, [toast])

  const clock = useMemo(() => (data ? seasonClock(data.season, now) : null), [data, now])
  const previewData = useMemo(() => {
    if (!data || !lineupEditing) return data
    return applyLineupOrders(applyLineupDrafts(data, lineupDrafts), lineupOrders)
  }, [data, lineupDrafts, lineupOrders, lineupEditing])
  const computed = useMemo(() => {
    if (!previewData || !clock) return []
    return computeRoster(previewData.rosters[rosterKey], previewData.season, clock)
  }, [previewData, clock, rosterKey])

  const visible = useMemo(() => {
    let rows = [...computed]
    if (filter === 'owes') rows = rows.filter((member) => member.thoriumOwed > 0)
    if (filter === 'over') rows = rows.filter((member) => member.thoriumContributed > member.thoriumGoal)
    if (search.trim()) rows = rows.filter((member) => memberMatchesSearch(member, search))
    return rows
  }, [computed, filter, search])

  const totals = rosterTotals(computed)
  const selectedLive = useMemo(() => {
    if (!selected || !data || !clock) return null
    const rows = [
      ...computeRoster(data.rosters.champions, data.season, clock),
      ...computeRoster(data.rosters.academy, data.season, clock),
    ]
    return rows.find((member) => member.id === selected.id) ?? null
  }, [selected, data, clock])

  function officerName() {
    return session.officer?.globalName || session.officer?.username || (githubToken ? 'owner' : 'officer')
  }

  function currentPublisher(): Publisher | null {
    if (session.signedIn && workerUrl) return createBackendPublisher(workerUrl)
    if (githubToken) return createGithubTokenPublisher(githubToken)
    return null
  }

  function commit(next: TrackerData) {
    if (data) setUndoStack((stack) => [...stack, cloneTracker(data)])
    next.updatedAt = new Date().toISOString()
    localStorage.setItem(DRAFT_STORAGE_KEY, trackerToJson(next))
    setData(next)
    setUsingDraft(true)
    setChangeCount((count) => count + 1)
    setSavedReady(false)
  }

  function startLineupEdit() {
    if (!canEditNow() || !officerMode) return
    setLineupEditing(true)
    setLineupDrafts({})
    setLineupOrders({})
  }

  function cancelLineupEdit() {
    setLineupEditing(false)
    setLineupDrafts({})
    setLineupOrders({})
  }

  function moveLineupMember(memberId: string, direction: -1 | 1) {
    if (!data) return
    const roster = findMemberRoster(data, memberId)
    if (!roster) return
    const visibleIds = visible.map((member) => member.id)
    const index = visibleIds.indexOf(memberId)
    const neighborId = visibleIds[index + direction]
    if (index < 0 || !neighborId) return
    setLineupOrders((orders) => ({
      ...orders,
      [roster]: moveIdByNeighbor(
        orders[roster] ?? data.rosters[roster].map((member) => member.id),
        memberId,
        neighborId,
        direction < 0 ? 'before' : 'after',
      ),
    }))
  }

  function reorderLineupMember(memberId: string, targetId: string) {
    if (!data) return
    const roster = findMemberRoster(data, memberId)
    if (!roster || findMemberRoster(data, targetId) !== roster) return
    setLineupOrders((orders) => ({
      ...orders,
      [roster]: moveIdToTarget(orders[roster] ?? data.rosters[roster].map((member) => member.id), memberId, targetId),
    }))
  }

  function updateLineupDraft(memberId: string, patch: Partial<LineupDraft>) {
    if (!data) return
    const current = [...data.rosters.champions, ...data.rosters.academy].find((member) => member.id === memberId)
    if (!current) return
    setLineupDrafts((drafts) => {
      const previous = drafts[memberId]
      return {
        ...drafts,
        [memberId]: {
          trophies: patch.trophies ?? previous?.trophies ?? current.trophies,
          thorium: patch.thorium ?? previous?.thorium ?? current.thoriumContributed,
          notes: patch.notes ?? previous?.notes ?? current.notes,
        },
      }
    })
  }

  function canEditNow() {
    return session.signedIn || Boolean(githubToken)
  }

  async function saveSite() {
    const publisher = currentPublisher()
    if (!data || !publisher) {
      setStatus('Unlock editing first.')
      setPanel('unlock')
      return false
    }
    const source = lineupEditing
      ? applyLineupOrders(
          applyLineupDrafts(
            data,
            Object.fromEntries(
              Object.entries(lineupDrafts).map(([id, draft]) => [
                id,
                { ...draft, notes: draft.notes.trim(), thorium: snapThoriumToFifty(draft.thorium) },
              ]),
            ),
          ),
          lineupOrders,
        )
      : data
    setBusy(true)
    setStatus('')
    try {
      const stamped = appendChangeLog(preserveCardPhotos(source, cloneTracker(source)), officerName(), 'publish', 'Saved the clan list')
      const extraFiles = []
      if (pendingArchive) {
        extraFiles.push({
          path: `public/data/seasons/${pendingArchive.seasonId}.json`,
          contents: `${JSON.stringify(pendingArchive, null, 2)}\n`,
          message: `Archive season ${pendingArchive.seasonId}`,
        })
        let index: SeasonIndex = { seasons: [] }
        try {
          const response = await fetch(`/data/seasons/index.json?t=${Date.now()}`, { cache: 'no-store' })
          if (response.ok) index = (await response.json()) as SeasonIndex
        } catch {
          index = { seasons: [] }
        }
        index.seasons = [
          ...index.seasons.filter((entry) => entry.seasonId !== pendingArchive.seasonId),
          { seasonId: pendingArchive.seasonId, seasonStart: pendingArchive.seasonStart, archivedAt: pendingArchive.archivedAt },
        ]
        extraFiles.push({
          path: 'public/data/seasons/index.json',
          contents: `${JSON.stringify(index, null, 2)}\n`,
          message: 'Update season index',
        })
        setPendingArchive(null)
      }
      await publisher.publish({
        trackerJson: trackerToJson(stamped),
        extraFiles,
        updatedBy: officerName(),
      })
      localStorage.removeItem(DRAFT_STORAGE_KEY)
      setData(stamped)
      setUsingDraft(false)
      setChangeCount(0)
      setUndoStack([])
      setSavedReady(true)
      setLineupEditing(false)
      setLineupDrafts({})
      setLineupOrders({})
      setToast('Saved')
      return true
    } catch (err) {
      setStatus(err instanceof Error ? err.message : 'Save failed')
      return false
    } finally {
      setBusy(false)
    }
  }

  async function postDiscord() {
    const publisher = currentPublisher()
    if (!data || !publisher) {
      setStatus('Unlock editing first.')
      return false
    }
    setBusy(true)
    try {
      const payload = buildDiscordPayload('roster', data, { roster: rosterKey })
      await publisher.postDiscord({
        channel: payload.channel,
        messageType: 'roster',
        message: payload.message,
        updatedBy: officerName(),
      })
      setToast('Posted')
      return true
    } catch (err) {
      setStatus(err instanceof Error ? err.message : 'Post failed')
      return false
    } finally {
      setBusy(false)
    }
  }

  async function undoLast() {
    if (undoStack.length && data) {
      const previous = undoStack[undoStack.length - 1]
      setUndoStack((stack) => stack.slice(0, -1))
      localStorage.setItem(DRAFT_STORAGE_KEY, trackerToJson(previous))
      setData(previous)
      setChangeCount((count) => Math.max(0, count - 1))
      setUsingDraft(true)
      return
    }
    const publisher = currentPublisher()
    if (!savedReady || !publisher) {
      setStatus('Nothing to undo.')
      return
    }
    setBusy(true)
    try {
      const restored = parseTrackerJson(await fetchPreviousTrackerJson())
      const stamped = appendChangeLog(restored, officerName(), 'undo', 'Undid the last save')
      await publisher.publish({
        trackerJson: trackerToJson(stamped),
        updatedBy: officerName(),
      })
      setData(stamped)
      setSavedReady(false)
      setToast('Undone')
    } catch (err) {
      setStatus(err instanceof Error ? err.message : 'Undo failed')
    } finally {
      setBusy(false)
    }
  }

  if (error) {
    return <main className="p-8 text-red-300">{error}</main>
  }
  if (!data || !clock) {
    return <main className="p-8 text-cyan-200">Loading CHOZEN tracker…</main>
  }

  const lookupMembers = [...data.rosters.champions, ...data.rosters.academy]
  const canEdit = session.signedIn || Boolean(githubToken)
  const editing = canEdit && officerMode
  const isOwner = session.signedIn && session.officer?.id === OWNER_DISCORD_ID

  return (
    <div className={`relative mx-auto max-w-[1500px] space-y-5 px-4 py-6 md:px-6 ${editing ? 'officer-page' : ''}`}>
      <header className="panel header-card rounded-2xl px-5 py-4">
        <div className="header-brand min-w-0">
          <p className="font-display text-xs tracking-[0.28em] text-amber-300">CHOZEN · WAR ROBOTS</p>
          <h1 className="font-display text-3xl text-cyan-200 md:text-4xl">BERZ GANG TRACKER</h1>
          <p className="text-lg text-slate-200">
            {formatSeasonCountdown(seasonEndInstant(resolvedSeasonEnd(data.season)) - now.getTime())}
          </p>
          <p className="text-xs text-slate-500">
            {formatSeasonEndPt(resolvedSeasonEnd(data.season))}
            {usingDraft ? ' · not saved yet' : ''}
          </p>
        </div>
        <div className="header-controls">
          <ClanHub data={data} />
          <button
            className="btn btn-ghost"
            type="button"
            onClick={() => {
              if (changeCount > 0 && !window.confirm('You have unsaved changes. Refresh anyway?')) return
              localStorage.removeItem(DRAFT_STORAGE_KEY)
              setUsingDraft(false)
              setChangeCount(0)
              setUndoStack([])
              loadTracker().then(setData).catch((err: unknown) => setError(err instanceof Error ? err.message : 'Reload failed'))
            }}
          >
            Refresh
          </button>
          {canEdit ? (
            <button
              className={`officer-switch ${officerMode ? 'officer-switch-on' : ''}`}
              type="button"
              onClick={() => {
                if (officerMode && (changeCount > 0 || lineupEditing) && !window.confirm('You have unsaved changes. Turn Officer Mode off?')) return
                setOfficerMode((value) => !value)
                setPanel('')
                setLineupEditing(false)
                setLineupDrafts({})
                setLineupOrders({})
              }}
            >
              Officer Mode {officerMode ? 'On' : 'Off'}
            </button>
          ) : (
            <button className="btn btn-gold" type="button" onClick={() => setPanel('unlock')}>
              Sign in
            </button>
          )}
          {isOwner ? (
            <button className="btn btn-ghost" type="button" onClick={() => setPanel('unlock')}>
              Owner
            </button>
          ) : null}
        </div>
      </header>

      {status ? <p className="rounded-xl border border-amber-400/40 bg-amber-500/10 px-4 py-3 text-amber-100">{status}</p> : null}

      {panel === 'unlock' ? (
        <Modal title="Unlock editing" onClose={() => setPanel('')}>
          <OwnerUnlock
            workerUrl={workerUrl}
            hasToken={Boolean(githubToken)}
            onStatus={setStatus}
            onUnlocked={(token) => {
              setGithubToken(token)
              setOfficerMode(true)
              setPanel('')
              setToast('Editing unlocked')
            }}
            onCleared={() => {
              setGithubToken('')
              if (!session.signedIn) setOfficerMode(false)
              setPanel('')
            }}
          />
        </Modal>
      ) : null}

      <div className="tab-row">
        <button className={`btn ${tab === 'roster' ? 'btn-cyan' : 'btn-ghost'}`} type="button" onClick={() => setTab('roster')}>
          ROSTER
        </button>
        <button className={`btn ${tab === 'history' ? 'btn-cyan' : 'btn-ghost'}`} type="button" onClick={() => setTab('history')}>
          CLAN HISTORY
        </button>
      </div>

      {editing && panel === 'update' ? (
        <Modal title="📸 Update Clan" onClose={() => setPanel('')}>
          <UpdateWizard
            data={data}
            busy={busy}
            onApply={(next) => commit(next)}
            onPublish={async () => {
              const ok = await saveSite()
              if (ok) setPanel('')
            }}
            onClose={() => setPanel('')}
            onStatus={setStatus}
          />
        </Modal>
      ) : null}

      {editing && panel === 'edit' ? (
        <Modal title="Edit members" onClose={() => setPanel('')}>
          <MemberEditor
            data={data}
            roster={rosterKey}
            onStatus={setStatus}
            onSave={(memberId, patch, roster) => {
              try {
                commit(patchMember(data, memberId, patch, roster))
                setToast('Member updated')
              } catch (err) {
                setStatus(err instanceof Error ? err.message : 'Could not update that member.')
              }
            }}
            onRemove={(member) => {
              commit(retireMember(cloneTracker(data), member.id, 'left'))
              setPanel('')
            }}
          />
        </Modal>
      ) : null}

      {editing && panel === 'add' ? (
        <Modal title="➕ Add Member" onClose={() => setPanel('')}>
          <AddMemberForm
            data={data}
            roster={rosterKey}
            onStatus={setStatus}
            onAdd={(member, roster) => {
              const next = cloneTracker(data)
              next.rosters[roster].push(attachKnownCardPhoto(data, member))
              commit(preserveCardPhotos(data, next))
              setPanel('')
            }}
            onApprovePending={(id, patch, roster) => {
              const next = restorePendingInvite(cloneTracker(data), id, roster, patch.joinDate || todayIso())
              const index = next.rosters[roster].findIndex((member) => member.id === id)
              if (index >= 0) {
                const current = next.rosters[roster][index]
                next.rosters[roster][index] = { ...current, ...patch, cardPhoto: current.cardPhoto || patch.cardPhoto }
              }
              commit(preserveCardPhotos(data, next))
              setPanel('')
            }}
            onDenyPending={(id) => {
              commit(denyPendingInvite(cloneTracker(data), id))
            }}
          />
        </Modal>
      ) : null}

      {editing && panel === 'remove' ? (
        <Modal title="➖ Remove" onClose={() => setPanel('')}>
          <RemoveMemberPanel
            members={[...data.rosters.champions, ...data.rosters.academy]}
            onRemove={(member) => {
              commit(retireMember(cloneTracker(data), member.id, 'left'))
              setPanel('')
            }}
          />
        </Modal>
      ) : null}

      {editing && panel === 'season' ? (
        <Modal title="📅 Season" onClose={() => setPanel('')}>
          <SeasonPanel data={data} onChange={commit} />
        </Modal>
      ) : null}

      {editing && panel === 'post' ? (
        <Modal title="📣 Post to Discord" onClose={() => setPanel('')}>
          <p className="text-lg">Post the {rosterKey === 'academy' ? 'CHOZEN ACADEMY' : 'CHAMPIONS'} update to Discord?</p>
          <button
            className="btn btn-gold btn-big mt-3"
            type="button"
            disabled={busy}
            onClick={() => {
              void postDiscord().then((ok) => {
                if (ok) setPanel('')
              })
            }}
          >
            Post
          </button>
        </Modal>
      ) : null}

      {confirmEnd ? (
        <Modal title="🏁 End Season" onClose={() => setConfirmEnd(false)}>
          <p className="text-xl">This saves this season to Clan History and resets trophies and Thorium for the new season.</p>
          <div className="flex flex-wrap gap-2">
            <button
              className="btn btn-danger btn-big"
              type="button"
              onClick={() => {
                const archive = buildSeasonArchive(data)
                setPendingArchive(archive)
                commit(resetSeasonStats(data, todayIso()))
                setConfirmEnd(false)
              }}
            >
              Yes, end
            </button>
            <button className="btn btn-ghost btn-big" type="button" onClick={() => setConfirmEnd(false)}>
              No
            </button>
          </div>
        </Modal>
      ) : null}

      {tab === 'roster' && (
        <>
          <div className="tab-row">
            <button className={`btn ${rosterKey === 'champions' ? 'btn-cyan' : 'btn-ghost'}`} type="button" onClick={() => setRosterKey('champions')}>
              CHAMPIONS
            </button>
            <button className={`btn ${rosterKey === 'academy' ? 'btn-cyan' : 'btn-ghost'}`} type="button" onClick={() => setRosterKey('academy')}>
              CHOZEN ACADEMY
            </button>
          </div>

          <Leaderboards members={computed} lookupMembers={lookupMembers} />
          <CalendarPanel
            data={data}
            officerMode={editing}
            onChangeBirthday={(memberId, birthday) => {
              const next = cloneTracker(data)
              for (const roster of ['champions', 'academy'] as const) {
                const index = next.rosters[roster].findIndex((member) => member.id === memberId)
                if (index >= 0) {
                  if (birthday) next.rosters[roster][index].birthday = birthday
                  else delete next.rosters[roster][index].birthday
                }
              }
              commit(next)
            }}
            onChangeBirthdayOnly={(name, birthday) => {
              const next = cloneTracker(data)
              const list = next.birthdaysOnly ?? []
              next.birthdaysOnly = birthday
                ? list.map((entry) => (entry.name === name ? { ...entry, ...birthday } : entry))
                : list.filter((entry) => entry.name !== name)
              commit(next)
            }}
            onChangeEvents={(events) => {
              const next = cloneTracker(data)
              next.calendar = { events }
              commit(next)
            }}
          />

          <section className="panel rounded-2xl p-4">
            <p className="mb-3 text-lg text-slate-100">Show players</p>
            <div className="filter-chips">
              {(
                [
                  ['all', 'All'],
                  ['owes', 'Owes'],
                  ['over', 'Over requirement'],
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
            <div className="roster-search">
              <input
                className="roster-search-input"
                type="search"
                value={search}
                placeholder="Search player, Discord, or Pilot ID"
                aria-label="Search members"
                onChange={(event) => setSearch(event.target.value)}
              />
              <button
                className="btn btn-ghost roster-search-clear"
                type="button"
                onClick={() => setSearch('')}
                disabled={!search}
              >
                Clear
              </button>
            </div>
          </section>

          <PendingInvites members={data.pendingInvites ?? []} />

          <section className="space-y-3">
            <div className="lineup-header">
              <h2 className="font-display text-2xl tracking-[0.16em] text-cyan-200 md:text-3xl">THE CHOZEN LINEUP</h2>
              {editing && lineupEditing ? (
                <div className="lineup-header-actions">
                  <button className="btn btn-ghost" type="button" disabled={busy} onClick={cancelLineupEdit}>
                    Cancel
                  </button>
                  <button className="btn btn-cyan" type="button" disabled={busy} onClick={() => void saveSite()}>
                    Save
                  </button>
                </div>
              ) : editing ? (
                <button className="btn btn-gold lineup-edit-btn" type="button" onClick={startLineupEdit}>
                  Edit
                </button>
              ) : null}
            </div>
            {editing && lineupEditing ? (
              <p className="text-sm text-slate-300">Type trophies, Thorium, and notes in the table. Thorium snaps to the nearest 50. Use the arrows to move a row. Nothing is published until you tap Save. Cancel puts the old values and order back.</p>
            ) : null}
            <RosterSummary rosterCount={computed.length} totalThorium={totals.thorium} totalTrophies={totals.trophies} />
            <RosterTable
              members={visible}
              lookupMembers={lookupMembers}
              seasonThoriumTarget={data.season.seasonThoriumTarget}
              archives={archives}
              editing={editing && lineupEditing}
              emptyMessage={
                rosterKey === 'academy' && data.rosters.academy.length === 0
                  ? 'CHOZEN ACADEMY is ready for overflow members.'
                  : 'No members match this view.'
              }
              onOpen={setSelected}
              onStatChange={(memberId, field, value) => {
                updateLineupDraft(memberId, field === 'trophies' ? { trophies: value } : { thorium: value })
              }}
              onNotesChange={(memberId, notes) => {
                updateLineupDraft(memberId, { notes })
              }}
              onMove={moveLineupMember}
              onReorder={reorderLineupMember}
            />
          </section>
        </>
      )}

      {tab === 'history' && <ClanHistory archives={archives} />}

      <footer className="pb-8 text-center text-sm text-slate-500">
        Public clan tracker · no login · data from GitHub Pages
        <br />
        Title badges from the{' '}
        <a href="https://warrobots.fandom.com/wiki/Titles" target="_blank" rel="noreferrer">
          War Robots Wiki
        </a>
        , CC BY-SA. The Detective badge is from in-game.
      </footer>

      {selectedLive && (
        <PlayerCard
          member={selectedLive}
          lookupMembers={lookupMembers}
          archives={archives}
          seasonTarget={data.season.seasonThoriumTarget}
          editRoster={editing}
          onPhotoChange={(cardPhoto) => {
            const next = cloneTracker(data)
            for (const roster of ['champions', 'academy'] as const) {
              const index = next.rosters[roster].findIndex((member) => member.id === selectedLive.id)
              if (index >= 0) {
                if (cardPhoto) next.rosters[roster][index].cardPhoto = cardPhoto
                else delete next.rosters[roster][index].cardPhoto
              }
            }
            commit(next)
            setSelected((current) => (current ? { ...current, cardPhoto: cardPhoto || undefined } : current))
          }}
          onSave={(patch) => {
            commit(patchMember(data, selectedLive.id, patch))
          }}
          onRemove={() => {
            commit(retireMember(cloneTracker(data), selectedLive.id, 'left'))
            setSelected(null)
          }}
          onClose={() => setSelected(null)}
        />
      )}

      {editing ? (
        <OfficerBar
          changeCount={changeCount}
          busy={busy}
          showEndSeason={seasonEndWindowOpen(data.season, now)}
          onEditMembers={() => setPanel('edit')}
          onUpdateClan={() => setPanel('update')}
          onAddMember={() => setPanel('add')}
          onRemoveMember={() => setPanel('remove')}
          onSeason={() => setPanel('season')}
          onSave={() => void saveSite()}
          onPost={() => setPanel('post')}
          onUndo={() => void undoLast()}
          onEndSeason={() => setConfirmEnd(true)}
        />
      ) : null}

      {toast ? <div className="officer-toast">{toast}</div> : null}
    </div>
  )
}

import { useEffect, useMemo, useRef, useState, type DragEvent } from 'react'
import { cloneTracker, computeRoster, seasonClock, seasonEndWindowOpen, seasonLengthDays, withDerivedDailyRates } from '../lib/calculations'
import { buildDiscordReminder } from '../lib/discord'
import { buildDiscordPayload, type DiscordMessageType } from '../lib/discordMessages'
import {
  DRAFT_STORAGE_KEY,
  TOKEN_STORAGE_KEY,
  validateGithubToken,
} from '../lib/github'
import { parseTrackerJson, trackerToJson } from '../lib/io'
import { appendChangeLog, denyPendingInvite, restorePendingInvite, retireMember } from '../lib/members'
import {
  createBackendPublisher,
  fetchOfficerSession,
  loadWorkerUrl,
  officerAvatarUrl,
  type OfficerSession,
} from '../lib/backendPublisher'
import { createGithubTokenPublisher } from '../lib/githubPublisher'
import type { Publisher } from '../lib/publisher'
import type { DiscordRunStatus } from '../lib/github'
import { buildSeasonArchive, buildSeasonRecap, resetSeasonStats } from '../lib/seasons'
import { todayIso } from '../lib/calculations'
import { fetchPreviousTrackerJson } from '../lib/undo'
import { AddMemberForm } from './AddMemberForm'
import { BirthdayField } from './BirthdayField'
import { UpdateWizard } from './UpdateWizard'
import { ChangeLog } from './ChangeLog'
import { PendingInvites } from './PendingInvites'
import { ScreenshotUpdater } from './ScreenshotUpdater'
import { SimpleMemberEditor } from './SimpleMemberEditor'
import type { FormerMember, LeaveReason, Member, MemberStatus, RosterKey, SeasonArchive, SeasonIndex, TrackerData } from '../lib/types'

interface Props {
  data: TrackerData
  onClose: () => void
  onApply: (next: TrackerData) => void
  onUnlocked?: () => void
}

type AdminTab = 'roster' | 'bulk' | 'screenshots' | 'season' | 'discord' | 'reminder' | 'hub' | 'changelog'

export function AdminPanel({ data, onClose, onApply, onUnlocked }: Props) {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_STORAGE_KEY) ?? '')
  const [unlocked, setUnlocked] = useState(() => Boolean(localStorage.getItem(TOKEN_STORAGE_KEY)))
  const [localMode, setLocalMode] = useState(false)
  const [workerUrl, setWorkerUrl] = useState('')
  const [session, setSession] = useState<OfficerSession>({ signedIn: false })
  const [leaveReason, setLeaveReason] = useState<LeaveReason>('left')
  const onUnlockedRef = useRef(onUnlocked)
  const [draft, setDraft] = useState<TrackerData>(() => cloneTracker(data))
  const [tab, setTab] = useState<AdminTab>('roster')
  const [rosterKey, setRosterKey] = useState<RosterKey>('champions')
  const [status, setStatus] = useState('')
  const [busy, setBusy] = useState(false)
  const [mapName, setMapName] = useState('')
  const [mapId, setMapId] = useState('')
  const [dragIndex, setDragIndex] = useState<number | null>(null)
  const [pendingArchive, setPendingArchive] = useState<SeasonArchive | null>(null)
  const [discordPreview, setDiscordPreview] = useState('')
  const [historyPreview, setHistoryPreview] = useState('')
  const [moreOpen, setMoreOpen] = useState(false)
  const [wizardOpen, setWizardOpen] = useState(false)
  const [undoReady, setUndoReady] = useState(false)
  const [confirmEndSeason, setConfirmEndSeason] = useState(false)
  const [simpleAction, setSimpleAction] = useState<'add' | 'edit' | 'remove' | 'season' | ''>('')
  const [pickedId, setPickedId] = useState('')
  const [askDiscordPost, setAskDiscordPost] = useState(false)
  const [discordRunStatus, setDiscordRunStatus] = useState<DiscordRunStatus | ''>('')
  const onApplyRef = useRef(onApply)
  const [discordRunUrl, setDiscordRunUrl] = useState('')

  const clock = useMemo(() => seasonClock(draft.season), [draft.season])
  const computed = useMemo(
    () => computeRoster(draft.rosters[rosterKey], draft.season, clock),
    [draft, rosterKey, clock],
  )
  const reminder = useMemo(
    () => buildDiscordReminder(draft, computeRoster(draft.rosters.champions, draft.season, clock)),
    [draft, clock],
  )

  useEffect(() => {
    onUnlockedRef.current = onUnlocked
  }, [onUnlocked])

  useEffect(() => {
    onApplyRef.current = onApply
  }, [onApply])

  useEffect(() => {
    if (trackerToJson(draft) === trackerToJson(data)) return
    localStorage.setItem(DRAFT_STORAGE_KEY, trackerToJson(draft))
    onApplyRef.current(draft)
  }, [draft, data])

  useEffect(() => {
    loadWorkerUrl()
      .then(async (url) => {
        setWorkerUrl(url)
        if (!url) return
        const next = await fetchOfficerSession(url)
        setSession(next)
        if (next.signedIn) {
          setUnlocked(true)
          onUnlockedRef.current?.()
        } else if (localStorage.getItem(TOKEN_STORAGE_KEY)) {
          onUnlockedRef.current?.()
        }
      })
      .catch(() => setWorkerUrl(''))
  }, [])

  function currentPublisher(): Publisher | null {
    if (session.signedIn && workerUrl) return createBackendPublisher(workerUrl)
    const saved = localStorage.getItem(TOKEN_STORAGE_KEY)
    if (saved) return createGithubTokenPublisher(saved)
    return null
  }

  function officerName(): string {
    return session.officer?.globalName || session.officer?.username || 'officer'
  }

  async function postDiscordUpdate(
    type: DiscordMessageType,
    extras?: { member?: Member; former?: FormerMember; archive?: SeasonArchive; roster?: RosterKey },
    source = draft,
  ) {
    const publisher = currentPublisher()
    if (!publisher) throw new Error('Sign in with Discord or unlock with a token before posting.')
    const payload = buildDiscordPayload(type, source, extras)
    setDiscordRunStatus('queued')
    await publisher.postDiscord({
      channel: payload.channel,
      messageType: type,
      message: payload.message,
      updatedBy: officerName(),
    })
    const result = await publisher.pollDiscord((status, url) => {
      setDiscordRunStatus(status)
      if (url) setDiscordRunUrl(url)
    })
    setDiscordRunStatus(result)
    return result
  }

  async function logoutOfficer() {
    if (!workerUrl) return
    await fetch(`${workerUrl.replace(/\/$/, '')}/auth/logout`, { method: 'POST', credentials: 'include' })
    setSession({ signedIn: false })
    if (!localStorage.getItem(TOKEN_STORAGE_KEY)) setUnlocked(false)
  }

  function updateDraft(mutator: (next: TrackerData) => void) {
    setDraft((current) => {
      const next = cloneTracker(current)
      mutator(next)
      return next
    })
  }

  function updateMember(index: number, patch: Partial<Member>) {
    updateDraft((next) => {
      next.rosters[rosterKey][index] = { ...next.rosters[rosterKey][index], ...patch }
      const member = next.rosters[rosterKey][index]
      if (patch.discordName !== undefined && !patch.discordUserId) {
        member.discordUserId = next.discordUserMap[member.discordName] ?? member.discordUserId
      }
      if (member.discordName && member.discordUserId) {
        next.discordUserMap[member.discordName] = member.discordUserId
      }
    })
  }

  function moveMember(index: number, direction: -1 | 1) {
    updateDraft((next) => {
      const list = next.rosters[rosterKey]
      const target = index + direction
      if (target < 0 || target >= list.length) return
      ;[list[index], list[target]] = [list[target], list[index]]
    })
  }

  function reorder(from: number, to: number) {
    if (from === to) return
    updateDraft((next) => {
      const list = next.rosters[rosterKey]
      const [moved] = list.splice(from, 1)
      list.splice(to, 0, moved)
    })
  }

  async function unlock() {
    setBusy(true)
    setStatus('')
    try {
      await validateGithubToken(token.trim())
      localStorage.setItem(TOKEN_STORAGE_KEY, token.trim())
      setUnlocked(true)
      setLocalMode(false)
      onUnlocked?.()
      setStatus('Token saved in this browser. You can edit and publish.')
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'Token validation failed')
    } finally {
      setBusy(false)
    }
  }

  async function saveAndPublish() {
    const publisher = currentPublisher()
    if (!publisher) {
      setStatus('Sign in with Discord or add a GitHub token before publishing.')
      return false
    }
    setBusy(true)
    setStatus('Publishing tracker.json…')
    try {
      const stamped = appendChangeLog(cloneTracker(draft), officerName(), 'publish', 'Published tracker.json')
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
      onApply(stamped)
      setDraft(stamped)
      setUndoReady(true)
      setAskDiscordPost(true)
      setStatus('Site updated! Post it to Discord?')
      return true
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'Publish failed')
      return false
    } finally {
      setBusy(false)
    }
  }

  async function postToDiscordNow() {
    setBusy(true)
    try {
      const result = await postDiscordUpdate('roster', undefined, draft)
      setAskDiscordPost(false)
      setStatus(`Discord update ${result}.`)
    } catch (error) {
      setDiscordRunStatus('failed')
      setStatus(error instanceof Error ? error.message : 'Discord post failed')
    } finally {
      setBusy(false)
    }
  }

  async function undoLastChange() {
    const publisher = currentPublisher()
    if (!publisher) {
      setStatus('Sign in before undoing.')
      return
    }
    setBusy(true)
    try {
      const previous = await fetchPreviousTrackerJson()
      const restored = parseTrackerJson(previous)
      const stamped = appendChangeLog(restored, officerName(), 'undo', 'Undid the last tracker change')
      await publisher.publish({
        trackerJson: trackerToJson(stamped),
        updatedBy: officerName(),
      })
      onApply(stamped)
      setDraft(stamped)
      setUndoReady(false)
      setStatus('Undid the last change. The clan list is back to the previous save.')
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'Undo failed')
    } finally {
      setBusy(false)
    }
  }

  async function copyReminder() {
    await navigator.clipboard.writeText(reminder)
    setStatus('Discord reminder copied.')
  }

  if (!unlocked && !localMode) {
    return (
      <div className="fixed inset-0 z-50 overflow-auto bg-black/75 p-4">
        <div className="panel mx-auto mt-10 max-w-2xl rounded-2xl p-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="font-display text-xs tracking-[0.2em] text-cyan-300">OFFICER ACCESS</p>
              <h2 className="font-display mt-1 text-2xl">Admin Editor</h2>
            </div>
            <button className="btn btn-ghost" onClick={onClose} type="button">
              Close
            </button>
          </div>
          {workerUrl ? (
            <div className="mt-5">
              <p className="text-slate-300">Officers sign in with Discord. The site never stores webhook URLs or GitHub tokens in the public build.</p>
              <a className="btn btn-cyan mt-3 inline-block" href={`${workerUrl.replace(/\/$/, '')}/auth/login`}>
                Sign in with Discord
              </a>
            </div>
          ) : (
            <p className="mt-5 text-slate-400">Discord officer login is not configured yet. The owner can still unlock with a GitHub token.</p>
          )}
          <label className="mt-5 block text-sm uppercase tracking-[0.14em] text-slate-400">
            Fine-grained GitHub token (owner fallback)
            <input
              className="mt-2 w-full"
              type="password"
              value={token}
              onChange={(event) => setToken(event.target.value)}
              placeholder="github_pat_..."
              autoComplete="off"
            />
          </label>
          <div className="mt-4 flex flex-wrap gap-2">
            <button className="btn btn-cyan" disabled={busy || !token.trim()} onClick={unlock} type="button">
              Unlock with token
            </button>
            <button
              className="btn btn-gold"
              onClick={() => {
                setLocalMode(true)
                onUnlocked?.()
                setStatus('Local edit mode. Publishing still needs a token.')
              }}
              type="button"
            >
              Test edits locally
            </button>
          </div>
          {status && <p className="mt-3 text-amber-200">{status}</p>}
        </div>
      </div>
    )
  }

  const roster = draft.rosters[rosterKey]

  return (
    <div className="fixed inset-0 z-50 overflow-auto bg-[#07090d]/95 p-3 md:p-6">
      <div className="mx-auto max-w-7xl space-y-4">
        <header className="panel relative flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4 pr-14">
          <div>
            <p className="font-display text-xs tracking-[0.2em] text-cyan-300">ADMIN EDITOR</p>
            <h2 className="font-display text-2xl">BERZ GANG TRACKER</h2>
            <p className="text-sm text-slate-400">
              {session.signedIn
                ? `Signed in as ${officerName()}`
                : unlocked
                  ? 'Token unlocked · publishes to GitHub main'
                  : 'Local testing mode · edits stay in this browser'}
            </p>
            {session.officer ? (
              <div className="mt-2 flex items-center gap-2 text-sm text-cyan-100">
                {officerAvatarUrl(session.officer) ? (
                  <img className="h-8 w-8 rounded-full" src={officerAvatarUrl(session.officer)} alt="" />
                ) : null}
                {officerName()}
              </div>
            ) : null}
            {session.signedIn ? (
              <button className="mt-2 text-xs text-slate-400 underline" type="button" onClick={() => logoutOfficer()}>
                Sign out
              </button>
            ) : null}
          </div>
          <div className="flex flex-wrap gap-2">
            <button className="btn btn-cyan btn-big" disabled={busy || (!unlocked && !session.signedIn)} onClick={saveAndPublish} type="button">
              ✅ Update Site
            </button>
            <button
              className="btn btn-gold btn-big"
              disabled={busy || (!unlocked && !session.signedIn)}
              type="button"
              onClick={postToDiscordNow}
            >
              📣 Post to Discord
            </button>
          </div>
          <button className="admin-close" onClick={onClose} type="button" aria-label="Close">
            ×
          </button>
        </header>
        {askDiscordPost ? (
          <section className="panel flex flex-wrap items-center gap-3 rounded-2xl p-4">
            <p className="text-lg">Site updated! Post it to Discord?</p>
            <button className="btn btn-gold btn-big" disabled={busy} type="button" onClick={postToDiscordNow}>
              Post
            </button>
          </section>
        ) : null}
        {undoReady ? (
          <button className="btn btn-ghost btn-big" disabled={busy} type="button" onClick={undoLastChange}>
            ↩️ Undo last change
          </button>
        ) : null}

        <section className="panel space-y-4 rounded-2xl p-4">
          <button className="btn btn-cyan btn-big w-full" type="button" onClick={() => setWizardOpen(true)}>
            📸 Update Clan
          </button>
          <div className="grid gap-3 sm:grid-cols-3">
            <button className="btn btn-green btn-big" type="button" onClick={() => setSimpleAction('add')}>
              ➕ Add member
            </button>
            <button className="btn btn-gold btn-big" type="button" onClick={() => setSimpleAction('edit')}>
              ✏️ Edit member
            </button>
            <button className="btn btn-danger btn-big" type="button" onClick={() => setSimpleAction('remove')}>
              ➖ Remove member
            </button>
          </div>
          <button className="btn btn-ghost btn-big" type="button" onClick={() => setSimpleAction(simpleAction === 'season' ? '' : 'season')}>
            📅 Season
          </button>
          {seasonEndWindowOpen(draft.season) ? (
            <div className="space-y-2">
              <p className="text-sm text-slate-400">
                End Season saves this season’s scores and starts a new season with trophies and Thorium reset.
              </p>
              <button className="btn btn-gold btn-big" type="button" onClick={() => setConfirmEndSeason(true)}>
                End Season
              </button>
              {confirmEndSeason ? (
                <div className="rounded-xl border border-amber-400/40 bg-amber-500/10 p-4">
                  <p className="text-lg">End this season? This saves the leaderboard and resets trophies and Thorium for the next season.</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      className="btn btn-gold btn-big"
                      type="button"
                      onClick={() => {
                        const archive = buildSeasonArchive(draft)
                        setPendingArchive(archive)
                        setHistoryPreview(buildSeasonRecap(archive, draft.siteUrl))
                        setDraft(resetSeasonStats(draft, todayIso()))
                        setConfirmEndSeason(false)
                        setStatus('Season ended in the editor. Tap Update Site to keep it.')
                      }}
                    >
                      Yes, end the season
                    </button>
                    <button className="btn btn-ghost btn-big" type="button" onClick={() => setConfirmEndSeason(false)}>
                      No, keep this season
                    </button>
                  </div>
                </div>
              ) : null}
            </div>
          ) : null}
          {simpleAction === 'add' ? (
            <AddMemberForm
              data={draft}
              roster={rosterKey}
              onStatus={setStatus}
              onAdd={(member, roster) => {
                updateDraft((next) => {
                  next.rosters[roster].push(member)
                })
                setStatus(`Added ${member.discordName || member.name}. Tap Update Site to keep it.`)
              }}
              onApprovePending={(id, patch, roster) => {
                setDraft((current) => {
                  const next = restorePendingInvite(current, id, roster, patch.joinDate || todayIso())
                  const index = next.rosters[roster].findIndex((member) => member.id === id)
                  if (index >= 0) next.rosters[roster][index] = { ...next.rosters[roster][index], ...patch }
                  return next
                })
                setStatus('Prospect approved. Tap Update Site to keep it.')
              }}
              onDenyPending={(id) => {
                setDraft((current) => denyPendingInvite(current, id))
                setStatus('Prospect removed from pending invites. Tap Update Site to keep it.')
              }}
            />
           
          ) : null}
          {simpleAction === 'edit' || simpleAction === 'remove' ? (
            <div className="space-y-3 rounded-xl bg-black/20 p-3">
              <label className="block text-lg">
                Pick a player
                <select className="mt-2 w-full text-lg" value={pickedId} onChange={(event) => setPickedId(event.target.value)}>
                  <option value="">Choose a player</option>
                  {[...draft.rosters.champions, ...draft.rosters.academy].map((member) => (
                    <option key={member.id} value={member.id}>{member.discordName || member.name}</option>
                  ))}
                </select>
              </label>
              {simpleAction === 'remove' && pickedId ? (
                <button
                  className="btn btn-danger btn-big"
                  type="button"
                  onClick={() => {
                    setDraft((current) => retireMember(current, pickedId, leaveReason))
                    setSimpleAction('')
                    setPickedId('')
                    setStatus('Player removed from the roster. Tap Update Site to keep it.')
                  }}
                >
                  Remove this player
                </button>
              ) : null}
              {simpleAction === 'edit' && pickedId ? (
                <SimpleMemberEditor
                  key={pickedId}
                  member={[...draft.rosters.champions, ...draft.rosters.academy].find((member) => member.id === pickedId)!}
                  members={[...draft.rosters.champions, ...draft.rosters.academy]}
                  onSave={(patch) => {
                    updateDraft((next) => {
                      for (const roster of ['champions', 'academy'] as RosterKey[]) {
                        const index = next.rosters[roster].findIndex((entry) => entry.id === pickedId)
                        if (index >= 0) next.rosters[roster][index] = { ...next.rosters[roster][index], ...patch }
                      }
                    })
                    setStatus('Player saved in the editor. Tap Update Site to keep it.')
                  }}
                />
              ) : null}
            </div>
          ) : null}
          <button className="btn btn-ghost btn-big" type="button" onClick={() => setMoreOpen((value) => !value)}>
            {moreOpen ? 'Hide more tools' : 'More tools'}
          </button>
        </section>

        {wizardOpen ? (
          <UpdateWizard
            data={draft}
            busy={busy}
            onApply={setDraft}
            onPublish={async () => {
              const ok = await saveAndPublish()
              if (ok) setWizardOpen(false)
            }}
            onClose={() => setWizardOpen(false)}
            onStatus={setStatus}
          />
        ) : null}

        {moreOpen ? (
        <nav className="flex flex-wrap gap-2">
          {(
            [
              ['roster', 'Roster'],
              ['bulk', 'Bulk Update'],
              ['screenshots', 'Update from Screenshots'],
              ['season', 'Season'],
              ['discord', 'Discord IDs'],
              ['reminder', 'Discord Reminder'],
              ['hub', 'Hub / Rules'],
              ['changelog', 'Change Log'],
            ] as [AdminTab, string][]
          ).map(([key, label]) => (
            <button
              key={key}
              className={`btn ${tab === key ? 'btn-gold' : 'btn-ghost'}`}
              onClick={() => setTab(key)}
              type="button"
            >
              {label}
            </button>
          ))}
        </nav>
        ) : null}

        {moreOpen && tab === 'roster' && (
          <section className="panel space-y-3 rounded-2xl p-4">
            <div className="flex flex-wrap items-center gap-2">
              <button className={`btn ${rosterKey === 'champions' ? 'btn-cyan' : 'btn-ghost'}`} onClick={() => setRosterKey('champions')} type="button">
                CHAMPIONS
              </button>
              <button className={`btn ${rosterKey === 'academy' ? 'btn-cyan' : 'btn-ghost'}`} onClick={() => setRosterKey('academy')} type="button">
                CHOZEN ACADEMY
              </button>
            </div>
            <PendingInvites members={draft.pendingInvites ?? []} />
            <AddMemberForm
              data={draft}
              roster={rosterKey}
              onStatus={setStatus}
              onAdd={(member, roster) => {
                updateDraft((next) => {
                  next.rosters[roster].push(member)
                })
              }}
              onApprovePending={(id, patch, roster) => {
                setDraft((current) => {
                  const next = restorePendingInvite(current, id, roster, patch.joinDate || todayIso())
                  const index = next.rosters[roster].findIndex((member) => member.id === id)
                  if (index >= 0) next.rosters[roster][index] = { ...next.rosters[roster][index], ...patch }
                  return next
                })
                setStatus('Prospect approved. Tap Update Site to keep it.')
              }}
              onDenyPending={(id) => {
                setDraft((current) => denyPendingInvite(current, id))
                setStatus('Prospect removed from pending invites. Tap Update Site to keep it.')
              }}
            />
            <label className="text-xs uppercase tracking-[0.12em] text-slate-400">
              Remove reason
              <select className="mt-1 block" value={leaveReason} onChange={(event) => setLeaveReason(event.target.value as LeaveReason)}>
                <option value="left">left</option>
                <option value="kicked">kicked</option>
                <option value="moved to Academy">moved to Academy</option>
              </select>
            </label>
            <div className="table-wrap">
              <table className="roster">
                <thead>
                  <tr>
                    <th>Order</th>
                    <th>Name</th>
                    <th>Pilot ID</th>
                    <th>Discord Name</th>
                    <th>Discord User ID</th>
                    <th>Join Date</th>
                    <th>Birthday</th>
                    <th>Trophies</th>
                    <th>
                      <span className="thorium-amount">
                        Thorium <img className="thorium-icon" src="/img/thorium-coin.png" alt="Thorium" />
                      </span>
                    </th>
                    <th>Adj</th>
                    <th>Rank</th>
                    <th>Status</th>
                    <th>Notes</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {roster.map((member, index) => (
                    <tr
                      key={member.id}
                      draggable
                      onDragStart={() => setDragIndex(index)}
                      onDragOver={(event: DragEvent) => event.preventDefault()}
                      onDrop={() => {
                        if (dragIndex !== null) reorder(dragIndex, index)
                        setDragIndex(null)
                      }}
                      className={dragIndex === index ? 'drag-over' : ''}
                    >
                      <td className="font-mono-num">{index + 1}</td>
                      <td>
                        <input value={member.name} onChange={(event) => updateMember(index, { name: event.target.value })} />
                      </td>
                      <td>
                        <input value={member.pilotId} onChange={(event) => updateMember(index, { pilotId: event.target.value })} />
                      </td>
                      <td>
                        <input value={member.discordName} onChange={(event) => updateMember(index, { discordName: event.target.value })} />
                      </td>
                      <td>
                        <input value={member.discordUserId} onChange={(event) => updateMember(index, { discordUserId: event.target.value })} />
                      </td>
                      <td>
                        <input type="date" value={member.joinDate} onChange={(event) => updateMember(index, { joinDate: event.target.value })} />
                      </td>
                      <td>
                        <BirthdayField value={member.birthday} onChange={(birthday) => updateMember(index, { birthday })} />
                      </td>
                      <td>
                        <input
                          className="w-24"
                          type="number"
                          value={member.trophies}
                          onChange={(event) => updateMember(index, { trophies: Number(event.target.value) })}
                        />
                      </td>
                      <td>
                        <input
                          className="w-28"
                          type="number"
                          value={member.thoriumContributed}
                          onChange={(event) => updateMember(index, { thoriumContributed: Number(event.target.value) })}
                        />
                      </td>
                      <td>
                        <input
                          className="w-20"
                          type="number"
                          value={member.thoriumAdjustment ?? 0}
                          onChange={(event) => updateMember(index, { thoriumAdjustment: Number(event.target.value) })}
                        />
                      </td>
                      <td>
                        <input value={member.rank ?? ''} onChange={(event) => updateMember(index, { rank: event.target.value })} />
                      </td>
                      <td className="space-y-1">
                        <select
                          value={member.status ?? 'Active'}
                          onChange={(event) => updateMember(index, { status: event.target.value as MemberStatus })}
                        >
                          <option>Active</option>
                          <option>Vacation</option>
                          <option>Excused</option>
                          <option>Probation</option>
                          <option>Pending invite</option>
                        </select>
                        <input type="date" value={member.statusStart ?? ''} onChange={(event) => updateMember(index, { statusStart: event.target.value })} />
                        <input type="date" value={member.statusEnd ?? ''} onChange={(event) => updateMember(index, { statusEnd: event.target.value })} />
                        <input placeholder="Reason" value={member.statusReason ?? ''} onChange={(event) => updateMember(index, { statusReason: event.target.value })} />
                      </td>
                      <td>
                        <input value={member.notes} onChange={(event) => updateMember(index, { notes: event.target.value })} />
                      </td>
                      <td className="space-x-1">
                        <button className="btn btn-ghost" onClick={() => moveMember(index, -1)} type="button">
                          Up
                        </button>
                        <button className="btn btn-ghost" onClick={() => moveMember(index, 1)} type="button">
                          Down
                        </button>
                        <button
                          className="btn btn-ghost"
                          onClick={() =>
                            updateDraft((next) => {
                              const other: RosterKey = rosterKey === 'champions' ? 'academy' : 'champions'
                              const [moved] = next.rosters[rosterKey].splice(index, 1)
                              next.rosters[other].push(moved)
                            })
                          }
                          type="button"
                        >
                          Move
                        </button>
                        <button
                          className="btn btn-danger"
                          onClick={() => {
                            setDraft(retireMember(draft, member.id, leaveReason))
                          }}
                          type="button"
                        >
                          Remove
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {moreOpen && tab === 'screenshots' && (
          <ScreenshotUpdater
            data={draft}
            onApply={setDraft}
            onStatus={setStatus}
          />
        )}

        {moreOpen && tab === 'bulk' && (
          <section className="panel rounded-2xl p-4">
            <div className="mb-3 flex gap-2">
              <button className={`btn ${rosterKey === 'champions' ? 'btn-cyan' : 'btn-ghost'}`} onClick={() => setRosterKey('champions')} type="button">
                CHAMPIONS
              </button>
              <button className={`btn ${rosterKey === 'academy' ? 'btn-cyan' : 'btn-ghost'}`} onClick={() => setRosterKey('academy')} type="button">
                CHOZEN ACADEMY
              </button>
            </div>
            <p className="mb-3 text-slate-400">Fast Bulk Update Mode: edit trophies and Thorium for the whole roster, then Update Site.</p>
            <div className="table-wrap">
              <table className="roster">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Name</th>
                    <th>Trophies</th>
                    <th>
                      <span className="thorium-amount">
                        Thorium Contributed <img className="thorium-icon" src="/img/thorium-coin.png" alt="Thorium" />
                      </span>
                    </th>
                    <th>
                      <span className="thorium-amount">
                        Thorium Owed <img className="thorium-icon" src="/img/thorium-coin.png" alt="Thorium" />
                      </span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {computed.map((member, index) => (
                    <tr key={member.id}>
                      <td className="font-mono-num">{member.order}</td>
                      <td>{member.name}</td>
                      <td>
                        <input
                          type="number"
                          value={roster[index].trophies}
                          onChange={(event) => updateMember(index, { trophies: Number(event.target.value) })}
                        />
                      </td>
                      <td>
                        <input
                          type="number"
                          value={roster[index].thoriumContributed}
                          onChange={(event) => updateMember(index, { thoriumContributed: Number(event.target.value) })}
                        />
                      </td>
                      <td className="font-mono-num">{member.thoriumOwed}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {(simpleAction === 'season' || (moreOpen && tab === 'season')) && (
          <section className="panel grid gap-3 rounded-2xl p-4 md:grid-cols-2">
            <label className="text-sm text-slate-300">
              📅 Season Start
              <span className="mt-1 block text-xs text-slate-400">Starts the next day at 00:00 UTC.</span>
              <input
                className="mt-1 w-full text-lg"
                type="date"
                value={draft.season.seasonStart}
                onChange={(event) =>
                  updateDraft((next) => {
                    next.season.seasonStart = event.target.value
                    next.season = withDerivedDailyRates(next.season)
                  })
                }
              />
            </label>
            <label className="text-sm text-slate-300">
              📅 Season End
              <span className="mt-1 block text-xs text-slate-400">Ends at 00:00 UTC on this date.</span>
              <input
                className="mt-1 w-full text-lg"
                type="date"
                value={draft.season.seasonEnd || ''}
                onChange={(event) =>
                  updateDraft((next) => {
                    next.season.seasonEnd = event.target.value
                    next.season = withDerivedDailyRates(next.season)
                  })
                }
              />
            </label>
            <label className="text-sm text-slate-300">
              <img className="thorium-icon" src="/img/thorium-coin.png" alt="Thorium" /> Thorium per Season
              <input
                className="mt-1 w-full text-lg"
                type="number"
                value={draft.season.seasonThoriumTarget}
                onChange={(event) =>
                  updateDraft((next) => {
                    const days = seasonLengthDays(next.season)
                    next.season.seasonThoriumTarget = Number(event.target.value)
                    next.season = withDerivedDailyRates(next.season, days)
                  })
                }
              />
            </label>
            <label className="text-sm text-slate-300">
              🏆 Trophies per Season
              <input
                className="mt-1 w-full text-lg"
                type="number"
                value={draft.season.seasonTrophyTarget}
                onChange={(event) =>
                  updateDraft((next) => {
                    const days = seasonLengthDays(next.season)
                    next.season.seasonTrophyTarget = Number(event.target.value)
                    next.season = withDerivedDailyRates(next.season, days)
                  })
                }
              />
            </label>
            <p className="text-slate-300 md:col-span-2">
              Daily goals:{' '}
              <span className="thorium-amount">
                {draft.season.thoriumPerDay} <img className="thorium-icon" src="/img/thorium-coin.png" alt="Thorium" />
              </span>{' '}
              and {draft.season.trophiesPerDay} trophies over {seasonLengthDays(draft.season)} days.
            </p>
            <div className="md:col-span-2 space-y-2">
              {historyPreview && (
                <>
                  <textarea className="min-h-48 w-full font-mono-num text-sm" readOnly value={historyPreview} />
                  <button
                    className="btn btn-cyan"
                    type="button"
                    disabled={!unlocked}
                    onClick={async () => {
                      const publisher = currentPublisher()
                      if (!publisher) {
                        setStatus('Sign in with Discord or unlock with a token before posting.')
                        return
                      }
                      try {
                        const result = await postDiscordUpdate('season_recap', { archive: pendingArchive ?? undefined })
                        setStatus(`Season recap ${result}.`)
                      } catch (error) {
                        setStatus(error instanceof Error ? error.message : 'History post failed')
                      }
                    }}
                  >
                    Post Season Recap to Discord
                  </button>
                </>
              )}
            </div>
          </section>
        )}

        {moreOpen && tab === 'discord' && (
          <section className="panel space-y-3 rounded-2xl p-4">
            <div className="flex flex-wrap gap-2">
              <input placeholder="Discord username" value={mapName} onChange={(event) => setMapName(event.target.value)} />
              <input placeholder="Discord User ID" value={mapId} onChange={(event) => setMapId(event.target.value)} />
              <button
                className="btn btn-cyan"
                onClick={() => {
                  if (!mapName.trim() || !mapId.trim()) return
                  updateDraft((next) => {
                    next.discordUserMap[mapName.trim()] = mapId.trim()
                  })
                  setMapName('')
                  setMapId('')
                }}
                type="button"
              >
                Save mapping
              </button>
            </div>
            <div className="table-wrap">
              <table className="roster">
                <thead>
                  <tr>
                    <th>Discord Name</th>
                    <th>Discord User ID</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {Object.entries(draft.discordUserMap)
                    .sort(([a], [b]) => a.localeCompare(b))
                    .map(([name, id]) => (
                      <tr key={name}>
                        <td>{name}</td>
                        <td>
                          <input
                            value={id}
                            onChange={(event) =>
                              updateDraft((next) => {
                                next.discordUserMap[name] = event.target.value
                              })
                            }
                          />
                        </td>
                        <td>
                          <button
                            className="btn btn-danger"
                            onClick={() =>
                              updateDraft((next) => {
                                delete next.discordUserMap[name]
                              })
                            }
                            type="button"
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {moreOpen && tab === 'reminder' && (
          <section className="panel space-y-3 rounded-2xl p-4">
            <p className="text-slate-400">
              Copies a Discord update with &lt;@id&gt; mentions for every Champions member owing 50+ Thorium, plus the tracker link, webshop link, and Thorium Rules.
            </p>
            <textarea className="min-h-72 w-full font-mono-num text-sm" readOnly value={reminder} />
            <button className="btn btn-gold" onClick={copyReminder} type="button">
              Copy Discord Reminder
            </button>
            <button className="btn btn-cyan" type="button" onClick={() => setDiscordPreview(reminder)}>
              Preview Update
            </button>
            {discordPreview && (
              <>
                <textarea className="min-h-56 w-full font-mono-num text-sm" value={discordPreview} onChange={(event) => setDiscordPreview(event.target.value)} />
                <button
                  className="btn btn-gold"
                  type="button"
                  disabled={!unlocked}
                  onClick={async () => {
                    const publisher = currentPublisher()
                    if (!publisher) {
                      setStatus('Sign in with Discord or unlock with a token before posting.')
                      return
                    }
                    try {
                      setDiscordRunStatus('queued')
                      await publisher.postDiscord({
                        channel: 'update',
                        messageType: 'reminder',
                        message: discordPreview,
                        updatedBy: officerName(),
                      })
                      const result = await publisher.pollDiscord((status, url) => {
                        setDiscordRunStatus(status)
                        if (url) setDiscordRunUrl(url)
                      })
                      setDiscordRunStatus(result)
                      setStatus(`Discord reminder ${result}.`)
                    } catch (error) {
                      setDiscordRunStatus('failed')
                      setStatus(error instanceof Error ? error.message : 'Discord post failed')
                    }
                  }}
                >
                  Post Update to Discord
                </button>
              </>
            )}
          </section>
        )}

        {moreOpen && tab === 'hub' && (
          <section className="panel space-y-3 rounded-2xl p-4">
            <label className="block text-sm uppercase tracking-[0.12em] text-slate-400">
              Discord invite
              <input
                className="mt-1 w-full"
                value={draft.discordInvite ?? ''}
                onChange={(event) => updateDraft((next) => { next.discordInvite = event.target.value })}
                placeholder="Leave blank if unknown"
              />
            </label>
            <label className="block text-sm uppercase tracking-[0.12em] text-slate-400">
              Clan rules markdown
              <textarea
                className="mt-1 min-h-56 w-full"
                value={draft.clanRules ?? ''}
                onChange={(event) => updateDraft((next) => { next.clanRules = event.target.value })}
              />
            </label>
            <div className="grid gap-3 md:grid-cols-2">
              <label className="text-sm uppercase tracking-[0.12em] text-slate-400">
                Min days for promotion
                <input
                  className="mt-1 w-full"
                  type="number"
                  value={draft.promotionCriteria?.minDaysInClan ?? 30}
                  onChange={(event) =>
                    updateDraft((next) => {
                      next.promotionCriteria = {
                        minDaysInClan: Number(event.target.value),
                        requireSeasonThoriumGoal: next.promotionCriteria?.requireSeasonThoriumGoal ?? true,
                        requireSeasonTrophyGoal: next.promotionCriteria?.requireSeasonTrophyGoal ?? true,
                        consecutiveGreenSeasons: next.promotionCriteria?.consecutiveGreenSeasons ?? 1,
                      }
                    })
                  }
                />
              </label>
            </div>
          </section>
        )}

        {discordRunStatus ? (
          <p className="rounded-xl border border-cyan-500/30 bg-cyan-500/10 px-4 py-3 text-cyan-100">
            Discord post status: {discordRunStatus}
            {discordRunUrl ? ` · ${discordRunUrl}` : ''}
          </p>
        ) : null}

        {moreOpen && tab === 'changelog' && <ChangeLog entries={draft.changeLog ?? []} />}

        {status && <p className="rounded-xl border border-cyan-500/30 bg-cyan-500/10 px-4 py-3 text-cyan-100">{status}</p>}
      </div>
    </div>
  )
}

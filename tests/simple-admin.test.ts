import { describe, expect, it } from 'vitest'
import { parseBirthdayInput } from '../src/lib/birthdays'
import { ceilThorium, computeMember, memberDisplayName, memberSeasonDaysFromJoin, memberSeasonThoriumDays, proratedThoriumShare, seasonClock, seasonEndInstant, seasonEndWindowOpen, seasonLengthDays, seasonStartInstant, snapThoriumTarget, snapThoriumToFifty, tenureBadge, thoriumOwed, thoriumTone, trophyTone, withDerivedDailyRates } from '../src/lib/calculations'
import { applyReviewRows, buildReviewRows } from '../src/lib/screenshotApply'
import { denyPendingInvite, restorePendingInvite } from '../src/lib/members'
import { readFileSync } from 'node:fs'
import type { TrackerData } from '../src/lib/types'
import { streakLabel, thoriumStreak } from '../src/lib/streaks'
import { PLAYER_TITLES } from '../src/lib/titles'
import { memberMatchesSearch, normalizeMemberSearch } from '../src/lib/memberSearch'
import { buildRosterUpdateMessage } from '../src/lib/discordMessages'
import { stampUpdatedBy } from '../src/lib/publisher'
import { formatSeasonCountdown, formatSeasonEndPt, formatUpdatedAtPt } from '../src/lib/time'

describe('season daily rates', () => {
  it('uses the real UTC season window for length and daily goals', () => {
    const season = {
      seasonStart: '2026-11-30',
      seasonEnd: '2027-01-01',
      trophiesPerDay: 58,
      thoriumPerDay: 145,
      seasonTrophyTarget: 1800,
      seasonThoriumTarget: 4500,
    }
    expect(seasonStartInstant(season.seasonStart)).toBe(Date.parse('2026-12-01T00:00:00Z'))
    expect(seasonEndInstant(season.seasonEnd)).toBe(Date.parse('2027-01-01T00:00:00Z'))
    expect(seasonLengthDays(season)).toBe(31)
    expect(withDerivedDailyRates(season)).toMatchObject({
      thoriumPerDay: 150,
      trophiesPerDay: 58,
    })
    expect(
      withDerivedDailyRates({ ...season, seasonThoriumTarget: 6200, seasonTrophyTarget: 2480 }, seasonLengthDays(season)),
    ).toMatchObject({
      thoriumPerDay: 200,
      trophiesPerDay: 80,
    })
    const clock = seasonClock(withDerivedDailyRates(season), new Date('2026-12-29T04:48:00Z'))
    expect(clock.seasonDaysPassed).toBe(29)
    expect(clock.todayThoriumTarget).toBe(4250)
  })

  it('rounds Thorium targets and owed amounts up to the next 50', () => {
    expect(ceilThorium(4205)).toBe(4250)
    expect(ceilThorium(4200)).toBe(4200)
    expect(ceilThorium(0)).toBe(0)
    expect(snapThoriumToFifty(0)).toBe(0)
    expect(snapThoriumToFifty(24)).toBe(0)
    expect(snapThoriumToFifty(25)).toBe(50)
    expect(snapThoriumToFifty(74)).toBe(50)
    expect(snapThoriumToFifty(75)).toBe(100)
    expect(snapThoriumToFifty(452)).toBe(450)
    expect(snapThoriumTarget(3510)).toBe(3550)
    expect(snapThoriumTarget(12)).toBe(50)
    const season = withDerivedDailyRates({
      seasonStart: '2026-11-30',
      seasonEnd: '2027-01-01',
      trophiesPerDay: 58,
      thoriumPerDay: 150,
      seasonTrophyTarget: 1800,
      seasonThoriumTarget: 3500,
    })
    const clock = seasonClock(season, new Date('2026-12-29T04:48:00Z'))
    expect(season.thoriumPerDay).toBe(150)
    expect(clock.todayThoriumTarget).toBe(3300)
    expect(thoriumOwed(900, 3270, season, clock) % 50).toBe(0)
    expect(thoriumTone(3500, 3500, clock.todayThoriumTarget)).toBe('green')
    expect(thoriumTone(3300, 3500, clock.todayThoriumTarget)).toBe('yellow')
    expect(thoriumTone(3299, 3500, clock.todayThoriumTarget)).toBe('red')
    expect(trophyTone(1800, 1800, clock.todayTrophyTarget)).toBe('green')
    expect(trophyTone(clock.todayTrophyTarget, 1800, clock.todayTrophyTarget)).toBe('yellow')
    expect(trophyTone(clock.todayTrophyTarget - 1, 1800, clock.todayTrophyTarget)).toBe('red')
  })

  it('prorates a mid-season Thorium goal from days in the clan during the season', () => {
    const season = withDerivedDailyRates({
      seasonStart: '2026-11-30',
      seasonEnd: '2027-01-01',
      trophiesPerDay: 58,
      thoriumPerDay: 150,
      seasonTrophyTarget: 1800,
      seasonThoriumTarget: 3500,
    })
    const lastDay = seasonClock(season, new Date('2026-12-31T12:00:00Z'))
    expect(lastDay.totalSeasonDays).toBe(31)
    expect(proratedThoriumShare(3500, 1, 31)).toBe(113)
    expect(proratedThoriumShare(3500, 4, 31)).toBe(452)
    expect(proratedThoriumShare(3500, 31, 31)).toBe(3500)

    const joinedLastDay = computeMember(
      {
        id: 'late',
        name: 'Late Pilot',
        pilotId: 'LATE01',
        discordName: 'late',
        discordUserId: '',
        joinDate: '2026-12-31',
        trophies: 0,
        thoriumContributed: 0,
        notes: '',
      },
      1,
      season,
      lastDay,
    )
    expect(memberSeasonThoriumDays(joinedLastDay.daysInClan, lastDay)).toBe(1)
    expect(joinedLastDay.thoriumProrated).toBe(true)
    expect(joinedLastDay.thoriumShare).toBe(113)
    expect(joinedLastDay.thoriumGoal).toBe(113)
    expect(joinedLastDay.thoriumTone).toBe('red')
    expect(thoriumOwed(joinedLastDay.daysInClan, 0, season, lastDay)).toBe(150)

    const midSeason = computeMember(
      {
        id: 'mid',
        name: 'Mid Pilot',
        pilotId: 'MID001',
        discordName: 'mid',
        discordUserId: '',
        joinDate: '2026-12-28',
        trophies: 0,
        thoriumContributed: 452,
        notes: '',
      },
      2,
      season,
      lastDay,
    )
    expect(midSeason.thoriumSeasonDays).toBe(4)
    expect(midSeason.thoriumGoal).toBe(452)
    expect(midSeason.thoriumTone).toBe('green')
    expect(midSeason.thoriumOwed).toBe(0)
    expect(memberSeasonDaysFromJoin('2026-12-28', season, lastDay)).toEqual({ elapsed: 4, total: 4 })

    const staleStoredDays = computeMember(
      {
        id: 'stale',
        name: 'Stale Pilot',
        pilotId: 'STALE1',
        discordName: 'stale',
        discordUserId: '',
        joinDate: '2026-12-28',
        trophies: 0,
        thoriumContributed: 452,
        notes: '',
        seasonDays: 99,
      } as typeof midSeason,
      3,
      season,
      lastDay,
    )
    expect(staleStoredDays.seasonDays).toBe(4)
    expect(staleStoredDays.thoriumSeasonDays).toBe(4)
    expect(staleStoredDays.thoriumGoal).toBe(452)
  })
})

describe('season countdown', () => {
  it('counts down to 00:00 UTC and shows the end in Pacific time', () => {
    const remaining = Date.parse('2027-01-01T00:00:00Z') - Date.parse('2026-12-29T04:48:00Z')
    expect(formatSeasonCountdown(remaining)).toBe('Season ends in 2d 19h 12m')
    expect(formatSeasonEndPt('2027-01-01')).toBe('Ends Dec 31, 4:00 PM PT')
  })

  it('opens the End Season window only in the last 5 days', () => {
    const season = {
      seasonStart: '2026-11-30',
      seasonEnd: '2027-01-01',
      trophiesPerDay: 58,
      thoriumPerDay: 145,
      seasonTrophyTarget: 1800,
      seasonThoriumTarget: 4500,
    }
    expect(seasonEndWindowOpen(season, new Date('2026-12-26T23:59:00Z'))).toBe(false)
    expect(seasonEndWindowOpen(season, new Date('2026-12-27T00:00:00Z'))).toBe(true)
    expect(seasonEndWindowOpen(season, new Date('2026-12-29T04:48:00Z'))).toBe(true)
  })
})

describe('pending invites', () => {
  const tracker = JSON.parse(readFileSync('tests/fixtures/tracker.json', 'utf8')) as TrackerData

  it('approves a prospect onto the roster and can deny another', () => {
    const approved = restorePendingInvite(tracker, 'demeter', 'champions', '2026-12-29')
    expect(approved.pendingInvites).toHaveLength(0)
    expect(approved.rosters.champions.some((member) => member.id === 'demeter' && member.joinDate === '2026-12-29')).toBe(true)
    const denied = denyPendingInvite(tracker, 'demeter')
    expect(denied.pendingInvites).toHaveLength(0)
    expect(denied.rosters.champions.some((member) => member.id === 'demeter')).toBe(false)
  })

  it('auto-accepts a pending prospect when a screenshot matches the Pilot ID or name', () => {
    const rows = buildReviewRows(tracker, [
      { name: 'Demeter', trophies: 120, thorium: 300, raw: 'Demeter', confidence: 90 },
    ])
    expect(rows[0].pendingId).toBe('demeter')
    const next = applyReviewRows(tracker, rows, false)
    const joined = next.rosters.champions.find((member) => member.id === 'demeter')
    expect(next.pendingInvites).toHaveLength(0)
    expect(joined?.joinDate).toBeTruthy()
    expect(joined?.discordName).toBe('')
    expect(joined?.pilotId).toBe('UT87E4')
    expect(joined?.trophies).toBe(120)
  })
})

describe('Pacific time label', () => {
  it('shows a UTC timestamp in America/Los_Angeles with a PT label', () => {
    expect(formatUpdatedAtPt('2026-12-29T03:15:00.000Z')).toBe('Dec 28, 2026, 7:15 PM PT')
  })
})

describe('birthday and display helpers', () => {
  it('parses a single birthday field and falls back to the Discord username', () => {
    expect(parseBirthdayInput('Jan 15')).toEqual({ month: 1, day: 15 })
    expect(parseBirthdayInput('1/15')).toEqual({ month: 1, day: 15 })
    expect(memberDisplayName({ name: '', discordName: 'Nova', ingameName: undefined })).toBe('Nova')
  })
})

describe('tenure badges', () => {
  it('shows a star under one year and year medals after that', () => {
    expect(tenureBadge(200)).toBe('⭐')
    expect(tenureBadge(469)).toBe('🔥 1Y')
    expect(tenureBadge(949)).toBe('💎 2Y')
    expect(tenureBadge(1100)).toBe('👑 3Y')
  })
})

describe('thorium streak', () => {
  it('counts the current season only after the minimum is met', () => {
    expect(thoriumStreak({ id: 'a', pilotId: 'ABC123', thoriumContributed: 4500 }, 4500, [])).toBe(1)
    expect(thoriumStreak({ id: 'a', pilotId: 'ABC123', thoriumContributed: 100 }, 4500, [])).toBe(0)
    expect(streakLabel(3)).toBe('🔥 3')
    expect(streakLabel(0)).toBe('')
  })
})

describe('titles, search, and Discord update', () => {
  it('lists player titles A to Z', () => {
    const names = PLAYER_TITLES.map((title) => title.name)
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b)))
  })

  it('matches members by player name, Discord name, or Pilot ID and ignores tags', () => {
    const member = { name: '[BERZ] DARK MATTER', discordName: 'darkmatter08', ingameName: 'DΛГK ◎ MΛTTΞГ', pilotId: 'GYA8X2' }
    expect(normalizeMemberSearch('[BERZ] Dark-Matter')).toBe('darkmatter')
    expect(memberMatchesSearch(member, 'darkmatter08')).toBe(true)
    expect(memberMatchesSearch(member, 'gya8x2')).toBe(true)
    expect(memberMatchesSearch(member, 'dark matter')).toBe(true)
    expect(memberMatchesSearch(member, '[BERZ] DARK')).toBe(true)
    expect(memberMatchesSearch({ name: 'ΩIM OK:<', discordName: '', pilotId: 'VDUYZ1', ingameName: '[BERZ] ΩIM OK:<' }, "I'm ok")).toBe(true)
    expect(memberMatchesSearch(member, 'nobody')).toBe(false)
  })

  it('builds a short clan tracker update and stamps Updated by only once', () => {
    const tracker = JSON.parse(readFileSync('public/data/tracker.json', 'utf8')) as TrackerData
    const now = new Date('2027-01-02T12:00:00Z')
    const champions = buildRosterUpdateMessage(tracker, 'champions', now)
    const academy = buildRosterUpdateMessage(tracker, 'academy', now)
    expect(champions.startsWith('<a:BERZCelebrate:1307949689257328761> Hey BERZ GANG!')).toBe(true)
    expect(champions).toContain('**CHAMPIONS Tracker Update**')
    expect(champions).toContain(`CHAMPIONS: **${tracker.rosters.champions.length}** members`)
    expect(champions).not.toContain('ACADEMY')
    expect(champions).toContain('<a:thoriumspin:1587326148579303434>')
    expect(champions).toContain('<:Thorium:1587325567269605475>')
    expect(champions).toContain(`<${tracker.siteUrl}>`)
    expect(champions).toContain(`<${tracker.webshopUrl}>`)
    expect(champions).toContain('4,500')
    expect(champions).toContain('prorated')
    expect(champions.includes('**Owes Thorium:**') || champions.includes('Everyone is GREEN!')).toBe(true)
    expect(champions).toContain('<a:86269trophy:1248060542363373568>')
    expect(champions).toContain('<a:52512rainbowheart:1248060641449738290>')
    expect(champions).not.toContain('Updated by')
    expect(champions).not.toContain(' OWES ')
    expect(readFileSync('src/lib/backendPublisher.ts', 'utf8')).not.toContain('stampUpdatedBy')
    expect(readFileSync('src/lib/githubPublisher.ts', 'utf8')).not.toContain('stampUpdatedBy')
    expect(readFileSync('src/lib/backendPublisher.ts', 'utf8')).not.toContain('splitDiscordMessages')
    expect(readFileSync('src/lib/githubPublisher.ts', 'utf8')).not.toContain('splitDiscordMessages')
    expect(readFileSync('worker/src/discordPost.js', 'utf8')).toContain('*Updated by ${who}*')
    expect(readFileSync('worker/src/index.js', 'utf8')).not.toContain('body.slice')
    expect(readFileSync('.github/workflows/discord-post.yml', 'utf8')).not.toContain('body[:')
    expect(academy).toContain('**CHOZEN ACADEMY Tracker Update**')
    expect(academy).toContain(`CHOZEN ACADEMY: **${tracker.rosters.academy.length}** member`)
    expect(academy).not.toContain('CHAMPIONS')
    expect(academy).toContain('750469521822711849')
    expect(academy).not.toContain('948318431294414958')
    const stamped = stampUpdatedBy(stampUpdatedBy(champions, 'DΛГK ◎ MΛTTΞГ'), 'DΛГK ◎ MΛTTΞГ')
    expect(stamped.match(/Updated by/g)).toHaveLength(1)
    expect(stamped.endsWith('*Updated by DΛГK ◎ MΛTTΞГ*')).toBe(true)
    expect(stamped.length).toBeLessThanOrEqual(2000)
    expect(stampUpdatedBy(academy, 'DΛГK ◎ MΛTTΞГ').length).toBeLessThanOrEqual(2000)
  })
})

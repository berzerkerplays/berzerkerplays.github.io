import { describe, expect, it } from 'vitest'
import { parseBirthdayInput } from '../src/lib/birthdays'
import { memberDisplayName, seasonClock, seasonEndInstant, seasonEndWindowOpen, seasonLengthDays, seasonStartInstant, tenureBadge, withDerivedDailyRates } from '../src/lib/calculations'
import { applyReviewRows, buildReviewRows } from '../src/lib/screenshotApply'
import { denyPendingInvite, restorePendingInvite } from '../src/lib/members'
import { readFileSync } from 'node:fs'
import type { TrackerData } from '../src/lib/types'
import { streakLabel, thoriumStreak } from '../src/lib/streaks'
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
      thoriumPerDay: 145,
      trophiesPerDay: 58,
    })
    expect(
      withDerivedDailyRates({ ...season, seasonThoriumTarget: 6200, seasonTrophyTarget: 2480 }, seasonLengthDays(season)),
    ).toMatchObject({
      thoriumPerDay: 200,
      trophiesPerDay: 80,
    })
    const clock = seasonClock(season, new Date('2026-12-29T04:48:00Z'))
    expect(clock.seasonDaysPassed).toBe(29)
    expect(clock.todayThoriumTarget).toBe(29 * 145)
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
  const tracker = JSON.parse(readFileSync('public/data/tracker.json', 'utf8')) as TrackerData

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

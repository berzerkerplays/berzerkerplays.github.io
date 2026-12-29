import { describe, expect, it } from 'vitest'
import { parseBirthdayInput } from '../src/lib/birthdays'
import { memberDisplayName, seasonClock, seasonEndInstant, seasonLengthDays, seasonStartInstant, tenureBadge, withDerivedDailyRates } from '../src/lib/calculations'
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

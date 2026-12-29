import { describe, expect, it } from 'vitest'
import { parseBirthdayInput } from '../src/lib/birthdays'
import { memberDisplayName, seasonLengthDays, tenureBadge, withDerivedDailyRates } from '../src/lib/calculations'
import { streakLabel, thoriumStreak } from '../src/lib/streaks'
import { formatUpdatedAtPt } from '../src/lib/time'

describe('season daily rates', () => {
  it('keeps 150 Thorium and 60 trophies per day for the current 30-day season', () => {
    const season = {
      seasonStart: '2026-11-30',
      trophiesPerDay: 60,
      thoriumPerDay: 150,
      seasonTrophyTarget: 1800,
      seasonThoriumTarget: 4500,
    }
    expect(seasonLengthDays(season)).toBe(30)
    expect(
      withDerivedDailyRates({ ...season, seasonThoriumTarget: 6000, seasonTrophyTarget: 2400 }, seasonLengthDays(season)),
    ).toMatchObject({
      thoriumPerDay: 200,
      trophiesPerDay: 80,
    })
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

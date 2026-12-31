import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { occurrencesBetween, occurrencesInMonth, occurrencesInWeek, upcomingOccurrences, zonedTimeToUtc } from '../src/lib/calendar'
import type { TrackerData } from '../src/lib/types'

const tracker = JSON.parse(readFileSync('tests/fixtures/tracker.json', 'utf8')) as TrackerData

describe('clan calendar', () => {
  it('stores the recurring clan events in Pacific time', () => {
    expect(tracker.calendar?.events.map((event) => event.title)).toEqual([
      'Clan Meeting Trophy Count!',
      'Officer Meeting',
      'BERZ Livestream Extermination',
      'BERZ Livestream',
    ])
    const meeting = zonedTimeToUtc('2026-12-30', '15:10', 'America/Los_Angeles')
    expect(meeting.toISOString()).toBe('2026-12-30T23:10:00.000Z')
  })

  it('expands weekly meetings and the season end', () => {
    const from = new Date('2026-12-30T00:00:00')
    const to = new Date('2027-01-02T23:59:59')
    const rows = occurrencesBetween(tracker, from, to)
    expect(rows.some((item) => item.title === 'Clan Meeting Trophy Count!' && item.start.toISOString() === '2026-12-30T23:10:00.000Z')).toBe(true)
    expect(rows.some((item) => item.title === 'Season Ends' && item.start.toISOString() === '2027-01-01T00:00:00.000Z')).toBe(true)
    expect(upcomingOccurrences(tracker, new Date('2026-12-29T12:00:00'), 14).length).toBeGreaterThan(0)
    expect(occurrencesInWeek(tracker, 2026, 12, 30).some((item) => item.title === 'Clan Meeting Trophy Count!')).toBe(true)
    expect(occurrencesInMonth(tracker, 2027, 1).some((item) => item.title === 'Season Ends')).toBe(true)
  })
})

import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { computeRoster, lowContributors, seasonClock } from '../src/lib/calculations'
import { parseTrackerJson } from '../src/lib/io'
import { isReadyForPromotion } from '../src/lib/promotion'
import { buildSeasonArchive, resetSeasonStats } from '../src/lib/seasons'
import { effectiveStatus, isExemptFromOwed } from '../src/lib/status'
import type { TrackerData } from '../src/lib/types'

const tracker = JSON.parse(readFileSync('public/data/tracker.json', 'utf8')) as TrackerData

describe('vacation and excused', () => {
  it('auto-returns after the end date and skips owed pings while away', () => {
    const member = {
      ...tracker.rosters.champions.find((entry) => entry.name === 'THEKING11')!,
      status: 'Vacation' as const,
      statusEnd: '2026-12-01',
    }
    expect(effectiveStatus(member, '2026-12-29')).toBe('Active')
    expect(isExemptFromOwed({ ...member, statusEnd: '2027-01-15' }, '2026-12-29')).toBe(true)

    const clock = seasonClock(tracker.season, new Date('2026-12-29T12:00:00'))
    const roster = computeRoster(
      tracker.rosters.champions.map((entry) =>
        entry.name === 'THEKING11' ? { ...entry, status: 'Excused', statusEnd: '2027-01-15' } : entry,
      ),
      tracker.season,
      clock,
    )
    expect(lowContributors(roster).some((entry) => entry.name === 'THEKING11')).toBe(false)
  })
})

describe('season archive', () => {
  it('snapshots leaders and carries leftover Thorium into the next season', () => {
    const archive = buildSeasonArchive(tracker, new Date('2026-12-29T12:00:00'))
    expect(archive.topTrophies[0].name).toBe('EPSILON')
    expect(archive.completedThoriumGoal.length).toBeGreaterThan(0)
    const next = resetSeasonStats(tracker, '2026-12-30')
    const dark = next.rosters.champions.find((member) => member.name === 'DΛГK ◎ MΛTTΞГ')
    expect(dark?.trophies).toBe(0)
    expect(dark?.thoriumAdjustment).toBe(8500)
    expect(dark?.thoriumContributed).toBe(8500)
  })

  it('keeps former CHOZEN members in the season standings', () => {
    const withFormer = {
      ...tracker,
      formerMembers: [
        {
          ...tracker.rosters.champions.find((member) => member.name === 'Phoenix')!,
          leaveDate: '2026-12-29',
          leaveReason: 'left' as const,
          previousRoster: 'champions' as const,
        },
      ],
    }
    const archive = buildSeasonArchive(withFormer, new Date('2026-12-29T12:00:00'))
    expect(archive.standings.some((member) => member.name === 'Phoenix')).toBe(true)
  })
})

describe('academy stays separate', () => {
  it('does not merge CHOZEN ACADEMY into the main roster', () => {
    const parsed = parseTrackerJson(
      JSON.stringify({
        ...tracker,
        rosters: {
          champions: tracker.rosters.champions,
          academy: [{ ...tracker.rosters.champions[0], id: 'academy-1', name: 'Reserve Pilot' }],
        },
      }),
    )
    expect(parsed.rosters.champions.some((member) => member.name === 'Reserve Pilot')).toBe(false)
    expect(parsed.rosters.academy).toHaveLength(1)
  })
})

describe('promotion', () => {
  it('flags members who meet the configured goals', () => {
    const clock = seasonClock(tracker.season, new Date('2026-12-29T12:00:00'))
    const roster = computeRoster(tracker.rosters.champions, tracker.season, clock)
    const epsilon = roster.find((member) => member.name === 'EPSILON')!
    const readyMember = { ...epsilon, consecutiveGreenSeasons: 1 }
    expect(isReadyForPromotion(readyMember, tracker)).toBe(true)
  })
})

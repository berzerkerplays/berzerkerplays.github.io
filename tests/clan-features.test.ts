import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { computeRoster, lowContributors, seasonClock } from '../src/lib/calculations'
import { parseTrackerJson } from '../src/lib/io'
import { buildSeasonArchive, resetSeasonStats, seasonHistoryLabel, seasonNaughtyList } from '../src/lib/seasons'
import { effectiveStatus, isExemptFromOwed } from '../src/lib/status'
import type { TrackerData } from '../src/lib/types'

const tracker = JSON.parse(readFileSync('tests/fixtures/tracker.json', 'utf8')) as TrackerData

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
    expect(archive.lineup?.length).toBe(tracker.rosters.champions.length)
    expect(archive.lineup?.[0].discordName).toBe(tracker.rosters.champions[0].discordName)
    expect(archive.lineup?.[0].notes).toBe(tracker.rosters.champions[0].notes)
    expect(archive.lineup?.[0].pilotId).toBe(tracker.rosters.champions[0].pilotId)
    expect(typeof archive.lineup?.[0].daysInClan).toBe('number')
    expect(typeof archive.lineup?.[0].thoriumGoal).toBe('number')
    const next = resetSeasonStats(tracker, '2026-12-30')
    const dark = next.rosters.champions.find((member) => member.name === 'DΛГK ◎ MΛTTΞГ')
    expect(dark?.trophies).toBe(0)
    expect(dark?.thoriumAdjustment).toBe(8500)
    expect(dark?.thoriumContributed).toBe(8500)
    expect(dark?.thoriumCarryOver).toBe(0)
    const king = next.rosters.champions.find((member) => member.name === 'THEKING11')
    expect(king?.thoriumCarryOver).toBe(2500)
  })

  it('keeps the restored 2026-11 lineup snapshot from the pre-reset roster', () => {
    const archive = JSON.parse(readFileSync('public/data/seasons/2026-11.json', 'utf8'))
    expect(archive.lineup).toHaveLength(35)
    expect(archive.seasonThoriumTarget).toBe(3500)
    expect(archive.lineup[0]).toMatchObject({
      name: 'berzerkerplaysyt',
      discordName: 'berzerkerplayswr',
      pilotId: 'G348XD',
      notes: 'BERZ personal account',
      trophies: 0,
      thoriumContributed: 4500,
    })
    expect(archive.lineup.find((member: { name: string }) => member.name === 'LegoLover').notes).toBe('-4500')
    expect(archive.lineup.find((member: { name: string }) => member.name === 'THEKING11').thoriumOwed).toBe(3500)
    expect(archive.lineup.every((member: { daysInClan?: number; thoriumGoal?: number }) => typeof member.daysInClan === 'number' && typeof member.thoriumGoal === 'number')).toBe(true)
    expect(seasonHistoryLabel(archive)).toBe('Season 2026 DECEMBER')
    expect(seasonNaughtyList(archive).map((member) => [member.name, member.thoriumOwed])).toEqual([['THEKING11', 3500]])
  })

  it('labels a season by the month it mostly ran', () => {
    expect(seasonHistoryLabel({ seasonId: '2026-11', seasonStart: '2026-11-30', seasonEnd: '2027-01-01' })).toBe('Season 2026 DECEMBER')
    expect(seasonHistoryLabel({ seasonId: '2027-01', seasonStart: '2027-01-01', seasonEnd: '2027-02-02' })).toBe('Season 2027 JANUARY')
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

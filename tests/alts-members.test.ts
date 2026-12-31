import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { altLabel, altsOf } from '../src/lib/alts'
import { collectBirthdays } from '../src/lib/birthdays'
import { matchMember } from '../src/lib/matching'
import { appendChangeLog, createMember, findDuplicate, isValidPilotId, restoreFormerMember, retireMember } from '../src/lib/members'
import type { TrackerData } from '../src/lib/types'

const tracker = JSON.parse(readFileSync('tests/fixtures/tracker.json', 'utf8')) as TrackerData

describe('alt accounts', () => {
  it('links DarkBot770 to DarkBot and keeps DARK MATTER as a main', () => {
    const members = [...tracker.rosters.champions, ...tracker.rosters.academy]
    const darkBot = tracker.rosters.champions.find((member) => member.id === 'darkbot')!
    const alt = tracker.rosters.academy.find((member) => member.id === 'darkbot770')!
    const darkMatter = tracker.rosters.champions.find((member) => member.id === 'd-k-m-tt')!
    expect(alt.altOf).toBe('darkbot')
    expect(altLabel(members, alt)).toBe('ALT of DarkBot')
    expect(altsOf(members, darkBot.id).map((member) => member.name)).toEqual(['DarkBot770'])
    expect(darkMatter.altOf).toBeUndefined()
    expect(darkBot.birthday).toMatchObject({ month: 1, day: 1 })
    expect(collectBirthdays(tracker).some((item) => item.name === 'DarkBot770')).toBe(false)
  })
})

describe('revived alias', () => {
  it('matches Alex the Top Gamer to Revived', () => {
    expect(matchMember(tracker, { name: 'Alex the Top Gamer' }).match?.name).toBe('Revived')
  })
})

describe('manual members', () => {
  it('validates Pilot IDs, blocks duplicates, and restores former members', () => {
    expect(isValidPilotId('UT87E4')).toBe(true)
    expect(isValidPilotId('bad')).toBe(false)
    expect(findDuplicate(tracker, { name: 'DarkBot' })?.id).toBe('darkbot')
    const added = createMember({ name: 'New Pilot', pilotId: 'abc123', inGameThorium: 100 })
    expect(added.pilotId).toBe('ABC123')
    expect(added.thoriumContributed).toBe(100)
    const retired = retireMember(tracker, 'phoenix', 'left', '2026-12-29')
    expect(retired.rosters.champions.some((member) => member.id === 'phoenix')).toBe(false)
    expect(retired.formerMembers?.[0]).toMatchObject({ id: 'phoenix', leaveReason: 'left' })
    const restored = restoreFormerMember(retired, 'phoenix')
    expect(restored.rosters.champions.some((member) => member.id === 'phoenix')).toBe(true)
    const stamped = appendChangeLog(tracker, 'Nova', 'publish', 'test')
    expect(stamped.updatedBy).toBe('Nova')
    expect(stamped.changeLog?.at(-1)?.updatedBy).toBe('Nova')
  })
})

import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { birthdaysForMonth, collectBirthdays } from '../src/lib/birthdays'
import type { TrackerData } from '../src/lib/types'

const tracker = JSON.parse(readFileSync('tests/fixtures/tracker.json', 'utf8')) as TrackerData

describe('birthday seed', () => {
  it('attaches roster birthdays and keeps off-roster names in birthdaysOnly', () => {
    const all = collectBirthdays(tracker)
    expect(tracker.rosters.champions.find((member) => member.pilotId === '1PNBLE')?.birthday).toEqual({ month: 7, day: 7 })
    expect(tracker.rosters.champions.find((member) => member.pilotId === '1PNBLE')?.title).toBe('mentor')
    expect(tracker.rosters.champions.find((member) => member.pilotId === 'G348XD')?.title).toBeUndefined()
    expect(tracker.rosters.champions.find((member) => member.pilotId === 'G348XD')?.birthday).toEqual({ month: 7, day: 7 })
    expect(all.find((item) => item.name === 'Doge_Jab')?.birthday).toEqual({ month: 12, day: 8 })
    expect(all.find((item) => item.name === 'VALCOR 2.0')?.birthday).toMatchObject({ month: 5, day: 15 })
    expect(all.find((item) => item.name === 'Aspectros')?.birthday).toMatchObject({ month: 1, day: 13 })
    expect(tracker.rosters.champions.find((member) => member.name === 'DΛГK ◎ MΛTTΞГ')?.birthday).toMatchObject({ month: 1, day: 15 })
    expect(all.find((item) => item.name === 'Destroyer2373')?.birthday).toMatchObject({ month: 12, day: 28 })
    expect(all.find((item) => item.name === 'DarkBot')?.birthday).toMatchObject({ month: 1, day: 1 })
    expect(all.find((item) => item.name === 'Revived')?.birthday).toMatchObject({ month: 1, day: 8 })
    expect(all.find((item) => item.name === 'Alex the Top Gamer')).toBeUndefined()
    expect(all.find((item) => item.name === 'DarkBot770')).toBeUndefined()
    expect(tracker.birthdaysOnly?.map((entry) => entry.name).sort()).toEqual(
      ['ARDEX', 'Captain Cone', 'SInIsterAdamYT'].sort(),
    )
    expect(birthdaysForMonth(tracker, 12).length).toBeGreaterThan(0)
    expect(birthdaysForMonth(tracker, 1).length).toBeGreaterThan(0)
  })
})

import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { birthdaysForMonth, collectBirthdays } from '../src/lib/birthdays'
import type { TrackerData } from '../src/lib/types'

const tracker = JSON.parse(readFileSync('tests/fixtures/tracker.json', 'utf8')) as TrackerData
const liveTracker = JSON.parse(readFileSync('public/data/tracker.json', 'utf8')) as TrackerData

const DECEMBER_JANUARY = [
  ['MegaSquid93', 12, 1],
  ['Captain Cone', 12, 4],
  ['Daddy Squirrel', 12, 4],
  ['Doge_Jab', 12, 8],
  ['Kirito (Rito)', 12, 10],
  ['ARDEX', 12, 22],
  ['Unkn0wn_Us3r', 12, 23],
  ['Destroyer2373', 12, 28],
  ['SInIsterAdamYT', 12, 28],
  ['DarkBot', 1, 1],
  ['Revived', 1, 8],
  ['Aspectros', 1, 13],
  ['DΛГK ◎ MΛTTΞГ', 1, 15],
] as const

function decemberJanuaryBirthdays(data: TrackerData) {
  return [...birthdaysForMonth(data, 12), ...birthdaysForMonth(data, 1)].map((item) => [
    item.name,
    item.birthday.month,
    item.birthday.day,
  ])
}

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
    expect(all.find((item) => item.name === 'That Squirrel')).toBeUndefined()
    expect(tracker.birthdaysOnly?.map((entry) => entry.name).sort()).toEqual(
      ['ARDEX', 'Captain Cone', 'Daddy Squirrel', 'Kirito (Rito)', 'MegaSquid93', 'SInIsterAdamYT'].sort(),
    )
    expect(decemberJanuaryBirthdays(tracker)).toEqual(DECEMBER_JANUARY)
    expect(decemberJanuaryBirthdays(liveTracker)).toEqual(DECEMBER_JANUARY)
    expect(all.find((item) => item.name === 'MegaSquid93')?.honorable).toBe(true)
    expect(all.find((item) => item.name === 'Daddy Squirrel')?.honorable).toBe(true)
    expect(all.find((item) => item.name === 'Captain Cone')?.honorable).toBeUndefined()
    expect(all.find((item) => item.name === 'Kirito (Rito)')?.honorable).toBeUndefined()
    expect(liveTracker.birthdaysOnly?.find((entry) => entry.name === 'MegaSquid93')?.honorable).toBe(true)
    expect(liveTracker.birthdaysOnly?.find((entry) => entry.name === 'Daddy Squirrel')?.honorable).toBe(true)
  })
})

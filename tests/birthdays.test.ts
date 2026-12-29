import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { birthdaysForMonth, collectBirthdays } from '../src/lib/birthdays'
import type { TrackerData } from '../src/lib/types'

const tracker = JSON.parse(readFileSync('public/data/tracker.json', 'utf8')) as TrackerData

describe('birthday seed', () => {
  it('attaches roster birthdays and keeps off-roster names in birthdaysOnly', () => {
    const all = collectBirthdays(tracker)
    expect(all.find((item) => item.name === 'Doge_Jab')?.birthday).toMatchObject({ month: 12, day: 1, unconfirmed: true, note: 'early Dec' })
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

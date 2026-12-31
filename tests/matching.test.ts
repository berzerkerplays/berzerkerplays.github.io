import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { applyTrackerUpdate } from '../src/lib/applyUpdate'
import { matchMember, normalizeName } from '../src/lib/matching'
import { applyInGameThorium } from '../src/lib/thorium'
import type { TrackerData } from '../src/lib/types'

const tracker = JSON.parse(readFileSync('tests/fixtures/tracker.json', 'utf8')) as TrackerData

describe('name matching', () => {
  it('folds War Robots symbol names', () => {
    expect(normalizeName('DΛГK ◎ MΛTTΞГ')).toBe('darkmatter')
    expect(normalizeName('ΞP VΦИ DΦΦM')).toBe('epvondoom')
    expect(normalizeName('[BERZ] DarkBot')).toBe('darkbot')
    expect(normalizeName('[BERZ] \u03a9IM OK:<')).toBe('oimok')
  })

  it('matches stylized and aliased names', () => {
    expect(matchMember(tracker, { name: 'DARK MATTER' }).match?.name).toBe('DΛГK ◎ MΛTTΞГ')
    expect(matchMember(tracker, { name: 'Victor Von Doom' }).match?.name).toBe('TRASH')
    expect(matchMember(tracker, { name: 'EP Von Doom' }).match?.name).toBe('EPSILON')
    expect(matchMember(tracker, { name: 'EP VON DOOM' }).match?.name).toBe('EPSILON')
    expect(matchMember(tracker, { name: '_fallenking_' }).match?.name).toBe('ytfallenk1ng')
    expect(matchMember(tracker, { name: '[BERZ] \u03a9IM OK:<' }).match?.name).toBe('\u03a9IM OK:<')
  })

  it('prefers Pilot ID over a conflicting name', () => {
    const result = matchMember(tracker, { pilotId: 'SXDUCE', name: 'berzerkerplaysyt' })
    expect(result.match?.reason).toBe('pilotId')
    expect(result.match?.name).toBe('TRASH')
  })
})

describe('thorium adjustment', () => {
  it('adds the existing adjustment once when in-game Thorium changes', () => {
    const epsilon = tracker.rosters.champions.find((member) => member.name === 'EPSILON')
    expect(epsilon).toBeTruthy()
    const updated = applyInGameThorium(epsilon!, 3700)
    expect(updated.inGameThorium).toBe(3700)
    expect(updated.thoriumAdjustment).toBe(900)
    expect(updated.thoriumContributed).toBe(4600)
  })

  it('does not double-add adjustment through apply-update', () => {
    const { data } = applyTrackerUpdate(tracker, {
      entries: [{ name: 'EPSILON', inGameThorium: 3700 }],
    })
    const epsilon = data.rosters.champions.find((member) => member.name === 'EPSILON')
    expect(epsilon?.thoriumContributed).toBe(4600)
    const again = applyTrackerUpdate(data, { entries: [{ name: 'EPSILON', inGameThorium: 3700 }] })
    expect(again.data.rosters.champions.find((member) => member.name === 'EPSILON')?.thoriumContributed).toBe(4600)
  })
})

describe('apply-update', () => {
  it('updates a renamed player by alias and can set a birthday', () => {
    const { data, diff } = applyTrackerUpdate(tracker, {
      entries: [{ name: 'That Nutcracker', trophies: 1700, birthday: { month: 6, day: 2 } }],
    })
    const member = data.rosters.champions.find((entry) => entry.name === 'That Squirrel' || entry.name === 'That Nutcracker')
    expect(diff.some((row) => row.action === 'update')).toBe(true)
    expect(member?.trophies).toBe(1700)
    expect(member?.birthday).toEqual({ month: 6, day: 2 })
  })
})

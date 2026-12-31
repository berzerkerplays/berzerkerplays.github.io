import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { applyLineupDrafts, applyRosterOrder, moveIdByNeighbor, moveIdToTarget, patchMember } from '../src/lib/members'
import type { TrackerData } from '../src/lib/types'

const tracker = JSON.parse(readFileSync('tests/fixtures/tracker.json', 'utf8')) as TrackerData

describe('manual member edits', () => {
  it('renames a member and updates trophies, Thorium, notes, and rank', () => {
    const member = tracker.rosters.champions.find((entry) => entry.pilotId === '1PNBLE')!
    const next = patchMember(tracker, member.id, {
      name: 'berzerkerplaysbr-renamed',
      discordName: 'berzerkerplayswr',
      trophies: 3333,
      thoriumContributed: 7100,
      notes: 'Edited by hand',
      rank: 'Main',
    })
    const updated = next.rosters.champions.find((entry) => entry.id === member.id)!
    expect(updated.name).toBe('berzerkerplaysbr-renamed')
    expect(updated.trophies).toBe(3333)
    expect(updated.thoriumContributed).toBe(7100)
    expect(updated.inGameThorium).toBe(7100)
    expect(updated.notes).toBe('Edited by hand')
    expect(updated.cardPhoto).toMatch(/\/img\/cards\/1PNBLE\.webp/)
  })

  it('keeps a Thorium adjustment when the displayed total is edited', () => {
    const member = tracker.rosters.champions.find((entry) => entry.name === 'EPSILON')!
    const next = patchMember(tracker, member.id, { thoriumContributed: 4600 })
    const updated = next.rosters.champions.find((entry) => entry.id === member.id)!
    expect(updated.thoriumAdjustment).toBe(900)
    expect(updated.thoriumContributed).toBe(4600)
    expect(updated.inGameThorium).toBe(3700)
  })

  it('moves a member between CHOZEN and CHOZEN ACADEMY', () => {
    const member = tracker.rosters.champions.find((entry) => entry.pilotId === 'EO0SUS')!
    const next = patchMember(tracker, member.id, { name: member.name }, 'academy')
    expect(next.rosters.champions.some((entry) => entry.id === member.id)).toBe(false)
    expect(next.rosters.academy.some((entry) => entry.id === member.id && entry.pilotId === 'EO0SUS')).toBe(true)
  })

  it('applies lineup drafts for trophies, Thorium, and notes without touching other members', () => {
    const member = tracker.rosters.champions.find((entry) => entry.pilotId === '1PNBLE')!
    const other = tracker.rosters.champions.find((entry) => entry.id !== member.id)!
    const next = applyLineupDrafts(tracker, {
      [member.id]: { trophies: 4444, thorium: 3600, notes: 'Lineup note' },
    })
    const updated = next.rosters.champions.find((entry) => entry.id === member.id)!
    const untouched = next.rosters.champions.find((entry) => entry.id === other.id)!
    expect(updated.trophies).toBe(4444)
    expect(updated.thoriumContributed).toBe(3600)
    expect(updated.notes).toBe('Lineup note')
    expect(untouched.notes).toBe(other.notes)
    expect(untouched.trophies).toBe(other.trophies)
  })

  it('reorders the saved roster so the displayed # column follows the new order', () => {
    const ids = tracker.rosters.champions.map((member) => member.id)
    const moved = moveIdByNeighbor(ids, ids[1], ids[0], 'before')
    const next = applyRosterOrder(tracker, 'champions', moved)
    expect(next.rosters.champions[0].id).toBe(ids[1])
    expect(next.rosters.champions[1].id).toBe(ids[0])
    expect(moveIdToTarget(ids, ids[0], ids[2])[2]).toBe(ids[0])
  })
})

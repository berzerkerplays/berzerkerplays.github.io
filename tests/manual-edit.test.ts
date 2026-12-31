import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { patchMember } from '../src/lib/members'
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
})

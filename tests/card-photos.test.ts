import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { preserveCardPhotos } from '../src/lib/cardPhotos'
import { applyReviewRows, buildReviewRows } from '../src/lib/screenshotApply'
import { resetSeasonStats } from '../src/lib/seasons'
import { retireMember, restoreFormerMember } from '../src/lib/members'
import type { TrackerData } from '../src/lib/types'

const tracker = JSON.parse(readFileSync('tests/fixtures/tracker.json', 'utf8')) as TrackerData

describe('card photo preservation', () => {
  it('keeps card photos through screenshot import and end season', () => {
    const photoMember = tracker.rosters.champions.find((member) => member.pilotId === '1PNBLE')
    expect(photoMember?.cardPhoto).toMatch(/\/img\/cards\/1PNBLE\.webp/)

    const rows = buildReviewRows(tracker, [
      { name: photoMember?.name || 'berzerkerplaysbr', trophies: 3300, thorium: 7100, raw: '', confidence: 99 },
    ])
    const imported = applyReviewRows(tracker, rows, false)
    const afterImport = imported.rosters.champions.find((member) => member.pilotId === '1PNBLE')
    expect(afterImport?.cardPhoto).toBe(photoMember?.cardPhoto)
    expect(afterImport?.name).not.toBe('changed-name')

    const renamed = structuredClone(imported)
    const renamedMember = renamed.rosters.champions.find((member) => member.pilotId === '1PNBLE')
    if (renamedMember) {
      renamedMember.name = 'New In Game Name'
      renamedMember.discordName = 'newdiscord'
      delete renamedMember.cardPhoto
    }
    const restored = preserveCardPhotos(imported, renamed)
    expect(restored.rosters.champions.find((member) => member.pilotId === '1PNBLE')?.cardPhoto).toBe(photoMember?.cardPhoto)

    const ended = resetSeasonStats(imported, '2027-01-01')
    expect(ended.rosters.champions.find((member) => member.pilotId === '1PNBLE')?.cardPhoto).toBe(photoMember?.cardPhoto)
  })

  it('keeps the photo file reference when a member leaves and restores it on return', () => {
    const photoMember = tracker.rosters.champions.find((member) => member.pilotId === '1PNBLE')
    expect(photoMember).toBeTruthy()
    const left = retireMember(tracker, photoMember!.id, 'left')
    expect(left.formerMembers?.find((member) => member.pilotId === '1PNBLE')?.cardPhoto).toBe(photoMember?.cardPhoto)
    const back = restoreFormerMember(left, photoMember!.id)
    expect(back.rosters.champions.find((member) => member.pilotId === '1PNBLE')?.cardPhoto).toBe(photoMember?.cardPhoto)
  })
})

import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { parseOcrRows, parseOcrText, parseProfileOcr } from '../src/lib/ocrParse'
import { applyReviewRows, buildReviewRows } from '../src/lib/screenshotApply'
import { matchChosenTitle, matchTitle } from '../src/lib/titles'
import type { TrackerData } from '../src/lib/types'

const tracker = JSON.parse(readFileSync('tests/fixtures/tracker.json', 'utf8')) as TrackerData

describe('OCR title matching', () => {
  it('fuzzy-matches title names from roster OCR text', () => {
    expect(matchTitle('MENTOR')).toBe('mentor')
    expect(matchTitle('ULTIMATE')).toBe('ultimate')
    expect(matchTitle('EX MACHINA')).toBe('ex-machina')
    expect(matchTitle('LIVING LEGEND')).toBe('living-legend')
    expect(matchTitle('WARP-FUELED')).toBe('warp-fueled')
    expect(matchTitle('MENT0R')).toBe('mentor')
    expect(matchTitle('berzerkerplaysbr')).toBeUndefined()
  })

  it('reads a Chosen title from a profile or Titles screen', () => {
    expect(matchChosenTitle('Chosen: MENTOR')).toBe('mentor')
    const rows = parseProfileOcr('berzerkerplaysbr\nChosen: ULTIMATE\nPilot ID 1PNBLE')
    expect(rows[0]).toMatchObject({ name: 'berzerkerplaysbr', title: 'ultimate' })
    expect(parseOcrText('berzerkerplaysbr\nChosen: EX MACHINA')[0]?.title).toBe('ex-machina')
  })

  it('attaches a title line under a roster name and keeps an existing title when none is read', () => {
    const rows = parseOcrRows(
      [
        { text: 'berzerkerplaysbr', confidence: 96, x: 160, y: 170 },
        { text: 'MENTOR', confidence: 94, x: 164, y: 214 },
        { text: 'Kichi', confidence: 95, x: 160, y: 320 },
      ],
      [
        { text: '3270', confidence: 96, x: 2600, y: 180 },
        { text: '700', confidence: 90, x: 3100, y: 180 },
        { text: '4124', confidence: 96, x: 2600, y: 330 },
        { text: '520', confidence: 90, x: 3100, y: 330 },
      ],
      2540,
    )
    expect(rows[0]).toMatchObject({ name: 'berzerkerplaysbr', title: 'mentor' })
    expect(rows[1]?.title).toBeUndefined()

    const review = buildReviewRows(tracker, [
      { name: 'berzerkerplaysbr', trophies: 3270, thorium: 700, raw: '', confidence: 90, title: 'ultimate' },
      { name: 'Kichi', trophies: 4124, thorium: 520, raw: '', confidence: 90 },
    ])
    expect(review[0].newTitle).toBe('ultimate')
    const kept = applyReviewRows(tracker, review.map((row, index) => (index === 1 ? { ...row, newTitle: '' } : row)), false)
    expect(kept.rosters.champions.find((member) => member.pilotId === '1PNBLE')?.title).toBe('ultimate')
    expect(kept.rosters.champions.find((member) => member.name === 'Kichi')?.title).toBeUndefined()

    const seeded = structuredClone(tracker)
    const mentor = seeded.rosters.champions.find((member) => member.pilotId === '1PNBLE')
    if (mentor) mentor.title = 'mentor'
    const unchanged = applyReviewRows(
      seeded,
      buildReviewRows(seeded, [{ name: 'berzerkerplaysbr', trophies: 3270, thorium: 700, raw: '', confidence: 90 }]),
      false,
    )
    expect(unchanged.rosters.champions.find((member) => member.pilotId === '1PNBLE')?.title).toBe('mentor')
  })
})

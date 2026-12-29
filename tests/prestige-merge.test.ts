import { describe, expect, it } from 'vitest'
import { mergeUpdates } from '../src/lib/applyUpdate'
import { mergeParsedRows } from '../src/lib/ocrMerge'
import { prestigeBadge } from '../src/lib/prestige'

describe('thorium prestige', () => {
  it('tiers over-contributors by season target percent', () => {
    expect(prestigeBadge({ thoriumContributed: 4500, thoriumOwed: 0, rowThoriumTarget: 4500 }, 4500)?.label).toBe('Done ✓')
    expect(prestigeBadge({ thoriumContributed: 5800, thoriumOwed: 0, rowThoriumTarget: 4500 }, 4500)?.label).toBe('Bronze')
    expect(prestigeBadge({ thoriumContributed: 7000, thoriumOwed: 0, rowThoriumTarget: 4500 }, 4500)?.label).toBe('Silver')
    expect(prestigeBadge({ thoriumContributed: 9000, thoriumOwed: 0, rowThoriumTarget: 4500 }, 4500)?.label).toBe('Gold')
    expect(prestigeBadge({ thoriumContributed: 14000, thoriumOwed: 0, rowThoriumTarget: 4500 }, 4500)?.label).toBe('Diamond')
  })
})

describe('screenshot and update merges', () => {
  it('keeps the most confident overlapping OCR read and flags conflicts', () => {
    const merged = mergeParsedRows([
      { name: 'Kichi', trophies: 4124, thorium: 5200, raw: 'a', confidence: 70 },
      { name: 'Kichi', trophies: 4124, thorium: 5200, raw: 'b', confidence: 91 },
      { name: 'Doge_Jab', trophies: 1554, thorium: 4150, raw: 'c', confidence: 80 },
      { name: 'Doge_Jab', trophies: 1500, thorium: 4150, raw: 'd', confidence: 60 },
    ])
    expect(merged).toHaveLength(2)
    expect(merged.find((row) => row.name === 'Kichi')?.confidence).toBe(91)
    expect(merged.find((row) => row.name === 'Doge_Jab')?.conflict).toBe(true)
  })

  it('merges partial Nova update files', () => {
    const merged = mergeUpdates([
      { entries: [{ name: 'Kichi', trophies: 4200 }] },
      { entries: [{ name: 'Kichi', inGameThorium: 5300 }] },
    ])
    expect(merged.entries).toHaveLength(2)
  })
})

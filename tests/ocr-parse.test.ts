import { describe, expect, it } from 'vitest'
import { parseOcrRows, parseOcrText } from '../src/lib/ocrParse'

describe('OCR row parser', () => {
  it('parses clustered name and number words from a clan list crop', () => {
    const rows = parseOcrRows(
      [
        { text: 'Victor', confidence: 95, x: 162, y: 174 },
        { text: 'Von', confidence: 96, x: 368, y: 174 },
        { text: 'Doom', confidence: 91, x: 514, y: 174 },
        { text: 'HEARTHWARMER', confidence: 89, x: 165, y: 250 },
        { text: 'Kichi', confidence: 90, x: 166, y: 612 },
      ],
      [
        { text: '0', confidence: 95, x: 2208, y: 207 },
        { text: '11048', confidence: 96, x: 2616, y: 207 },
        { text: '790', confidence: 86, x: 3105, y: 207 },
        { text: '0', confidence: 90, x: 2208, y: 648 },
        { text: '4124', confidence: 96, x: 2630, y: 648 },
        { text: '520', confidence: 77, x: 3105, y: 648 },
      ],
      2540,
    )
    expect(rows.map((row) => row.name)).toEqual(['Victor Von Doom', 'Kichi'])
    expect(rows[0]).toMatchObject({ trophies: 11048, thorium: 790 })
    expect(rows[1]).toMatchObject({ trophies: 4124, thorium: 520 })
  })

  it('parses plain OCR text lines', () => {
    const rows = parseOcrText('30 Victor Von Doom 0 11048 790\nHEARTHWARMER\nKichi 0 4124 520')
    expect(rows[0].name).toContain('Victor Von Doom')
    expect(rows[0].trophies).toBe(11048)
  })
})

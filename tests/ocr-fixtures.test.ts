import { createWorker } from 'tesseract.js'
import sharp from 'sharp'
import { describe, expect, it } from 'vitest'
import { parseOcrRows } from '../src/lib/ocrParse'
import type { OcrWord } from '../src/lib/types'

async function wordsFromImage(
  path: string,
  whitelist = '',
  cropRight = false,
): Promise<{ words: OcrWord[]; width: number }> {
  const source = sharp(path)
  const meta = await source.metadata()
  const width = meta.width ?? 0
  const height = meta.height ?? 0
  const cropX = cropRight ? Math.round(width * 0.52) : 0
  const image = cropRight ? sharp(path).extract({ left: cropX, top: 0, width: width - cropX, height }) : sharp(path)
  const prepared = await image.grayscale().normalize().negate().resize({ width: cropRight ? 1800 : 3200 }).png().toBuffer()
  const worker = await createWorker('eng')
  await worker.setParameters({
    tessedit_pageseg_mode: '6',
    tessedit_char_whitelist: whitelist,
  })
  const { data } = await worker.recognize(prepared, {}, { text: true, blocks: true })
  await worker.terminate()
  const preparedWidth = cropRight ? 1800 : 3200
  const scale = (cropRight ? width - cropX : width) / preparedWidth
  const words: OcrWord[] = []
  for (const block of data.blocks ?? []) {
    for (const para of block.paragraphs ?? []) {
      for (const line of para.lines ?? []) {
        for (const word of line.words ?? []) {
          words.push({
            text: word.text,
            confidence: word.confidence,
            x: word.bbox.x0 * scale + cropX,
            y: word.bbox.y0 * scale,
          })
        }
      }
    }
  }
  return { words, width }
}

async function parseFixture(name: string) {
  const path = `tests/fixtures/screenshots/${name}`
  const names = await wordsFromImage(path)
  const numbers = await wordsFromImage(path, '0123456789', true)
  return parseOcrRows(names.words, numbers.words, names.width)
}

describe('fixture screenshots', () => {
  it('reads zoom_00 trophies and recognizable names', async () => {
    const rows = await parseFixture('zoom_00.png')
    const trophies = rows.map((row) => row.trophies)
    expect(trophies).toEqual(expect.arrayContaining([3270, 3084, 18742, 128, 4]))
    expect(rows.some((row) => /berzerkerplaysyt/i.test(row.name))).toBe(true)
    expect(rows.some((row) => /mordingi/i.test(row.name))).toBe(true)
  })

  it('reads zoom_01 renamed players', async () => {
    const rows = await parseFixture('zoom_01.png')
    expect(rows.map((row) => row.trophies)).toEqual(expect.arrayContaining([11048, 12180, 4124, 2220, 1664]))
    expect(rows.some((row) => /victor von doom/i.test(row.name))).toBe(true)
    expect(rows.some((row) => /kichi/i.test(row.name))).toBe(true)
  })

  it('reads zoom_02 member rows', async () => {
    const rows = await parseFixture('zoom_02.png')
    expect(rows.map((row) => row.trophies)).toEqual(expect.arrayContaining([4692, 752, 2680, 1554]))
    expect(rows.some((row) => /destroyer2373/i.test(row.name))).toBe(true)
    expect(rows.some((row) => /doge_jab/i.test(row.name))).toBe(true)
  })
})

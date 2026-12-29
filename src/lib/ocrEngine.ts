import { parseOcrRows, parseProfileOcr } from './ocrParse'
import type { OcrWord, ParsedOcrRow } from './types'

export interface ScreenshotInput {
  name: string
  blob: Blob
}

async function blobToImage(blob: Blob): Promise<HTMLImageElement> {
  const url = URL.createObjectURL(blob)
  try {
    const image = new Image()
    image.src = url
    await image.decode()
    return image
  } finally {
    URL.revokeObjectURL(url)
  }
}

function detectListRegion(image: HTMLImageElement): { x: number; y: number; width: number; height: number } {
  const canvas = document.createElement('canvas')
  const sampleWidth = 240
  const scale = sampleWidth / image.width
  canvas.width = sampleWidth
  canvas.height = Math.max(1, Math.round(image.height * scale))
  const ctx = canvas.getContext('2d')
  if (!ctx) return { x: 0, y: 0, width: image.width, height: image.height }
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height)
  const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data
  const rowScore = (y: number) => {
    let score = 0
    for (let x = 0; x < canvas.width; x += 1) {
      const i = (y * canvas.width + x) * 4
      const r = pixels[i]
      const g = pixels[i + 1]
      const b = pixels[i + 2]
      const teal = b > 40 && g > 30 && b + g > r + 40
      const bright = r + g + b > 280
      if (teal || bright) score += 1
    }
    return score
  }
  let top = 0
  let bottom = canvas.height - 1
  while (top < canvas.height - 2 && rowScore(top) < canvas.width * 0.08) top += 1
  while (bottom > top + 2 && rowScore(bottom) < canvas.width * 0.08) bottom -= 1
  const portrait = image.height > image.width
  if (portrait) {
    top = Math.max(top, Math.round(canvas.height * 0.04))
    bottom = Math.min(bottom, Math.round(canvas.height * 0.96))
  }
  return {
    x: 0,
    y: Math.round(top / scale),
    width: image.width,
    height: Math.max(40, Math.round((bottom - top) / scale)),
  }
}

function preprocessCanvas(image: HTMLImageElement, crop?: { x: number; y: number; width: number; height: number }): HTMLCanvasElement {
  const scale = Math.max(1, 2400 / image.width)
  const source = crop ?? { x: 0, y: 0, width: image.width, height: image.height }
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(source.width * scale)
  canvas.height = Math.round(source.height * scale)
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas is not available')
  ctx.drawImage(image, source.x, source.y, source.width, source.height, 0, 0, canvas.width, canvas.height)
  const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height)
  for (let i = 0; i < pixels.data.length; i += 4) {
    const gray = pixels.data[i] * 0.3 + pixels.data[i + 1] * 0.59 + pixels.data[i + 2] * 0.11
    const inverted = 255 - gray
    const contrasted = Math.max(0, Math.min(255, (inverted - 128) * 1.35 + 128))
    pixels.data[i] = contrasted
    pixels.data[i + 1] = contrasted
    pixels.data[i + 2] = contrasted
  }
  ctx.putImageData(pixels, 0, 0)
  return canvas
}

function wordsFromBlocks(blocks: unknown, scaleX = 1, offsetX = 0): OcrWord[] {
  const words: OcrWord[] = []
  const list = Array.isArray(blocks) ? blocks : []
  for (const block of list as Array<{ paragraphs?: Array<{ lines?: Array<{ words?: Array<{ text: string; confidence: number; bbox: { x0: number; y0: number } }> }> }> }>) {
    for (const para of block.paragraphs ?? []) {
      for (const line of para.lines ?? []) {
        for (const word of line.words ?? []) {
          words.push({
            text: word.text,
            confidence: word.confidence,
            x: word.bbox.x0 * scaleX + offsetX,
            y: word.bbox.y0,
          })
        }
      }
    }
  }
  return words
}

export async function ocrScreenshots(files: ScreenshotInput[], onProgress?: (message: string) => void): Promise<ParsedOcrRow[]> {
  const { createWorker } = await import('tesseract.js')
  const worker = await createWorker('eng')
  const rows: ParsedOcrRow[] = []
  try {
    for (const [index, file] of files.entries()) {
      onProgress?.(`Reading ${file.name} (${index + 1}/${files.length})`)
      const image = await blobToImage(file.blob)
      const region = detectListRegion(image)
      const full = preprocessCanvas(image, region)
      await worker.setParameters({ tessedit_pageseg_mode: '6' as never, tessedit_char_whitelist: '' })
      const nameResult = await worker.recognize(full, {}, { text: true, blocks: true })
      const cropX = region.x + Math.round(region.width * (image.height > image.width ? 0.42 : 0.52))
      const numbers = preprocessCanvas(image, {
        x: cropX,
        y: region.y,
        width: region.x + region.width - cropX,
        height: region.height,
      })
      await worker.setParameters({
        tessedit_pageseg_mode: '6' as never,
        tessedit_char_whitelist: '0123456789',
      })
      const numberResult = await worker.recognize(numbers, {}, { text: true, blocks: true })
      const scaleBack = region.width / full.width
      const nameWords = wordsFromBlocks(nameResult.data.blocks, scaleBack, region.x).map((word) => ({
        ...word,
        y: word.y + region.y,
      }))
      const numberScale = (region.x + region.width - cropX) / numbers.width
      const numberWords = wordsFromBlocks(numberResult.data.blocks, numberScale, cropX).map((word) => ({
        ...word,
        y: word.y + region.y,
      }))
      const listRows = parseOcrRows(nameWords, numberWords, image.width)
      const profileRows = parseProfileOcr(nameResult.data.text || '')
      rows.push(...(profileRows.length && !listRows.some((row) => row.trophies !== null || row.thorium !== null) ? profileRows : listRows))
    }
  } finally {
    await worker.terminate()
  }
  return rows
}

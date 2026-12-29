import type { OcrWord, ParsedOcrRow } from './types'

const RANK_WORDS = new Set(
  [
    'friendly',
    'mentor',
    'gunslinger',
    'hearthwarmer',
    'living',
    'legend',
    'wanderer',
    'gladiator',
    'ex',
    'machina',
    'warp-fueled',
    'warpfueled',
  ].map((word) => word.toLowerCase()),
)

function cleanNumberToken(text: string): number | null {
  const mapped = text
    .replace(/[Oo]/g, '0')
    .replace(/[Il|]/g, '1')
    .replace(/[¢cC]/g, '0')
    .replace(/[^0-9]/g, '')
  if (!mapped) return null
  const value = Number(mapped)
  return Number.isFinite(value) ? value : null
}

function isRankWord(text: string): boolean {
  return RANK_WORDS.has(text.toLowerCase().replace(/[^a-z-]/g, ''))
}

function isNoiseName(text: string): boolean {
  const trimmed = text.trim()
  if (!trimmed) return true
  if (/^\d+$/.test(trimmed)) return true
  if (trimmed.length <= 1) return true
  return isRankWord(trimmed)
}

export function clusterRows(words: OcrWord[], yTolerance = 42): OcrWord[][] {
  const sorted = [...words].sort((a, b) => a.y - b.y || a.x - b.x)
  const rows: OcrWord[][] = []
  for (const word of sorted) {
    const row = rows.find((entry) => Math.abs(entry[0].y - word.y) <= yTolerance)
    if (row) row.push(word)
    else rows.push([word])
  }
  return rows.map((row) => row.sort((a, b) => a.x - b.x))
}

export function parseNameWords(words: OcrWord[], nameMaxX: number): { name: string; confidence: number } | null {
  const nameWords = words.filter((word) => word.x < nameMaxX && !isNoiseName(word.text) && word.confidence >= 20)
  if (!nameWords.length) return null
  const name = nameWords
    .map((word) => word.text.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}._-]+$/gu, ''))
    .filter(Boolean)
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim()
  if (!name || isNoiseName(name)) return null
  const confidence = nameWords.reduce((sum, word) => sum + word.confidence, 0) / nameWords.length
  return { name, confidence }
}

export function parseNumberWords(words: OcrWord[]): { trophies: number | null; thorium: number | null; confidence: number } {
  const numbers = words
    .map((word) => ({ value: cleanNumberToken(word.text), confidence: word.confidence, x: word.x }))
    .filter((entry): entry is { value: number; confidence: number; x: number } => entry.value !== null)
    .sort((a, b) => a.x - b.x)

  if (!numbers.length) return { trophies: null, thorium: null, confidence: 0 }

  let values = numbers
  if (values.length >= 3 && values[0].value === 0) values = values.slice(1)
  const trophies = values[0]?.value ?? null
  const thorium = values.length >= 2 ? values[values.length - 1].value : values[0]?.value === 0 ? 0 : (values[1]?.value ?? null)
  const confidence = values.reduce((sum, entry) => sum + entry.confidence, 0) / values.length
  return {
    trophies: values.length >= 2 ? trophies : trophies,
    thorium: values.length >= 2 ? thorium : null,
    confidence,
  }
}

export function parseOcrRows(nameWords: OcrWord[], numberWords: OcrWord[], imageWidth: number): ParsedOcrRow[] {
  const nameMaxX = imageWidth * 0.62
  const nameRows = clusterRows(nameWords.filter((word) => word.x < nameMaxX))
  const numberRows = clusterRows(numberWords)
  const usedNumbers = new Set<number>()
  const parsed: ParsedOcrRow[] = []

  for (const row of nameRows) {
    const named = parseNameWords(row, nameMaxX)
    if (!named) continue
    const y = row.reduce((sum, word) => sum + word.y, 0) / row.length
    let bestIndex = -1
    let bestDelta = 70
    numberRows.forEach((numberRow, index) => {
      if (usedNumbers.has(index)) return
      const numberY = numberRow.reduce((sum, word) => sum + word.y, 0) / numberRow.length
      const delta = Math.abs(numberY - y)
      if (delta < bestDelta) {
        bestDelta = delta
        bestIndex = index
      }
    })
    const numbers = bestIndex >= 0 ? parseNumberWords(numberRows[bestIndex]) : { trophies: null, thorium: null, confidence: 0 }
    if (bestIndex >= 0) usedNumbers.add(bestIndex)
    if (numbers.trophies === null && numbers.thorium === null && named.confidence < 50) continue
    parsed.push({
      name: named.name,
      trophies: numbers.trophies,
      thorium: numbers.thorium,
      raw: `${named.name} ${numbers.trophies ?? ''} ${numbers.thorium ?? ''}`.trim(),
      confidence: Math.round((named.confidence * 0.55 + numbers.confidence * 0.45) || named.confidence),
    })
  }

  return parsed
}

export function parseOcrText(text: string): ParsedOcrRow[] {
  return text
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean)
    .flatMap((line) => {
      const numbers = [...line.matchAll(/-?\d[\d,]*/g)].map((match) => Number(match[0].replaceAll(',', '')))
      const withoutLevel = numbers[0] === 30 || numbers[0] === 40 ? numbers.slice(1) : numbers
      if (withoutLevel.length < 2) return []
      const name = line.replace(/-?\d[\d,]*/g, ' ').replace(/\b(30|40)\b/g, ' ').replace(/\s+/g, ' ').trim()
      if (!name || isRankWord(name)) return []
      const values = withoutLevel[0] === 0 && withoutLevel.length >= 3 ? withoutLevel.slice(1) : withoutLevel
      return [
        {
          name,
          trophies: values[0] ?? null,
          thorium: values[1] ?? null,
          raw: line,
          confidence: 60,
        },
      ]
    })
}

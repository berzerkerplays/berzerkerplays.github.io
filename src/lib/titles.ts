import catalog from '../data/titles.json'
import { levenshtein } from './matching'

export interface PlayerTitle {
  id: string
  name: string
  icon: string
  description: string
}

export const PLAYER_TITLES = [...(catalog.titles as PlayerTitle[])].sort((a, b) => a.name.localeCompare(b.name))

export function findTitle(id: string | undefined): PlayerTitle | undefined {
  if (!id) return undefined
  return PLAYER_TITLES.find((title) => title.id === id)
}

function compactTitle(value: string): string {
  return value.toUpperCase().replace(/[^A-Z0-9]+/g, '')
}

function titleDistanceLimit(needle: string): number {
  if (needle.length <= 5) return 1
  if (needle.length <= 10) return 1
  return 2
}

export function matchTitle(text: string): string | undefined {
  const compact = compactTitle(text)
  if (!compact) return undefined
  const titles = [...PLAYER_TITLES].sort((a, b) => compactTitle(b.name).length - compactTitle(a.name).length)
  for (const title of titles) {
    const needle = compactTitle(title.name)
    if (needle && compact.includes(needle)) return title.id
  }

  const words = text
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
  let best: { id: string; distance: number; length: number } | undefined
  for (const title of titles) {
    const needle = compactTitle(title.name)
    const limit = titleDistanceLimit(needle)
    for (let start = 0; start < words.length; start += 1) {
      for (let end = start + 1; end <= Math.min(words.length, start + 3); end += 1) {
        const window = words.slice(start, end).join('')
        if (Math.abs(window.length - needle.length) > limit) continue
        const distance = levenshtein(window, needle)
        if (distance > limit) continue
        if (!best || distance < best.distance || (distance === best.distance && needle.length > best.length)) {
          best = { id: title.id, distance, length: needle.length }
        }
      }
    }
  }
  return best?.id
}

export function matchChosenTitle(text: string): string | undefined {
  const chosen = text.match(/chosen\s*:?\s*([A-Za-z0-9][A-Za-z0-9 -]{1,32})/i)
  if (chosen?.[1]) {
    const matched = matchTitle(chosen[1])
    if (matched) return matched
  }
  if (/chosen/i.test(text)) return matchTitle(text)
  return undefined
}

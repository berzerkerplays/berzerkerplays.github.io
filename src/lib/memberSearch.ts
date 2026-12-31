import type { Member } from './types'

const LOOKALIKE_LETTERS: Record<string, string> = {
  Λ: 'a',
  λ: 'a',
  Г: 'r',
  г: 'r',
  Ξ: 'e',
  ξ: 'e',
  Φ: 'o',
  φ: 'o',
  И: 'n',
  и: 'n',
  Ø: 'o',
  ø: 'o',
}

function foldLookalikes(value: string): string {
  return value.replace(/[ΛλГгΞξΦφИиØø]/g, (char) => LOOKALIKE_LETTERS[char] ?? char)
}

export function normalizeMemberSearch(value: string): string {
  return foldLookalikes(value)
    .toLowerCase()
    .replace(/\[berz\]/gi, '')
    .replace(/[Ωω]/g, '')
    .replace(/[^a-z0-9]+/g, '')
}

function searchNeedles(query: string): string[] {
  const folded = normalizeMemberSearch(query)
  const stripped = normalizeMemberSearch(query.replace(/['’]/g, ''))
  return [...new Set([folded, stripped].filter(Boolean))]
}

export function memberMatchesSearch(
  member: Pick<Member, 'name' | 'discordName' | 'ingameName' | 'pilotId' | 'aliases' | 'discordDisplayName'>,
  query: string,
): boolean {
  const needles = searchNeedles(query)
  if (!needles.length) return true
  const fields = [
    member.name,
    member.ingameName,
    member.discordName,
    member.discordDisplayName,
    member.pilotId,
    ...(member.aliases ?? []),
  ]
  const haystacks = fields.map((value) => normalizeMemberSearch(value || ''))
  return needles.some((needle) => haystacks.some((haystack) => haystack.includes(needle)))
}

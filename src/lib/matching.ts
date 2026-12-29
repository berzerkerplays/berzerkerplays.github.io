import type { MatchCandidate, Member, RosterKey, TrackerData } from './types'

const LOOKALIKE: Record<string, string> = {
  '\u039B': 'A', '\u03BB': 'A', '\u0391': 'A', '\u0410': 'A', '\u0394': 'A',
  '\u0413': 'R', '\u0393': 'R',
  '\u039E': 'E', '\u03A3': 'E', '\u0415': 'E',
  '\u03A6': 'O', '\u00D8': 'O', '\u25CE': '', '\u039F': 'O', '\u041E': 'O', '\u0398': 'O', '\u03A9': 'O', '\u03C9': 'O',
  '\u0418': 'N', '\u039D': 'N',
  '\u039C': 'M', '\u041C': 'M',
  '\u03A4': 'T', '\u0422': 'T',
  '\u039A': 'K', '\u041A': 'K',
  '\u0412': 'B', '\u0392': 'B',
  '\u0397': 'H', '\u041D': 'H',
  '\u03A1': 'P', '\u0420': 'P',
  '\u03A7': 'X', '\u0425': 'X',
  '\u03A5': 'Y', '\u0423': 'Y',
  '\u0406': 'I', '\u03B9': 'I',
}

export function stripClanPrefix(name: string): string {
  return name.replace(/^\s*\[?\s*BERZ\s*\]?\s*/i, '').trim()
}

export function normalizeName(name: string): string {
  const folded = stripClanPrefix(name)
    .normalize('NFKD')
    .split('')
    .map((char) => LOOKALIKE[char] ?? char)
    .join('')
    .toLowerCase()
  return folded.replace(/[^a-z0-9]+/g, '')
}

export function levenshtein(a: string, b: string): number {
  if (a === b) return 0
  if (!a.length) return b.length
  if (!b.length) return a.length
  const prev = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i += 1) {
    let last = i - 1
    prev[0] = i
    for (let j = 1; j <= b.length; j += 1) {
      const current = prev[j]
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      prev[j] = Math.min(prev[j] + 1, prev[j - 1] + 1, last + cost)
      last = current
    }
  }
  return prev[b.length]
}

export function nameSimilarity(a: string, b: string): number {
  const left = normalizeName(a)
  const right = normalizeName(b)
  if (!left || !right) return 0
  if (left === right) return 1
  if (left.includes(right) || right.includes(left)) {
    return Math.min(left.length, right.length) / Math.max(left.length, right.length)
  }
  const distance = levenshtein(left, right)
  return 1 - distance / Math.max(left.length, right.length)
}

function memberNames(member: Member): string[] {
  return [member.name, member.ingameName, ...(member.aliases ?? [])].filter((value): value is string => Boolean(value))
}

export function findMemberByPilotId(data: TrackerData, pilotId: string): { roster: RosterKey; member: Member } | null {
  const needle = pilotId.trim().toUpperCase()
  if (!needle) return null
  for (const roster of ['champions', 'academy'] as RosterKey[]) {
    const member = data.rosters[roster].find((entry) => entry.pilotId.trim().toUpperCase() === needle)
    if (member) return { roster, member }
  }
  return null
}

export function rankNameMatches(data: TrackerData, name: string): MatchCandidate[] {
  const candidates: MatchCandidate[] = []
  for (const roster of ['champions', 'academy'] as RosterKey[]) {
    for (const member of data.rosters[roster]) {
      const names = memberNames(member)
      let best = 0
      let reason: MatchCandidate['reason'] = 'fuzzy'
      names.forEach((candidate, index) => {
        const score = nameSimilarity(name, candidate)
        if (score > best) {
          best = score
          reason = score === 1 ? (index === 0 ? 'exact' : 'alias') : 'fuzzy'
        }
      })
      if (best >= 0.72) {
        candidates.push({ roster, memberId: member.id, name: member.name, score: best, reason })
      }
    }
  }
  return candidates.sort((a, b) => b.score - a.score || a.name.localeCompare(b.name))
}

export function matchMember(
  data: TrackerData,
  query: { pilotId?: string; name?: string },
): { match: MatchCandidate | null; uncertain: boolean; candidates: MatchCandidate[] } {
  if (query.pilotId) {
    const found = findMemberByPilotId(data, query.pilotId)
    if (found) {
      return {
        match: {
          roster: found.roster,
          memberId: found.member.id,
          name: found.member.name,
          score: 1,
          reason: 'pilotId',
        },
        uncertain: false,
        candidates: [],
      }
    }
  }
  if (!query.name) return { match: null, uncertain: false, candidates: [] }
  const candidates = rankNameMatches(data, query.name)
  if (!candidates.length) return { match: null, uncertain: false, candidates }
  const [best, second] = candidates
  const uncertain = best.score < 0.9 || (second !== undefined && best.score - second.score < 0.08)
  return { match: best, uncertain, candidates }
}

export function findBirthdayOnlyIndex(list: { name: string }[], name: string): number {
  const needle = normalizeName(name)
  return list.findIndex((entry) => normalizeName(entry.name) === needle)
}

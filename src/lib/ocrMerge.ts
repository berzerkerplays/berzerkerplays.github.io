import { normalizeName } from './matching'
import type { ParsedOcrRow } from './types'

export interface MergedOcrRow extends ParsedOcrRow {
  sources: number
  conflict: boolean
  conflictDetail?: string
}

export function mergeParsedRows(rows: ParsedOcrRow[]): MergedOcrRow[] {
  const groups = new Map<string, ParsedOcrRow[]>()
  for (const row of rows) {
    const key = normalizeName(row.name) || row.name.toLowerCase()
    const list = groups.get(key) ?? []
    list.push(row)
    groups.set(key, list)
  }

  return [...groups.values()].map((group) => {
    const best = [...group].sort((a, b) => b.confidence - a.confidence)[0]
    const trophyReads = [...new Set(group.map((row) => row.trophies).filter((value) => value !== null))]
    const thoriumReads = [...new Set(group.map((row) => row.thorium).filter((value) => value !== null))]
    const conflict = trophyReads.length > 1 || thoriumReads.length > 1
    return {
      ...best,
      sources: group.length,
      conflict,
      conflictDetail: conflict
        ? `Conflicting reads: trophies ${trophyReads.join('/')} · thorium ${thoriumReads.join('/')}`
        : undefined,
    }
  })
}

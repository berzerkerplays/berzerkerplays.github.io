import { computeRoster, seasonClock } from './calculations'
import { normalizeMemberStatus } from './status'
import type { Member, RosterKey, TrackerData } from './types'

const CSV_HEADERS = [
  'roster',
  'discordName',
  'pilotId',
  'name',
  'discordUserId',
  'joinDate',
  'trophies',
  'thoriumContributed',
  'thoriumOwed',
  'thoriumAdjustment',
  'inGameThorium',
  'notes',
] as const

function csvEscape(value: string | number | undefined): string {
  const text = value === undefined || value === null ? '' : String(value)
  if (/[",\n]/.test(text)) return `"${text.replaceAll('"', '""')}"`
  return text
}

export function trackerToJson(data: TrackerData): string {
  return `${JSON.stringify(data, null, 2)}\n`
}

export function downloadFile(filename: string, contents: string, mime: string) {
  const blob = new Blob([contents], { type: mime })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}

export function trackerToCsv(data: TrackerData): string {
  const rows = [CSV_HEADERS.join(',')]
  const clock = seasonClock(data.season)
  ;(['champions', 'academy'] as RosterKey[]).forEach((roster) => {
    const computed = computeRoster(data.rosters[roster], data.season, clock)
    computed.forEach((member) => {
      rows.push(
        [
          roster,
          member.discordName,
          member.pilotId,
          member.name,
          member.discordUserId,
          member.joinDate,
          member.trophies,
          member.thoriumContributed,
          member.thoriumOwed,
          member.thoriumAdjustment,
          member.inGameThorium,
          member.notes,
        ]
          .map(csvEscape)
          .join(','),
      )
    })
  })
  return `${rows.join('\n')}\n`
}

function parseCsv(text: string): string[][] {
  const rows: string[][] = []
  let current = ''
  let row: string[] = []
  let inQuotes = false
  for (let i = 0; i < text.length; i += 1) {
    const char = text[i]
    if (inQuotes) {
      if (char === '"' && text[i + 1] === '"') {
        current += '"'
        i += 1
      } else if (char === '"') {
        inQuotes = false
      } else {
        current += char
      }
    } else if (char === '"') {
      inQuotes = true
    } else if (char === ',') {
      row.push(current)
      current = ''
    } else if (char === '\n') {
      row.push(current)
      rows.push(row)
      row = []
      current = ''
    } else if (char !== '\r') {
      current += char
    }
  }
  if (current || row.length) {
    row.push(current)
    rows.push(row)
  }
  return rows.filter((entry) => entry.some((cell) => cell.trim() !== ''))
}

function memberFromCsv(record: Record<string, string>, index: number): Member {
  const member: Member = {
    id: `csv-${index}-${record.name || 'member'}`.toLowerCase().replace(/[^\w-]+/g, '-'),
    name: record.name ?? '',
    pilotId: record.pilotId ?? '',
    discordName: record.discordName ?? '',
    discordUserId: record.discordUserId ?? '',
    joinDate: record.joinDate ?? '',
    trophies: Number(record.trophies) || 0,
    thoriumContributed: Number(record.thoriumContributed) || 0,
    notes: record.notes ?? '',
  }
  if (record.thoriumAdjustment) member.thoriumAdjustment = Number(record.thoriumAdjustment)
  if (record.inGameThorium) member.inGameThorium = Number(record.inGameThorium)
  return member
}

export function csvToRosters(text: string): TrackerData['rosters'] {
  const rows = parseCsv(text)
  if (!rows.length) throw new Error('CSV is empty')
  const headers = rows[0].map((header) => header.trim())
  const champions: Member[] = []
  const academy: Member[] = []
  rows.slice(1).forEach((cells, index) => {
    const record: Record<string, string> = {}
    headers.forEach((header, i) => {
      record[header] = cells[i] ?? ''
    })
    const roster = (record.roster || 'champions').toLowerCase()
    const member = memberFromCsv(record, index)
    if (roster.includes('academy')) academy.push(member)
    else champions.push(member)
  })
  return { champions, academy }
}

export function parseTrackerJson(text: string): TrackerData {
  const parsed = JSON.parse(text) as TrackerData
  if (!parsed?.season || !parsed?.rosters?.champions) {
    throw new Error('JSON is missing season or roster data')
  }
  if (!parsed.rosters.academy) parsed.rosters.academy = []
  if (!parsed.discordUserMap) parsed.discordUserMap = {}
  if (!parsed.birthdaysOnly) parsed.birthdaysOnly = []
  if (!parsed.formerMembers) parsed.formerMembers = []
  if (!parsed.pendingInvites) parsed.pendingInvites = []
  if (!parsed.changeLog) parsed.changeLog = []
  parsed.rosters.champions = parsed.rosters.champions.map((member) => normalizeMemberStatus(member))
  parsed.rosters.academy = parsed.rosters.academy.map((member) => normalizeMemberStatus(member))
  return parsed
}

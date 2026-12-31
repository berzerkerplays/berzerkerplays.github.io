import { defaultSeasonEnd, withDerivedDailyRates } from './calculations'
import { DEFAULT_CALENDAR_EVENTS } from './calendar'
import { preserveCardPhotos } from './cardPhotos'
import { normalizeMemberStatus } from './status'
import type { TrackerData } from './types'

export function trackerToJson(data: TrackerData): string {
  return `${JSON.stringify(data, null, 2)}\n`
}

export function parseTrackerJson(text: string): TrackerData {
  const parsed = JSON.parse(text) as TrackerData
  if (!parsed?.season || !parsed?.rosters?.champions) {
    throw new Error('JSON is missing season or roster data')
  }
  if (!parsed.rosters.academy) parsed.rosters.academy = []
  if (!parsed.discordUserMap) parsed.discordUserMap = {}
  if (!parsed.birthdaysOnly) parsed.birthdaysOnly = []
  if (!parsed.calendar?.events?.length) parsed.calendar = { events: DEFAULT_CALENDAR_EVENTS }
  if (!parsed.formerMembers) parsed.formerMembers = []
  if (!parsed.pendingInvites) parsed.pendingInvites = []
  if (!parsed.changeLog) parsed.changeLog = []
  if (!parsed.season.seasonEnd) parsed.season.seasonEnd = defaultSeasonEnd(parsed.season.seasonStart)
  parsed.season = withDerivedDailyRates(parsed.season)
  const honorCarryOver = (member: (typeof parsed.rosters.champions)[number]) => {
    const next = {
      ...normalizeMemberStatus(member),
      thoriumCarryOver: Math.max(0, member.thoriumCarryOver ?? 0),
    } as typeof member & { seasonDays?: number; daysInClan?: number; tenureBadge?: string }
    delete next.seasonDays
    delete next.daysInClan
    return next
  }
  parsed.rosters.champions = parsed.rosters.champions.map(honorCarryOver)
  parsed.rosters.academy = parsed.rosters.academy.map(honorCarryOver)
  return preserveCardPhotos(parsed, parsed)
}

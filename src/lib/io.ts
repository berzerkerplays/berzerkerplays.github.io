import { defaultSeasonEnd, withDerivedDailyRates } from './calculations'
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
  if (!parsed.formerMembers) parsed.formerMembers = []
  if (!parsed.pendingInvites) parsed.pendingInvites = []
  if (!parsed.changeLog) parsed.changeLog = []
  if (!parsed.season.seasonEnd) parsed.season.seasonEnd = defaultSeasonEnd(parsed.season.seasonStart)
  parsed.season = withDerivedDailyRates(parsed.season)
  parsed.rosters.champions = parsed.rosters.champions.map((member) => normalizeMemberStatus(member))
  parsed.rosters.academy = parsed.rosters.academy.map((member) => normalizeMemberStatus(member))
  return parsed
}

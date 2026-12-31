import { isExemptFromOwed } from './status'
import type {
  ComputedMember,
  Member,
  SeasonClock,
  SeasonSettings,
  Tone,
  TrackerData,
} from './types'

const DAY_MS = 86_400_000

export function localMidnight(isoDate: string): number {
  const [year, month, day] = isoDate.split('-').map(Number)
  return new Date(year, month - 1, day).getTime()
}

export function todayIso(now = new Date()): string {
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function daysInclusive(fromIso: string, toIso: string): number {
  return Math.floor((localMidnight(toIso) - localMidnight(fromIso)) / DAY_MS) + 1
}

export function tenureYears(daysInClan: number): number {
  return Math.floor(Math.max(0, daysInClan) / 365)
}

export function tenureBadge(daysInClan: number): string {
  const years = tenureYears(daysInClan)
  if (years <= 0) return '⭐'
  if (years === 1) return '🔥 1Y'
  if (years === 2) return '💎 2Y'
  return `👑 ${years}Y`
}

export const TENURE_LEGEND =
  'Under 1 year: ⭐. 1 year: 🔥 1Y. 2 years: 💎 2Y. 3 or more years: 👑 and the year count. Years = days ÷ 365.'

export function trophyTone(value: number, seasonTarget: number, todayTarget: number): Tone {
  if (value >= seasonTarget) return 'green'
  if (value >= todayTarget) return 'yellow'
  return 'red'
}

export function ceilThorium(value: number): number {
  if (!Number.isFinite(value) || value <= 0) return 0
  return Math.ceil(value / 50) * 50
}

export function snapThoriumToFifty(value: number): number {
  if (!Number.isFinite(value) || value <= 0) return 0
  return Math.round(value / 50) * 50
}

export function snapThoriumTarget(value: number): number {
  if (!Number.isFinite(value) || value < 50) return 50
  return Math.ceil(value / 50) * 50
}

export function thoriumTone(contributed: number, seasonTarget: number, todayTarget: number): Tone {
  if (contributed >= seasonTarget) return 'green'
  if (contributed >= todayTarget) return 'yellow'
  return 'red'
}

export function seasonStartInstant(seasonStart: string): number {
  const [year, month, day] = seasonStart.split('-').map(Number)
  return Date.UTC(year, month - 1, day + 1)
}

export function seasonEndInstant(seasonEnd: string): number {
  const [year, month, day] = seasonEnd.split('-').map(Number)
  return Date.UTC(year, month - 1, day)
}

export function defaultSeasonEnd(seasonStart: string): string {
  return new Date(seasonStartInstant(seasonStart) + 31 * DAY_MS).toISOString().slice(0, 10)
}

export function resolvedSeasonEnd(season: SeasonSettings): string {
  return season.seasonEnd || defaultSeasonEnd(season.seasonStart)
}

export function seasonEndWindowOpen(season: SeasonSettings, now = new Date()): boolean {
  return seasonEndInstant(resolvedSeasonEnd(season)) - now.getTime() <= 5 * DAY_MS
}

export function seasonLengthDays(season: SeasonSettings): number {
  const start = seasonStartInstant(season.seasonStart)
  const end = seasonEndInstant(resolvedSeasonEnd(season))
  return Math.max(1, Math.round((end - start) / DAY_MS))
}

export function withDerivedDailyRates(season: SeasonSettings, days = seasonLengthDays(season)): SeasonSettings {
  const length = Math.max(1, days)
  const seasonThoriumTarget = snapThoriumTarget(season.seasonThoriumTarget)
  return {
    ...season,
    seasonThoriumTarget,
    thoriumPerDay: Math.max(50, ceilThorium(seasonThoriumTarget / length)),
    trophiesPerDay: Math.max(1, Math.round(season.seasonTrophyTarget / length)),
  }
}

export function seasonClock(season: SeasonSettings, now = new Date()): SeasonClock {
  const today = todayIso(now)
  const start = seasonStartInstant(season.seasonStart)
  const end = seasonEndInstant(resolvedSeasonEnd(season))
  const totalSeasonDays = seasonLengthDays(season)
  const nowMs = now.getTime()
  let seasonDaysPassed = 0
  if (nowMs >= end) seasonDaysPassed = totalSeasonDays
  else if (nowMs > start) seasonDaysPassed = Math.min(totalSeasonDays, Math.floor((nowMs - start) / DAY_MS) + 1)
  const seasonDaysLeft = Math.max(0, totalSeasonDays - seasonDaysPassed)
  return {
    todayIso: today,
    seasonDaysPassed,
    totalSeasonDays,
    seasonDaysLeft,
    todayTrophyTarget: Math.min(seasonDaysPassed * season.trophiesPerDay, season.seasonTrophyTarget),
    todayThoriumTarget: Math.min(
      ceilThorium((seasonDaysPassed * season.seasonThoriumTarget) / totalSeasonDays),
      season.seasonThoriumTarget,
    ),
  }
}

export function memberSeasonThoriumDays(daysInClan: number, clock: SeasonClock): number {
  return Math.min(Math.max(0, daysInClan) + clock.seasonDaysLeft, clock.totalSeasonDays)
}

export function memberSeasonDaysFromJoin(joinDate: string, season: SeasonSettings, clock: SeasonClock): {
  elapsed: number
  total: number
} {
  const seasonEnd = resolvedSeasonEnd(season)
  if (!joinDate || joinDate > seasonEnd || clock.todayIso < season.seasonStart) {
    return { elapsed: 0, total: 0 }
  }
  const daysInClan = daysInclusive(joinDate, clock.todayIso)
  return {
    elapsed: Math.min(Math.max(0, daysInClan), clock.seasonDaysPassed),
    total: memberSeasonThoriumDays(daysInClan, clock),
  }
}

export function proratedThoriumShare(seasonTarget: number, memberDays: number, totalDays: number): number {
  if (memberDays <= 0 || totalDays <= 0 || seasonTarget <= 0) return 0
  if (memberDays >= totalDays) return seasonTarget
  return Math.ceil((seasonTarget * memberDays) / totalDays)
}

export function memberThoriumRequirement(
  season: SeasonSettings,
  carryOver = 0,
  memberDays = 0,
  totalDays = 0,
): number {
  const share =
    memberDays > 0 && totalDays > 0
      ? proratedThoriumShare(season.seasonThoriumTarget, memberDays, totalDays)
      : season.seasonThoriumTarget
  return share + Math.max(0, carryOver || 0)
}

export function thoriumOwed(
  daysInClan: number,
  thoriumContributed: number,
  season: SeasonSettings,
  clock: SeasonClock,
  carryOver = 0,
): number {
  const memberDays = memberSeasonThoriumDays(daysInClan, clock)
  const requirement = memberThoriumRequirement(season, carryOver, memberDays, clock.totalSeasonDays)
  return ceilThorium(Math.max(0, requirement - thoriumContributed))
}

export function computeMember(
  member: Member,
  order: number,
  season: SeasonSettings,
  clock: SeasonClock,
): ComputedMember {
  const daysInClan = daysInclusive(member.joinDate, clock.todayIso)
  const computedSeasonDays = memberSeasonDaysFromJoin(member.joinDate, season, clock)
  const seasonDays = computedSeasonDays.elapsed
  const thoriumSeasonDays = computedSeasonDays.total
  const rowTrophyTarget = clock.todayTrophyTarget
  const carryOver = Math.max(0, member.thoriumCarryOver ?? 0)
  const thoriumShare = proratedThoriumShare(season.seasonThoriumTarget, thoriumSeasonDays, clock.totalSeasonDays)
  const requirement = thoriumShare + carryOver
  const thoriumProrated = thoriumSeasonDays < clock.totalSeasonDays
  const rowThoriumTarget = thoriumProrated
    ? Math.min(requirement, Math.ceil((seasonDays * requirement) / Math.max(1, thoriumSeasonDays)))
    : clock.todayThoriumTarget + carryOver
  const owed = thoriumOwed(daysInClan, member.thoriumContributed, season, clock, carryOver)
  const tTone = trophyTone(member.trophies, season.seasonTrophyTarget, clock.todayTrophyTarget)
  const todayRequirement = thoriumProrated
    ? rowThoriumTarget
    : Math.min(
        ceilThorium((clock.seasonDaysPassed * requirement) / Math.max(1, clock.totalSeasonDays)),
        requirement,
      )
  const hTone = thoriumTone(member.thoriumContributed, requirement, todayRequirement)
  const lowContributor = (owed >= 50 || Boolean(member.naughtyManual)) && !isExemptFromOwed(member, clock.todayIso)
  return {
    ...member,
    order,
    daysInClan,
    tenureBadge: tenureBadge(daysInClan),
    seasonDays,
    thoriumSeasonDays,
    thoriumShare,
    thoriumGoal: requirement,
    thoriumProrated,
    thoriumOwed: owed,
    rowTrophyTarget,
    rowThoriumTarget,
    trophyTone: tTone,
    thoriumTone: hTone,
    onTrack: !lowContributor && tTone !== 'red' && hTone !== 'red',
    lowContributor,
  }
}

export function computeRoster(
  members: Member[],
  season: SeasonSettings,
  clock: SeasonClock,
): ComputedMember[] {
  return members.map((member, index) => computeMember(member, index + 1, season, clock))
}

export function resolveDiscordId(member: Member, userMap: Record<string, string>): string {
  if (member.discordUserId) return member.discordUserId
  if (member.discordName && userMap[member.discordName]) return userMap[member.discordName]
  return ''
}

export function displayDiscord(member: Member): string {
  return member.discordName || member.name
}

export function memberDisplayName(member: Pick<Member, 'name' | 'discordName' | 'ingameName'>): string {
  return member.name?.trim() || member.discordName?.trim() || member.ingameName?.trim() || 'Unknown'
}

export function topBy(
  members: ComputedMember[],
  key: 'trophies' | 'thoriumContributed',
  count = 3,
): ComputedMember[] {
  return [...members].sort((a, b) => b[key] - a[key] || a.order - b.order).slice(0, count)
}

export function lowContributors(members: ComputedMember[]): ComputedMember[] {
  return members.filter((member) => member.lowContributor)
}

export function rosterTotals(members: ComputedMember[]) {
  return members.reduce(
    (acc, member) => {
      acc.trophies += member.trophies
      acc.thorium += member.thoriumContributed
      acc.owed += member.thoriumOwed
      return acc
    },
    { trophies: 0, thorium: 0, owed: 0 },
  )
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat('en-US').format(value)
}

export function formatJoinDate(iso: string): string {
  const [year, month, day] = iso.split('-').map(Number)
  return `${month}/${day}/${year}`
}

export function cloneTracker(data: TrackerData): TrackerData {
  return structuredClone(data)
}

export function newMemberId(): string {
  return `m-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
}

export function emptyMember(): Member {
  return {
    id: newMemberId(),
    name: '',
    pilotId: '',
    discordName: '',
    discordUserId: '',
    joinDate: todayIso(),
    trophies: 0,
    thoriumContributed: 0,
    notes: '',
  }
}

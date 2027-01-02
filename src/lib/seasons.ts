import { preserveCardPhotos } from './cardPhotos'
import { ceilThorium, computeRoster, daysInclusive, defaultSeasonEnd, memberSeasonThoriumDays, memberThoriumRequirement, resolvedSeasonEnd, seasonClock, seasonEndInstant, seasonStartInstant, topBy, withDerivedDailyRates } from './calculations'
import type { SeasonArchive, SeasonArchiveMember, TrackerData } from './types'

function toArchiveMember(member: ReturnType<typeof computeRoster>[number]): SeasonArchiveMember {
  return {
    id: member.id,
    name: member.name,
    pilotId: member.pilotId,
    trophies: member.trophies,
    thoriumContributed: member.thoriumContributed,
    thoriumOwed: member.thoriumOwed,
    rank: member.rank,
    completedThoriumGoal: member.thoriumContributed >= member.thoriumShare,
    discordName: member.discordName,
    ingameName: member.ingameName,
    title: member.title,
    joinDate: member.joinDate,
    daysInClan: member.daysInClan,
    tenureBadge: member.tenureBadge,
    notes: member.notes,
    order: member.order,
    thoriumGoal: member.thoriumGoal,
    thoriumShare: member.thoriumShare,
    thoriumProrated: member.thoriumProrated,
    thoriumCarryOver: member.thoriumCarryOver,
    trophyTone: member.trophyTone,
    thoriumTone: member.thoriumTone,
  }
}

export function buildSeasonArchive(data: TrackerData, now = new Date()): SeasonArchive {
  const clock = seasonClock(data.season, now)
  const formerThisSeason = (data.formerMembers ?? []).filter(
    (member) => member.previousRoster === 'champions' && member.leaveDate >= data.season.seasonStart,
  )
  const champions = computeRoster(data.rosters.champions, data.season, clock)
  const former = computeRoster(formerThisSeason, data.season, clock)
  const computed = [...champions, ...former]
  const standings = [...computed]
    .sort((a, b) => b.thoriumContributed - a.thoriumContributed || b.trophies - a.trophies)
    .map((member) => toArchiveMember(member))
  const topTrophies = topBy(computed, 'trophies').map((member) => toArchiveMember(member))
  const topThorium = topBy(computed, 'thoriumContributed').map((member) => toArchiveMember(member))
  const topGivers = topBy(computed, 'thoriumContributed', 5).map((member) => toArchiveMember(member))
  const completedThoriumGoal = standings.filter((member) => member.completedThoriumGoal)
  const mvpIds = new Set([
    ...topTrophies.map((member) => member.id),
    ...topThorium.map((member) => member.id),
    ...computed
      .filter(
        (member) =>
          member.trophies >= data.season.seasonTrophyTarget &&
          member.thoriumContributed >= member.thoriumShare,
      )
      .map((member) => member.id),
  ])
  return {
    seasonId: data.seasonId || data.season.seasonStart,
    seasonStart: data.season.seasonStart,
    seasonEnd: resolvedSeasonEnd(data.season),
    archivedAt: now.toISOString(),
    seasonThoriumTarget: data.season.seasonThoriumTarget,
    seasonTrophyTarget: data.season.seasonTrophyTarget,
    topTrophies,
    topThorium,
    topGivers,
    mvps: standings.filter((member) => mvpIds.has(member.id)),
    completedThoriumGoal,
    standings,
    lineup: [
      ...champions.map((member) => toArchiveMember(member)),
      ...former
        .filter((member) => !champions.some((entry) => entry.id === member.id))
        .map((member, index) => toArchiveMember({ ...member, order: champions.length + index + 1 })),
    ],
  }
}

export function resetSeasonStats(data: TrackerData, nextStart: string): TrackerData {
  const next = structuredClone(data)
  next.season.seasonStart = nextStart
  next.season.seasonEnd = defaultSeasonEnd(nextStart)
  next.season = withDerivedDailyRates(next.season)
  next.seasonId = nextStart.slice(0, 7)
  const clock = seasonClock(data.season)
  const resetMember = (member: (typeof next.rosters.champions)[number]) => {
    const daysInClan = daysInclusive(member.joinDate, clock.todayIso)
    const requirement = memberThoriumRequirement(
      data.season,
      member.thoriumCarryOver ?? 0,
      memberSeasonThoriumDays(daysInClan, clock),
      clock.totalSeasonDays,
    )
    const excess = Math.max(0, member.thoriumContributed - requirement)
    const shortfall = ceilThorium(Math.max(0, requirement - member.thoriumContributed))
    const green =
      member.trophies >= data.season.seasonTrophyTarget &&
      member.thoriumContributed >= requirement
    return {
      ...member,
      trophies: 0,
      inGameThorium: 0,
      thoriumAdjustment: excess,
      thoriumContributed: excess,
      thoriumCarryOver: shortfall,
      consecutiveGreenSeasons: green ? (member.consecutiveGreenSeasons ?? 0) + 1 : 0,
    }
  }
  next.rosters.champions = next.rosters.champions.map(resetMember)
  next.rosters.academy = next.rosters.academy.map(resetMember)
  next.updatedAt = new Date().toISOString()
  return preserveCardPhotos(data, next)
}

const MONTH_NAMES = [
  'JANUARY',
  'FEBRUARY',
  'MARCH',
  'APRIL',
  'MAY',
  'JUNE',
  'JULY',
  'AUGUST',
  'SEPTEMBER',
  'OCTOBER',
  'NOVEMBER',
  'DECEMBER',
]

export function seasonHistoryLabel(archive: Pick<SeasonArchive, 'seasonId' | 'seasonStart' | 'seasonEnd'>): string {
  const seasonEnd = archive.seasonEnd || defaultSeasonEnd(archive.seasonStart)
  const startMs = seasonStartInstant(archive.seasonStart)
  const endMs = seasonEndInstant(seasonEnd)
  const counts = new Map<string, { year: number; month: number; days: number }>()
  for (let time = startMs; time < endMs; time += 86_400_000) {
    const date = new Date(time)
    const year = date.getUTCFullYear()
    const month = date.getUTCMonth()
    const key = `${year}-${month}`
    const current = counts.get(key) ?? { year, month, days: 0 }
    current.days += 1
    counts.set(key, current)
  }
  const best = [...counts.values()].sort((a, b) => b.days - a.days || b.year - a.year || b.month - a.month)[0]
  if (!best) return `Season ${archive.seasonId}`
  return `Season ${best.year} ${MONTH_NAMES[best.month]}`
}

export function seasonNaughtyList(archive: SeasonArchive): SeasonArchiveMember[] {
  const rows = archive.lineup?.length ? archive.lineup : archive.standings
  return rows
    .filter((member) => !member.completedThoriumGoal || (member.thoriumOwed ?? 0) > 0)
    .sort((a, b) => (b.thoriumOwed ?? 0) - (a.thoriumOwed ?? 0) || a.name.localeCompare(b.name))
}

export function buildSeasonRecap(archive: SeasonArchive, siteUrl: string): string {
  return [
    `🏆 **CHOZEN SEASON RECAP · ${archive.seasonId}** 🏆`,
    '',
    '**Top Trophies**',
    ...archive.topTrophies.map((member, index) => `${index + 1}. ${member.name} — ${member.trophies}`),
    '',
    '**Top Thorium**',
    ...archive.topThorium.map((member, index) => `${index + 1}. ${member.name} — ${member.thoriumContributed}`),
    '',
    '**Thorium Legends**',
    ...(archive.topGivers ?? archive.topThorium).map((member, index) => `${index + 1}. ${member.name} — ${member.thoriumContributed}`),
    '',
    '**MVPs**',
    ...(archive.mvps.length ? archive.mvps.map((member) => `• ${member.name}`) : ['• None listed']),
    '',
    `**Completed 4,500 Thorium:** ${archive.completedThoriumGoal.length}`,
    ...archive.completedThoriumGoal.map((member) => `• ${member.name}`),
    '',
    `History: ${siteUrl}`,
  ].join('\n')
}

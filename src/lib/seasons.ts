import { preserveCardPhotos } from './cardPhotos'
import { ceilThorium, computeRoster, daysInclusive, defaultSeasonEnd, memberSeasonThoriumDays, memberThoriumRequirement, seasonClock, topBy, withDerivedDailyRates } from './calculations'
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
  }
}

export function buildSeasonArchive(data: TrackerData, now = new Date()): SeasonArchive {
  const clock = seasonClock(data.season, now)
  const formerThisSeason = (data.formerMembers ?? []).filter(
    (member) => member.previousRoster === 'champions' && member.leaveDate >= data.season.seasonStart,
  )
  const computed = [
    ...computeRoster(data.rosters.champions, data.season, clock),
    ...computeRoster(formerThisSeason, data.season, clock),
  ]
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
    archivedAt: now.toISOString(),
    topTrophies,
    topThorium,
    topGivers,
    mvps: standings.filter((member) => mvpIds.has(member.id)),
    completedThoriumGoal,
    standings,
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

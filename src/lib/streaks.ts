import type { SeasonArchive } from './types'

export function overRequirementStreak(
  member: { id: string; pilotId: string; thoriumContributed: number },
  seasonTarget: number,
  archives: SeasonArchive[],
): number {
  const exceededNow = member.thoriumContributed > seasonTarget
  if (!exceededNow) return 0
  let streak = 1
  const ordered = [...archives].sort((a, b) => b.seasonStart.localeCompare(a.seasonStart))
  for (const archive of ordered) {
    const row = archive.standings.find((entry) => entry.id === member.id || (member.pilotId && entry.pilotId === member.pilotId))
    if (!row?.completedThoriumGoal) break
    streak += 1
  }
  return streak
}

export function streakLabel(streak: number, seasonsOfData: number): string {
  if (seasonsOfData <= 1 || streak <= 1) return '1 season'
  return `🔥 ${streak} seasons`
}

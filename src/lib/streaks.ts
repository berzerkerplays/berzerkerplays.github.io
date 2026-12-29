import type { SeasonArchive } from './types'

function metGoal(row: { completedThoriumGoal?: boolean; thoriumContributed: number } | undefined, target?: number): boolean {
  if (!row) return false
  if (row.completedThoriumGoal) return true
  return typeof target === 'number' ? row.thoriumContributed >= target : false
}

export function thoriumStreak(
  member: { id: string; pilotId: string; thoriumContributed: number },
  seasonTarget: number,
  archives: SeasonArchive[],
): number {
  const ordered = [...archives].sort((a, b) => b.seasonStart.localeCompare(a.seasonStart))
  let streak = member.thoriumContributed >= seasonTarget ? 1 : 0
  for (const archive of ordered) {
    const row = archive.standings.find((entry) => entry.id === member.id || (member.pilotId && entry.pilotId === member.pilotId))
    if (!metGoal(row)) break
    streak += 1
  }
  return streak
}

export function streakLabel(streak: number): string {
  return streak > 0 ? `🔥 ${streak}` : ''
}

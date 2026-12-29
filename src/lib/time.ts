export function formatUpdatedAtPt(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return 'unknown time'
  const formatted = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Los_Angeles',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date)
  return `${formatted} PT`
}

export function formatSeasonEndPt(seasonEnd: string): string {
  const date = new Date(`${seasonEnd}T00:00:00Z`)
  if (Number.isNaN(date.getTime())) return 'unknown time'
  const formatted = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Los_Angeles',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date)
  return `Ends ${formatted} PT`
}

export function formatSeasonCountdown(remainingMs: number): string {
  if (remainingMs <= 0) return 'Season ended'
  const totalMinutes = Math.floor(remainingMs / 60_000)
  const days = Math.floor(totalMinutes / (60 * 24))
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60)
  const minutes = totalMinutes % 60
  return `Season ends in ${days}d ${hours}h ${minutes}m`
}

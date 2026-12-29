import { loadWorkerUrl } from './backendPublisher'
import type { Member } from './types'

export function prospectInitials(member: Pick<Member, 'discordName' | 'name'>): string {
  const source = (member.discordName || member.name || '?').trim()
  const parts = source.split(/\s+/).filter(Boolean)
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase()
  return source.slice(0, 2).toUpperCase()
}

export async function resolveDiscordAvatar(member: Pick<Member, 'discordAvatarUrl' | 'discordUserId'>): Promise<string> {
  if (member.discordAvatarUrl) return member.discordAvatarUrl
  const userId = member.discordUserId?.trim()
  if (!userId) return ''
  try {
    const workerUrl = await loadWorkerUrl()
    if (!workerUrl) return ''
    const response = await fetch(`${workerUrl.replace(/\/$/, '')}/api/discord-avatar/${encodeURIComponent(userId)}`)
    if (!response.ok) return ''
    const body = (await response.json()) as { avatarUrl?: string }
    return body.avatarUrl?.trim() || ''
  } catch {
    return ''
  }
}

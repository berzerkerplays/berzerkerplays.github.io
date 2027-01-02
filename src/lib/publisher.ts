import type { DiscordRunStatus } from './github'

export interface PublishRequest {
  trackerJson: string
  extraFiles?: Array<{ path: string; contents: string; message: string }>
  updatedBy: string
}

export interface DiscordPostRequest {
  channel: 'update' | 'academy' | 'history'
  messageType: string
  message: string
  updatedBy: string
}

export interface Publisher {
  readonly kind: 'github-token' | 'backend'
  publish(request: PublishRequest): Promise<string>
  postDiscord(request: DiscordPostRequest): Promise<void>
  pollDiscord(onStatus: (status: DiscordRunStatus, url?: string) => void): Promise<DiscordRunStatus>
}

export const DISCORD_CONTENT_LIMIT = 2000

export function updatedByStamp(updatedBy: string): string {
  const who = updatedBy.trim() || 'officer'
  return `\n\n*Updated by ${who}*`
}

export function stripUpdatedBy(message: string): string {
  return message
    .replace(/\n+\*?Updated by .+\*?\s*$/i, '')
    .replace(/\n+_Updated by .+_\s*$/i, '')
    .trimEnd()
}

export function stampUpdatedBy(message: string, updatedBy: string): string {
  return `${stripUpdatedBy(message)}${updatedByStamp(updatedBy)}`
}

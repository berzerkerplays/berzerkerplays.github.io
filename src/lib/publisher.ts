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

export function stampUpdatedBy(message: string, updatedBy: string): string {
  const who = updatedBy.trim() || 'officer'
  const body = message.replace(/\n+\*?Updated by .+\*?\s*$/i, '').trimEnd()
  return `${body}\n\n*Updated by ${who}*`
}

export function splitDiscordMessages(message: string, limit = 1800): string[] {
  if (message.length <= limit) return [message]
  const chunks: string[] = []
  let current = ''
  for (const line of message.split('\n')) {
    const next = current ? `${current}\n${line}` : line
    if (next.length <= limit) {
      current = next
      continue
    }
    if (current) chunks.push(current)
    current = line.length <= limit ? line : line.slice(0, limit)
  }
  if (current) chunks.push(current)
  return chunks
}

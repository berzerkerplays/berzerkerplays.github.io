import type { DiscordRunStatus } from './github'

export interface PublishRequest {
  trackerJson: string
  extraFiles?: Array<{ path: string; contents: string; message: string }>
  updatedBy: string
}

export interface DiscordPostRequest {
  channel: 'update' | 'history'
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
  return `${message}\n\n_Updated by ${who}_`
}

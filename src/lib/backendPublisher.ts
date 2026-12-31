import type { DiscordRunStatus } from './github'
import { splitDiscordMessages, stampUpdatedBy, type DiscordPostRequest, type Publisher, type PublishRequest } from './publisher'

export function createBackendPublisher(workerUrl: string): Publisher {
  const base = workerUrl.replace(/\/$/, '')
  return {
    kind: 'backend',
    async publish(request: PublishRequest) {
      const response = await fetch(`${base}/api/publish`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          trackerJson: request.trackerJson,
          extraFiles: request.extraFiles,
          message: `Published by ${request.updatedBy}`,
        }),
      })
      const body = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(body.error || 'Publish failed')
      return body.url || 'published'
    },
    async postDiscord(request: DiscordPostRequest) {
      const stamped = stampUpdatedBy(request.message, request.updatedBy)
      for (const chunk of splitDiscordMessages(stamped)) {
        const response = await fetch(`${base}/api/discord-post`, {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            channel: request.channel,
            messageType: request.messageType,
            message: chunk,
          }),
        })
        const body = await response.json().catch(() => ({}))
        if (!response.ok) throw new Error(body.error || 'Discord post failed')
      }
    },
    async pollDiscord(onStatus: (status: DiscordRunStatus, url?: string) => void) {
      onStatus('posted')
      return 'posted'
    },
  }
}

export interface OfficerSession {
  signedIn: boolean
  officer?: { id: string; username: string; globalName: string; avatar: string | null }
}

export async function loadWorkerUrl(): Promise<string> {
  const response = await fetch(`/data/auth.json?t=${Date.now()}`, { cache: 'no-store' })
  if (!response.ok) return ''
  const data = (await response.json()) as { workerUrl?: string }
  return data.workerUrl?.trim() || ''
}

export async function fetchOfficerSession(workerUrl: string): Promise<OfficerSession> {
  if (!workerUrl) return { signedIn: false }
  const response = await fetch(`${workerUrl.replace(/\/$/, '')}/auth/me`, { credentials: 'include' })
  if (!response.ok) return { signedIn: false }
  return response.json()
}

export function officerAvatarUrl(officer: { id: string; avatar: string | null }): string {
  if (!officer.avatar) return ''
  return `https://cdn.discordapp.com/avatars/${officer.id}/${officer.avatar}.png`
}

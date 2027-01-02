import {
  pollDiscordRun,
  publishRepoFile,
  publishTrackerJson,
  dispatchDiscordWorkflow,
  type DiscordRunStatus,
} from './github'
import type { DiscordPostRequest, Publisher, PublishRequest } from './publisher'

export function createGithubTokenPublisher(token: string): Publisher {
  return {
    kind: 'github-token',
    async publish(request: PublishRequest) {
      const url = await publishTrackerJson(token, request.trackerJson)
      for (const file of request.extraFiles ?? []) {
        await publishRepoFile(token, file.path, file.contents, `${file.message} (updatedBy: ${request.updatedBy})`)
      }
      return url
    },
    async postDiscord(request: DiscordPostRequest) {
      await dispatchDiscordWorkflow(token, request.channel, request.message, request.messageType, request.updatedBy)
    },
    async pollDiscord(onStatus: (status: DiscordRunStatus, url?: string) => void) {
      return pollDiscordRun(token, onStatus)
    },
  }
}

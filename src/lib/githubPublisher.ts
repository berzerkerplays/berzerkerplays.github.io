import {
  pollDiscordRun,
  publishRepoFile,
  publishTrackerJson,
  dispatchDiscordWorkflow,
  type DiscordRunStatus,
} from './github'
import { splitDiscordMessages, type DiscordPostRequest, type Publisher, type PublishRequest } from './publisher'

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
      for (const chunk of splitDiscordMessages(request.message)) {
        await dispatchDiscordWorkflow(token, request.channel, chunk, request.messageType, request.updatedBy)
      }
    },
    async pollDiscord(onStatus: (status: DiscordRunStatus, url?: string) => void) {
      return pollDiscordRun(token, onStatus)
    },
  }
}

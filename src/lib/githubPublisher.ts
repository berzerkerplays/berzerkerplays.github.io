import {
  pollDiscordRun,
  publishRepoFile,
  publishTrackerJson,
  dispatchDiscordWorkflow,
  type DiscordRunStatus,
} from './github'
import { splitDiscordMessages, stampUpdatedBy, type DiscordPostRequest, type Publisher, type PublishRequest } from './publisher'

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
      const stamped = stampUpdatedBy(request.message, request.updatedBy)
      for (const chunk of splitDiscordMessages(stamped)) {
        await dispatchDiscordWorkflow(token, request.channel, chunk, request.messageType)
      }
    },
    async pollDiscord(onStatus: (status: DiscordRunStatus, url?: string) => void) {
      return pollDiscordRun(token, onStatus)
    },
  }
}

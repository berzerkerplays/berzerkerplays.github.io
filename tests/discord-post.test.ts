import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { computeRoster, resolveDiscordId, seasonClock } from '../src/lib/calculations'
import { buildRosterUpdateMessage } from '../src/lib/discordMessages'
import { DISCORD_CONTENT_LIMIT, stampUpdatedBy } from '../src/lib/publisher'
import type { TrackerData } from '../src/lib/types'
import { buildDiscordPostContent } from '../worker/src/discordPost.js'

describe('Discord roster update post', () => {
  it('keeps every owing member ping in one message with Updated by at the end', () => {
    const tracker = JSON.parse(readFileSync('public/data/tracker.json', 'utf8')) as TrackerData
    const now = new Date('2027-01-02T12:00:00Z')
    const body = buildRosterUpdateMessage(tracker, 'champions', now)
    const posted = stampUpdatedBy(body, '[BERZ] BERZERKER')
    const workerPosted = buildDiscordPostContent(body, '[BERZ] BERZERKER')
    const clock = seasonClock(tracker.season, now)
    const owing = computeRoster(tracker.rosters.champions, tracker.season, clock).filter((member) => member.thoriumOwed > 0)

    expect(owing.length).toBeGreaterThan(20)
    expect(posted).toBe(workerPosted)
    expect(posted.length).toBeLessThanOrEqual(DISCORD_CONTENT_LIMIT)
    expect(posted.match(/Updated by/g)).toHaveLength(1)
    expect(posted.endsWith('*Updated by [BERZ] BERZERKER*')).toBe(true)
    expect(posted).not.toMatch(/Updated by[\s\S]+<@\d+>/)
    expect(body).toContain('**Owes Thorium:**')
    expect(body).toContain(`<${tracker.siteUrl}>`)
    expect(body).toContain(`<${tracker.webshopUrl}>`)

    for (const member of owing) {
      const id = resolveDiscordId(member, tracker.discordUserMap)
      expect(id).toMatch(/^\d+$/)
      expect(posted).toContain(`<@${id}> - `)
      expect(posted.split(`<@${id}>`).length - 1).toBe(1)
    }
  })

  it('still fits one message when every Champions member owes Thorium', () => {
    const tracker = JSON.parse(readFileSync('public/data/tracker.json', 'utf8')) as TrackerData
    const crowded = structuredClone(tracker)
    for (const member of crowded.rosters.champions) {
      member.thoriumContributed = 0
      member.inGameThorium = 0
      member.thoriumCarryOver = 0
      member.thoriumAdjustment = 0
    }
    const posted = stampUpdatedBy(
      buildRosterUpdateMessage(crowded, 'champions', new Date('2027-01-02T12:00:00Z')),
      '[BERZ] BERZERKER',
    )
    expect(posted.length).toBeLessThanOrEqual(DISCORD_CONTENT_LIMIT)
    expect(posted.match(/<@\d+>/g)?.length).toBe(crowded.rosters.champions.length)
    expect(posted.match(/Updated by/g)).toHaveLength(1)
  })
})

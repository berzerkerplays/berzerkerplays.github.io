import { describe, expect, it } from 'vitest'
import { formatBirthday } from '../src/lib/birthdays'
import { CARD_HEIGHT, CARD_IMAGE_MAX_RATIO, CARD_RATIO_HEIGHT, CARD_RATIO_WIDTH, CARD_WIDTH, cardBirthdayText, cardDiscordLine, cardDiscordName, cardIngameName, cardJoinedLine, cardPilotLine, cardPilotPlaceholder, cardStreakBadge, cardTagName, formatCardJoinDate } from '../src/lib/cardLayout'
import { findTitle, PLAYER_TITLES } from '../src/lib/titles'

describe('player card layout labels', () => {
  it('uses the tagged in-game name, Discord name, and season streak badge', () => {
    expect(cardDiscordName({ discordName: 'berzerkerplayswr', name: 'berzerkerplaysbr' })).toBe('berzerkerplayswr')
    expect(cardDiscordLine({ discordName: 'berzerkerplayswr', name: 'berzerkerplaysbr', rank: 'Main' })).toBe('berzerkerplayswr · Main')
    expect(cardPilotLine({ pilotId: '1PNBLE' })).toBe('1PNBLE')
    expect(cardPilotPlaceholder({ pilotId: 'g348xd' })).toBe('G348XD')
    expect(cardPilotPlaceholder({ cardPhoto: '/img/cards/1PNBLE.webp', pilotId: '1PNBLE' })).toBe('')
    expect(cardPilotPlaceholder({ pilotId: '' })).toBe('')
    expect(cardIngameName({ name: 'berzerkerplaysbr' })).toBe('BERZERKERPLAYSBR')
    expect(cardTagName({ name: 'berzerkerplaysbr' })).toBe('[BERZ] BERZERKERPLAYSBR')
    expect(formatBirthday({ month: 7, day: 7 })).toBe('Jul 7')
    expect(cardBirthdayText({ month: 7, day: 7 })).toBe('Jul 7')
    expect(cardBirthdayText(undefined)).toBe('none')
    expect(cardStreakBadge(1)).toBe('🔥 1 SEASON STREAK')
    expect(formatCardJoinDate('2025-09-16')).toBe('16/SEP/2025')
    expect(formatCardJoinDate('2024-05-24')).toBe('24/MAY/2024')
    expect(formatCardJoinDate('2026-01-03')).toBe('03/JAN/2026')
    expect(cardJoinedLine({ joinDate: '2025-09-16' })).toBe('16/SEP/2025')
    expect(formatCardJoinDate(undefined)).toBe('none')
    expect(CARD_RATIO_WIDTH / CARD_RATIO_HEIGHT).toBe(5 / 7)
    expect(CARD_WIDTH / CARD_HEIGHT).toBe(5 / 7)
    expect(CARD_WIDTH).toBe(630)
    expect(CARD_HEIGHT).toBe(882)
    expect(CARD_IMAGE_MAX_RATIO).toBe(0.4)
    expect(Math.floor(CARD_HEIGHT * CARD_IMAGE_MAX_RATIO) / CARD_HEIGHT).toBeLessThanOrEqual(0.4)
    expect(PLAYER_TITLES.length).toBeGreaterThan(20)
    expect(findTitle('mentor')?.name).toBe('MENTOR')
    expect(findTitle('mentor')?.icon).toBe('/img/titles/mentor.webp')
    expect(findTitle('detective')?.icon).toBe('/img/titles/detective.webp')
    expect(findTitle('detective')?.description).toBe('Exclusive title. The wiki estimates about 400 exist.')
  })
})

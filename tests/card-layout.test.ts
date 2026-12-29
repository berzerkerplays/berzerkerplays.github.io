import { describe, expect, it } from 'vitest'
import { formatBirthday } from '../src/lib/birthdays'
import { cardBirthdayText, cardDiscordLine, cardDiscordName, cardIngameName, cardPilotLine, cardPilotPlaceholder, cardStreakBadge, cardTagName } from '../src/lib/cardLayout'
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
    expect(PLAYER_TITLES.length).toBeGreaterThan(20)
    expect(findTitle('mentor')?.name).toBe('MENTOR')
    expect(findTitle('mentor')?.icon).toBe('/img/titles/mentor.webp')
    expect(findTitle('detective')?.icon).toBe('/img/titles/detective.webp')
    expect(findTitle('detective')?.description).toBe('Exclusive title. The wiki estimates about 400 exist.')
  })
})

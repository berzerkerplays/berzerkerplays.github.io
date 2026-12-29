import { describe, expect, it } from 'vitest'
import { formatBirthday } from '../src/lib/birthdays'
import { cardBirthdayText, cardHeaderName, cardIngameName, cardNumber, cardStreakLine } from '../src/lib/cardLayout'

describe('player card layout labels', () => {
  it('uses uppercase names, 2-digit roster numbers, and month/day birthdays', () => {
    expect(cardHeaderName({ discordName: 'berzerkerplayswr', name: 'berzerkerplaysbr' })).toBe('BERZERKERPLAYSWR')
    expect(cardIngameName({ name: 'berzerkerplaysbr' })).toBe('BERZERKERPLAYSBR')
    expect(cardNumber(2)).toBe('02')
    expect(cardNumber(14)).toBe('14')
    expect(formatBirthday({ month: 7, day: 7 })).toBe('Jul 7')
    expect(cardBirthdayText({ month: 7, day: 7 })).toBe('Jul 7')
    expect(cardBirthdayText(undefined)).toBe('none')
    expect(cardStreakLine(1)).toBe('STREAK: 🔥 1 season hitting the thorium minimum')
  })
})

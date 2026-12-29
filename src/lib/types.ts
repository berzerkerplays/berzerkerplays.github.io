export type RosterKey = 'champions' | 'academy'

export type Tone = 'green' | 'yellow' | 'orange' | 'red' | 'neutral'

export type SortKey = 'order' | 'trophies' | 'thorium' | 'owed' | 'days'

export type FilterKey = 'all' | 'onTrack' | 'low'

export interface SeasonSettings {
  seasonStart: string
  trophiesPerDay: number
  thoriumPerDay: number
  seasonTrophyTarget: number
  seasonThoriumTarget: number
}

export interface Member {
  id: string
  name: string
  pilotId: string
  discordName: string
  discordUserId: string
  joinDate: string
  trophies: number
  thoriumContributed: number
  thoriumAdjustment?: number
  inGameThorium?: number
  notes: string
}

export interface TrackerData {
  clanName: string
  clanTag: string
  game: string
  siteUrl: string
  webshopUrl: string
  updatedAt: string
  season: SeasonSettings
  discordUserMap: Record<string, string>
  rosters: {
    champions: Member[]
    academy: Member[]
  }
}

export interface ComputedMember extends Member {
  order: number
  daysInClan: number
  tenureBadge: string
  seasonDays: number
  thoriumOwed: number
  rowTrophyTarget: number
  rowThoriumTarget: number
  trophyTone: Tone
  thoriumTone: Tone
  onTrack: boolean
  lowContributor: boolean
}

export interface SeasonClock {
  todayIso: string
  seasonDaysPassed: number
  totalSeasonDays: number
  seasonDaysLeft: number
  todayTrophyTarget: number
  todayThoriumTarget: number
}

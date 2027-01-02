export type RosterKey = 'champions' | 'academy'

export type Tone = 'green' | 'yellow' | 'orange' | 'red' | 'neutral'

export type SortKey = 'order' | 'trophies' | 'thorium' | 'owed' | 'days'

export type FilterKey = 'all' | 'owes' | 'over'

export type MemberStatus = 'Active' | 'Vacation' | 'Excused' | 'Probation' | 'Pending invite'

export interface SeasonSettings {
  seasonStart: string
  seasonEnd: string
  trophiesPerDay: number
  thoriumPerDay: number
  seasonTrophyTarget: number
  seasonThoriumTarget: number
}

export interface Birthday {
  month: number
  day: number
  unconfirmed?: boolean
  note?: string
}

export interface BirthdayOnly extends Birthday {
  name: string
  honorable?: boolean
}

export type CalendarEventType = 'meeting' | 'officer' | 'livestream' | 'birthday' | 'season' | 'other'

export interface CalendarEvent {
  id: string
  title: string
  type: CalendarEventType
  repeat: 'once' | 'weekly'
  date?: string
  weekdays?: number[]
  time: string
  timeZone?: string
}

export interface CalendarData {
  events: CalendarEvent[]
}

export interface Member {
  id: string
  name: string
  aliases?: string[]
  ingameName?: string
  altOf?: string
  pilotId: string
  discordName: string
  discordDisplayName?: string
  discordUserId: string
  discordAvatarUrl?: string
  cardPhoto?: string
  title?: string
  pendingDiscord?: boolean
  joinDate: string
  trophies: number
  thoriumContributed: number
  thoriumAdjustment?: number
  thoriumCarryOver?: number
  naughtyManual?: boolean
  inGameThorium?: number
  notes: string
  birthday?: Birthday
  status?: MemberStatus
  statusStart?: string
  statusEnd?: string
  statusReason?: string
  rank?: string
  consecutiveGreenSeasons?: number
  voteYes?: number
  voteNo?: number
  prospectStatus?: 'Voting' | 'Approved'
}

export type PrestigeTier = 'done' | 'bronze' | 'silver' | 'gold' | 'diamond'

export interface PrestigeTiers {
  done: number
  bronze: number
  silver: number
  gold: number
  diamond: number
}

export interface SeasonArchiveMember {
  id: string
  name: string
  pilotId: string
  trophies: number
  thoriumContributed: number
  thoriumOwed: number
  rank?: string
  completedThoriumGoal: boolean
  discordName?: string
  ingameName?: string
  title?: string
  joinDate?: string
  daysInClan?: number
  tenureBadge?: string
  notes?: string
  order?: number
  thoriumGoal?: number
  thoriumShare?: number
  thoriumProrated?: boolean
  thoriumCarryOver?: number
  trophyTone?: Tone
  thoriumTone?: Tone
}

export interface SeasonArchive {
  seasonId: string
  seasonStart: string
  seasonEnd?: string
  archivedAt: string
  seasonThoriumTarget?: number
  seasonTrophyTarget?: number
  topTrophies: SeasonArchiveMember[]
  topThorium: SeasonArchiveMember[]
  topGivers: SeasonArchiveMember[]
  mvps: SeasonArchiveMember[]
  completedThoriumGoal: SeasonArchiveMember[]
  standings: SeasonArchiveMember[]
  lineup?: SeasonArchiveMember[]
}

export interface SeasonIndex {
  seasons: Array<{ seasonId: string; seasonStart: string; archivedAt: string }>
}

export type LeaveReason = 'left' | 'kicked' | 'moved to Academy'

export interface FormerMember extends Member {
  leaveDate: string
  leaveReason: LeaveReason
  previousRoster: RosterKey
}

export interface ChangeLogEntry {
  at: string
  updatedBy: string
  action: string
  detail: string
}

export interface TrackerData {
  clanName: string
  clanTag: string
  game: string
  siteUrl: string
  webshopUrl: string
  youtubeUrl?: string
  creatorPilotId?: string
  discordInvite?: string
  clanRules?: string
  seasonId?: string
  prestigeTiers?: PrestigeTiers
  updatedAt: string
  season: SeasonSettings
  discordUserMap: Record<string, string>
  birthdaysOnly?: BirthdayOnly[]
  calendar?: CalendarData
  formerMembers?: FormerMember[]
  pendingInvites?: Member[]
  changeLog?: ChangeLogEntry[]
  updatedBy?: string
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
  thoriumSeasonDays: number
  thoriumShare: number
  thoriumGoal: number
  thoriumProrated: boolean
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

export interface ParsedOcrRow {
  name: string
  trophies: number | null
  thorium: number | null
  raw: string
  confidence: number
  title?: string
}

export interface OcrWord {
  text: string
  confidence: number
  x: number
  y: number
}

export interface MatchCandidate {
  roster: RosterKey
  memberId: string
  name: string
  score: number
  reason: 'pilotId' | 'exact' | 'alias' | 'fuzzy'
}

export interface UpdateEntry {
  pilotId?: string
  name: string
  trophies?: number
  inGameThorium?: number
  thorium?: number
  thoriumAdjustment?: number
  discordName?: string
  discordDisplayName?: string
  discordUserId?: string
  pendingDiscord?: boolean
  joinDate?: string
  notes?: string
  tab?: RosterKey | 'champions' | 'academy' | 'CHAMPIONS' | 'CHOZEN ACADEMY'
  birthday?: Birthday | null
  aliases?: string[]
  ingameName?: string
  altOf?: string | null
  status?: MemberStatus
  statusStart?: string
  statusEnd?: string
  statusReason?: string
  rank?: string
}

export interface TrackerUpdate {
  entries?: UpdateEntry[]
  order?: string[]
  addMembers?: UpdateEntry[]
  removeMembers?: Array<string | { pilotId?: string; name?: string; leaveReason?: LeaveReason; leaveDate?: string }>
  birthdaysOnly?: BirthdayOnly[]
}

export interface ApplyDiffRow {
  action: 'update' | 'add' | 'remove' | 'unmatched' | 'reorder' | 'birthday'
  roster?: RosterKey
  name: string
  detail: string
}

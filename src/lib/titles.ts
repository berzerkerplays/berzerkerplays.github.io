import catalog from '../data/titles.json'

export interface PlayerTitle {
  id: string
  name: string
  icon: string
  description: string
}

export const PLAYER_TITLES = catalog.titles as PlayerTitle[]

export function findTitle(id: string | undefined): PlayerTitle | undefined {
  if (!id) return undefined
  return PLAYER_TITLES.find((title) => title.id === id)
}

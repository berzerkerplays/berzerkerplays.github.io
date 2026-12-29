const PIN_KEY = 'berz-gang-pinned-member'

export function readPinnedMemberId(): string {
  return localStorage.getItem(PIN_KEY) ?? ''
}

export function writePinnedMemberId(id: string) {
  if (id) localStorage.setItem(PIN_KEY, id)
  else localStorage.removeItem(PIN_KEY)
}

const OWNER = 'berzerkerplays'
const REPO = 'berzerkerplays.github.io'
const PATH = 'public/data/tracker.json'

export async function fetchPublishedTrackerJson(): Promise<string> {
  const response = await fetch(
    `https://raw.githubusercontent.com/${OWNER}/${REPO}/main/${PATH}?t=${Date.now()}`,
    { cache: 'no-store' },
  )
  if (!response.ok) throw new Error('Could not load the saved tracker')
  return response.text()
}

export async function fetchPreviousTrackerJson(): Promise<string> {
  const response = await fetch(
    `https://api.github.com/repos/${OWNER}/${REPO}/commits?path=${PATH}&sha=main&per_page=2`,
    { headers: { Accept: 'application/vnd.github+json' } },
  )
  if (!response.ok) throw new Error('Could not look up the previous tracker version')
  const commits = (await response.json()) as Array<{ sha: string }>
  if (commits.length < 2) throw new Error('There is no earlier tracker version to undo')
  const previous = await fetch(
    `https://raw.githubusercontent.com/${OWNER}/${REPO}/${commits[1].sha}/${PATH}?t=${Date.now()}`,
    { cache: 'no-store' },
  )
  if (!previous.ok) throw new Error('Could not load the previous tracker version')
  return previous.text()
}

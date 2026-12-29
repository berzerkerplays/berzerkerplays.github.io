const OWNER = 'berzerkerplays'
const REPO = 'berzerkerplays.github.io'
const FILE_PATH = 'public/data/tracker.json'
const BRANCH = 'main'

export const TOKEN_STORAGE_KEY = 'berz-gang-github-token'
export const DRAFT_STORAGE_KEY = 'berz-gang-tracker-draft'

interface GithubContentResponse {
  sha: string
  content?: string
  encoding?: string
}

function utf8ToBase64(text: string): string {
  const bytes = new TextEncoder().encode(text)
  let binary = ''
  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte)
  })
  return btoa(binary)
}

async function githubFetch(token: string, path: string, init?: RequestInit) {
  const response = await fetch(`https://api.github.com${path}`, {
    ...init,
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${token}`,
      'X-GitHub-Api-Version': '2022-11-28',
      ...(init?.headers ?? {}),
    },
  })
  const body = await response.json().catch(() => ({}))
  if (!response.ok) {
    const message = typeof body?.message === 'string' ? body.message : `GitHub API ${response.status}`
    throw new Error(message)
  }
  return body
}

export async function publishTrackerJson(token: string, jsonText: string): Promise<string> {
  const current = (await githubFetch(
    token,
    `/repos/${OWNER}/${REPO}/contents/${FILE_PATH}?ref=${BRANCH}`,
  )) as GithubContentResponse

  const result = (await githubFetch(token, `/repos/${OWNER}/${REPO}/contents/${FILE_PATH}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      message: 'Update clan tracker data',
      content: utf8ToBase64(jsonText),
      sha: current.sha,
      branch: BRANCH,
    }),
  })) as { commit?: { html_url?: string } }

  return result.commit?.html_url ?? `https://github.com/${OWNER}/${REPO}`
}

export async function validateGithubToken(token: string): Promise<void> {
  await githubFetch(token, `/repos/${OWNER}/${REPO}`)
}

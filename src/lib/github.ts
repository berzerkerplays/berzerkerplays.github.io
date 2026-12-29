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

export async function publishRepoFile(token: string, path: string, jsonText: string, message: string): Promise<string> {
  let sha: string | undefined
  try {
    const current = (await githubFetch(
      token,
      `/repos/${OWNER}/${REPO}/contents/${path}?ref=${BRANCH}`,
    )) as GithubContentResponse
    sha = current.sha
  } catch {
    sha = undefined
  }

  const result = (await githubFetch(token, `/repos/${OWNER}/${REPO}/contents/${path}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      message,
      content: utf8ToBase64(jsonText),
      sha,
      branch: BRANCH,
    }),
  })) as { commit?: { html_url?: string } }

  return result.commit?.html_url ?? `https://github.com/${OWNER}/${REPO}`
}

export async function publishTrackerJson(token: string, jsonText: string): Promise<string> {
  return publishRepoFile(token, FILE_PATH, jsonText, 'Update clan tracker data')
}

export async function dispatchDiscordWorkflow(
  token: string,
  channel: 'update' | 'history',
  message: string,
): Promise<void> {
  await githubFetch(token, `/repos/${OWNER}/${REPO}/actions/workflows/discord-post.yml/dispatches`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      ref: BRANCH,
      inputs: { channel, message },
    }),
  })
}

export async function validateGithubToken(token: string): Promise<void> {
  await githubFetch(token, `/repos/${OWNER}/${REPO}`)
}

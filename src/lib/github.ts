const OWNER = 'berzerkerplays'
const REPO = 'berzerkerplays.github.io'
const FILE_PATH = 'public/data/tracker.json'
const BRANCH = 'main'

export const TOKEN_STORAGE_KEY = 'berz-gang-github-token'
export const DRAFT_STORAGE_KEY = 'berz-gang-tracker-draft'

export function loadGithubToken(): string {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY)?.trim() || ''
  } catch {
    return ''
  }
}

export function saveGithubToken(token: string): void {
  localStorage.setItem(TOKEN_STORAGE_KEY, token.trim())
}

export function clearGithubToken(): void {
  localStorage.removeItem(TOKEN_STORAGE_KEY)
}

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

export type DiscordRunStatus = 'queued' | 'running' | 'posted' | 'failed'

export async function dispatchDiscordWorkflow(
  token: string,
  channel: 'update' | 'academy' | 'history',
  message: string,
  messageType = 'roster',
  updatedBy = 'officer',
): Promise<void> {
  await githubFetch(token, `/repos/${OWNER}/${REPO}/actions/workflows/discord-post.yml/dispatches`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      ref: BRANCH,
      inputs: { channel, message, messageType, updatedBy },
    }),
  })
}

export async function latestDiscordRun(token: string): Promise<{ id: number; status: DiscordRunStatus; url: string }> {
  const result = (await githubFetch(
    token,
    `/repos/${OWNER}/${REPO}/actions/workflows/discord-post.yml/runs?per_page=1`,
  )) as { workflow_runs?: Array<{ id: number; status: string; conclusion: string | null; html_url: string }> }
  const run = result.workflow_runs?.[0]
  if (!run) throw new Error('No Discord workflow run found yet')
  if (run.status === 'queued' || run.status === 'pending' || run.status === 'waiting') {
    return { id: run.id, status: 'queued', url: run.html_url }
  }
  if (run.status !== 'completed') return { id: run.id, status: 'running', url: run.html_url }
  return { id: run.id, status: run.conclusion === 'success' ? 'posted' : 'failed', url: run.html_url }
}

export async function pollDiscordRun(
  token: string,
  onStatus: (status: DiscordRunStatus, url?: string) => void,
): Promise<DiscordRunStatus> {
  for (let attempt = 0; attempt < 30; attempt += 1) {
    const run = await latestDiscordRun(token)
    onStatus(run.status, run.url)
    if (run.status === 'posted' || run.status === 'failed') return run.status
    await new Promise((resolve) => setTimeout(resolve, 2000))
  }
  onStatus('failed')
  return 'failed'
}

export async function validateGithubToken(token: string): Promise<void> {
  const trimmed = token.trim()
  if (!trimmed) throw new Error('Paste the GitHub token first.')
  await githubFetch(trimmed, `/repos/${OWNER}/${REPO}`)
  await githubFetch(trimmed, `/repos/${OWNER}/${REPO}/contents/${FILE_PATH}?ref=${BRANCH}`)
}

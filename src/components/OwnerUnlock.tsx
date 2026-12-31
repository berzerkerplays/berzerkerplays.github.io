import { useState } from 'react'
import { clearGithubToken, saveGithubToken, validateGithubToken } from '../lib/github'

interface Props {
  workerUrl: string
  hasToken: boolean
  onUnlocked: (token: string) => void
  onCleared: () => void
  onStatus: (message: string) => void
}

export function OwnerUnlock({ workerUrl, hasToken, onUnlocked, onCleared, onStatus }: Props) {
  const [token, setToken] = useState('')
  const [busy, setBusy] = useState(false)

  async function unlock() {
    setBusy(true)
    onStatus('')
    try {
      await validateGithubToken(token)
      saveGithubToken(token)
      onUnlocked(token.trim())
      setToken('')
    } catch (error) {
      onStatus(error instanceof Error ? error.message : 'Could not check that token.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="owner-unlock">
      <p className="text-lg text-slate-100">
        Officers can sign in with Discord. The clan owner can also unlock editing with a GitHub token kept only in this browser.
      </p>
      {workerUrl ? (
        <a className="btn btn-gold btn-big owner-unlock-discord" href={`${workerUrl.replace(/\/$/, '')}/auth/login`}>
          Sign in with Discord
        </a>
      ) : (
        <p className="text-sm text-slate-400">Discord sign-in is not configured on this copy of the site.</p>
      )}
      <label className="owner-unlock-label">
        GitHub token
        <input
          className="owner-unlock-input"
          type="password"
          autoComplete="off"
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          placeholder="github_pat_..."
          value={token}
          onChange={(event) => setToken(event.target.value)}
        />
      </label>
      <p className="text-sm text-slate-400">
        Create a fine-grained token for this repo only, with Contents set to Read and write. The token stays in this phone or computer and is never published.
      </p>
      <div className="owner-unlock-actions">
        <button className="btn btn-cyan btn-big" type="button" disabled={busy} onClick={() => void unlock()}>
          {busy ? 'Checking…' : 'Unlock editing'}
        </button>
        {hasToken ? (
          <button
            className="btn btn-ghost btn-big"
            type="button"
            onClick={() => {
              clearGithubToken()
              onCleared()
            }}
          >
            Forget token
          </button>
        ) : null}
      </div>
    </div>
  )
}

export const DISCORD_CONTENT_LIMIT = 2000

export function stripUpdatedBy(message) {
  return String(message || '')
    .replace(/\n+\*?Updated by .+\*?\s*$/i, '')
    .replace(/\n+_Updated by .+_\s*$/i, '')
    .trimEnd()
}

export function buildDiscordPostContent(message, updatedBy) {
  const who = String(updatedBy || '').trim() || 'officer'
  const stamp = `\n\n*Updated by ${who}*`
  const content = `${stripUpdatedBy(message)}${stamp}`
  if (content.length > DISCORD_CONTENT_LIMIT) {
    throw new Error(`Discord message is ${content.length} characters; limit is ${DISCORD_CONTENT_LIMIT}`)
  }
  return content
}

export async function postDiscordWebhook(webhook, content) {
  const posted = await fetch(webhook, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ content }),
  })
  if (!posted.ok) {
    const error = new Error(`Discord webhook failed (${posted.status})`)
    error.status = posted.status
    throw error
  }
  return posted.status
}

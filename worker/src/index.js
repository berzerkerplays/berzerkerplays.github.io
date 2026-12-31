const COOKIE = 'chozen_officer_session'

function corsHeaders(origin, allowed) {
  const ok = origin === allowed
  return {
    'Access-Control-Allow-Origin': ok ? origin : allowed,
    'Access-Control-Allow-Credentials': 'true',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
    Vary: 'Origin',
  }
}

function json(data, status, origin, allowed) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json', ...corsHeaders(origin, allowed) },
  })
}

function b64url(bytes) {
  let text = ''
  bytes.forEach((byte) => {
    text += String.fromCharCode(byte)
  })
  return btoa(text).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '')
}

async function hmac(secret, value) {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  )
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(value))
  return b64url(new Uint8Array(sig))
}

async function signSession(secret, payload) {
  const body = b64url(new TextEncoder().encode(JSON.stringify(payload)))
  const sig = await hmac(secret, body)
  return `${body}.${sig}`
}

async function readSession(secret, token) {
  if (!token || !token.includes('.')) return null
  const [body, sig] = token.split('.')
  const expected = await hmac(secret, body)
  if (expected !== sig) return null
  const jsonText = new TextDecoder().decode(
    Uint8Array.from(atob(body.replaceAll('-', '+').replaceAll('_', '/')), (c) => c.charCodeAt(0)),
  )
  const payload = JSON.parse(jsonText)
  if (!payload.exp || payload.exp < Date.now()) return null
  return payload
}

function cookieHeader(value, maxAge) {
  return `${COOKIE}=${value}; Path=/; HttpOnly; Secure; SameSite=None; Max-Age=${maxAge}`
}

function getCookie(request) {
  const raw = request.headers.get('Cookie') || ''
  const match = raw.split(';').map((part) => part.trim()).find((part) => part.startsWith(`${COOKIE}=`))
  return match ? match.slice(COOKIE.length + 1) : ''
}

function splitList(value) {
  return String(value || '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)
}

async function discordUser(accessToken) {
  const response = await fetch('https://discord.com/api/users/@me', {
    headers: { Authorization: `Bearer ${accessToken}` },
  })
  if (!response.ok) throw new Error('Discord identify failed')
  return response.json()
}

async function discordMember(accessToken, guildId) {
  if (!guildId) return null
  const response = await fetch(`https://discord.com/api/users/@me/guilds/${guildId}/member`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  })
  if (!response.ok) return null
  return response.json()
}

function isOfficer(user, member, env) {
  const allow = splitList(env.OFFICER_USER_IDS)
  if (allow.includes(user.id)) return true
  const roles = splitList(env.OFFICER_ROLE_IDS)
  const memberRoles = member?.roles || []
  return roles.some((role) => memberRoles.includes(role))
}

async function github(env, path, init = {}) {
  const response = await fetch(`https://api.github.com${path}`, {
    ...init,
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${env.GITHUB_TOKEN}`,
      'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': 'chozen-tracker-worker',
      ...(init.headers || {}),
    },
  })
  const body = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(body.message || `GitHub ${response.status}`)
  return body
}

function utf8ToBase64(text) {
  const bytes = new TextEncoder().encode(text)
  let binary = ''
  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte)
  })
  return btoa(binary)
}

async function putFile(env, path, contents, message) {
  let sha
  try {
    const current = await github(env, `/repos/${env.GITHUB_OWNER}/${env.GITHUB_REPO}/contents/${path}?ref=${env.GITHUB_BRANCH}`)
    sha = current.sha
  } catch {
    sha = undefined
  }
  return github(env, `/repos/${env.GITHUB_OWNER}/${env.GITHUB_REPO}/contents/${path}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      message,
      content: utf8ToBase64(contents),
      sha,
      branch: env.GITHUB_BRANCH,
    }),
  })
}

async function requireOfficer(request, env) {
  const session = await readSession(env.SESSION_SECRET, getCookie(request))
  if (!session) throw new Error('Sign in with Discord first')
  return session
}

async function assertOfficerRole(session, env) {
  if (splitList(env.OFFICER_USER_IDS).includes(session.id)) return
  if (!env.DISCORD_BOT_TOKEN || !env.DISCORD_GUILD_ID) return
  const response = await fetch(`https://discord.com/api/guilds/${env.DISCORD_GUILD_ID}/members/${session.id}`, {
    headers: { Authorization: `Bot ${env.DISCORD_BOT_TOKEN}` },
  })
  if (!response.ok) throw new Error('Officer role check failed')
  const member = await response.json()
  if (!isOfficer({ id: session.id }, member, env)) throw new Error('This Discord account is not an officer')
}

function bytesToBase64(bytes) {
  let binary = ''
  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte)
  })
  return btoa(binary)
}

async function putBinaryFile(env, path, bytes, message) {
  let sha
  try {
    const current = await github(env, `/repos/${env.GITHUB_OWNER}/${env.GITHUB_REPO}/contents/${path}?ref=${env.GITHUB_BRANCH}`)
    sha = current.sha
  } catch {
    sha = undefined
  }
  return github(env, `/repos/${env.GITHUB_OWNER}/${env.GITHUB_REPO}/contents/${path}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      message,
      content: bytesToBase64(bytes),
      sha,
      branch: env.GITHUB_BRANCH,
    }),
  })
}

function decodeBase64(text) {
  const binary = atob(text)
  const bytes = new Uint8Array(binary.length)
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index)
  return bytes
}

function imageKind(bytes) {
  if (bytes.length >= 12 && bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 && bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50) {
    return 'webp'
  }
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'jpg'
  return ''
}

function photoMembers(tracker) {
  return [
    ...(tracker.rosters?.champions || []),
    ...(tracker.rosters?.academy || []),
    ...(tracker.pendingInvites || []),
    ...(tracker.formerMembers || []),
  ]
}

function findStoredPhoto(tracker, member) {
  const pilot = String(member.pilotId || '').trim().toUpperCase()
  const discord = String(member.discordUserId || '').trim()
  const members = photoMembers(tracker)
  if (pilot) {
    const byPilot = members.find((entry) => entry.cardPhoto && String(entry.pilotId || '').trim().toUpperCase() === pilot)
    if (byPilot?.cardPhoto) return byPilot.cardPhoto
  }
  if (discord) {
    const byDiscord = members.find((entry) => entry.cardPhoto && String(entry.discordUserId || '').trim() === discord)
    if (byDiscord?.cardPhoto) return byDiscord.cardPhoto
  }
  return ''
}

function preservePublishedPhotos(current, incoming) {
  const apply = (member) => {
    const cardPhoto = findStoredPhoto(current, member)
    if (cardPhoto) member.cardPhoto = cardPhoto
    else delete member.cardPhoto
    return member
  }
  incoming.rosters = incoming.rosters || {}
  incoming.rosters.champions = (incoming.rosters.champions || []).map(apply)
  incoming.rosters.academy = (incoming.rosters.academy || []).map(apply)
  incoming.pendingInvites = (incoming.pendingInvites || []).map(apply)
  incoming.formerMembers = (incoming.formerMembers || []).map(apply)
  return incoming
}

function findMember(tracker, memberId, pilotId) {
  const lists = [tracker.rosters?.champions || [], tracker.rosters?.academy || []]
  for (const list of lists) {
    const member = list.find((entry) => entry.id === memberId || (pilotId && String(entry.pilotId || '').toUpperCase() === pilotId))
    if (member) return member
  }
  return null
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url)
    const origin = request.headers.get('Origin') || ''
    const allowed = env.ALLOWED_ORIGIN || 'https://berzerkerplays.github.io'

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders(origin, allowed) })
    }

    try {
      if (url.pathname === '/auth/login') {
        const redirect = `${url.origin}/auth/callback`
        const discord = new URL('https://discord.com/api/oauth2/authorize')
        discord.searchParams.set('client_id', env.DISCORD_CLIENT_ID)
        discord.searchParams.set('redirect_uri', redirect)
        discord.searchParams.set('response_type', 'code')
        discord.searchParams.set('scope', 'identify guilds.members.read')
        return Response.redirect(discord.toString(), 302)
      }

      if (url.pathname === '/auth/callback') {
        const code = url.searchParams.get('code')
        if (!code) return new Response('Missing Discord code', { status: 400 })
        const body = new URLSearchParams({
          client_id: env.DISCORD_CLIENT_ID,
          client_secret: env.DISCORD_CLIENT_SECRET,
          grant_type: 'authorization_code',
          code,
          redirect_uri: `${url.origin}/auth/callback`,
        })
        const tokenResponse = await fetch('https://discord.com/api/oauth2/token', {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body,
        })
        const tokenJson = await tokenResponse.json()
        if (!tokenResponse.ok) return new Response('Discord token exchange failed', { status: 401 })
        const user = await discordUser(tokenJson.access_token)
        const member = await discordMember(tokenJson.access_token, env.DISCORD_GUILD_ID)
        if (!isOfficer(user, member, env)) return new Response('This Discord account is not an officer', { status: 403 })
        const session = await signSession(env.SESSION_SECRET, {
          id: user.id,
          username: user.username,
          globalName: user.global_name || user.username,
          avatar: user.avatar,
          exp: Date.now() + 1000 * 60 * 60 * 12,
        })
        return new Response(null, {
          status: 302,
          headers: {
            Location: env.SITE_URL || allowed,
            'Set-Cookie': cookieHeader(session, 60 * 60 * 12),
          },
        })
      }

      if (url.pathname === '/auth/me') {
        const session = await readSession(env.SESSION_SECRET, getCookie(request))
        if (!session) return json({ signedIn: false }, 200, origin, allowed)
        return json({ signedIn: true, officer: session }, 200, origin, allowed)
      }

      if (url.pathname === '/auth/logout' && request.method === 'POST') {
        return new Response(JSON.stringify({ ok: true }), {
          status: 200,
          headers: {
            'Content-Type': 'application/json',
            'Set-Cookie': cookieHeader('', 0),
            ...corsHeaders(origin, allowed),
          },
        })
      }

      if (url.pathname === '/api/publish' && request.method === 'POST') {
        if (origin && origin !== allowed) return json({ error: 'Origin not allowed' }, 403, origin, allowed)
        const officer = await requireOfficer(request, env)
        const payload = await request.json()
        const tracker = JSON.parse(payload.trackerJson)
        const currentResponse = await github(env, `/repos/${env.GITHUB_OWNER}/${env.GITHUB_REPO}/contents/public/data/tracker.json?ref=${env.GITHUB_BRANCH}`)
        const currentText = new TextDecoder().decode(Uint8Array.from(atob(String(currentResponse.content || '').replace(/\n/g, '')), (c) => c.charCodeAt(0)))
        preservePublishedPhotos(JSON.parse(currentText), tracker)
        const updatedBy = officer.globalName || officer.username
        tracker.updatedBy = updatedBy
        tracker.updatedAt = new Date().toISOString()
        tracker.changeLog = [
          ...(tracker.changeLog || []),
          {
            at: tracker.updatedAt,
            updatedBy,
            action: 'publish',
            detail: payload.message || 'Published tracker.json',
          },
        ].slice(-100)
        const result = await putFile(
          env,
          'public/data/tracker.json',
          `${JSON.stringify(tracker, null, 2)}\n`,
          `Update clan tracker data (Updated by ${updatedBy})`,
        )
        for (const file of payload.extraFiles || []) {
          if (String(file.path || '').startsWith('public/img/cards/')) {
            return json({ error: 'Card photos can only change with Replace or Remove Photo.' }, 400, origin, allowed)
          }
          await putFile(env, file.path, file.contents, `${file.message} (Updated by ${updatedBy})`)
        }
        return json({ ok: true, url: result.commit?.html_url, updatedBy }, 200, origin, allowed)
      }

      if (url.pathname === '/api/card-photo' && request.method === 'POST') {
        if (origin && origin !== allowed) return json({ error: 'Origin not allowed' }, 403, origin, allowed)
        const officer = await requireOfficer(request, env)
        await assertOfficerRole(officer, env)
        const payload = await request.json()
        const pilotId = String(payload.pilotId || '').trim().toUpperCase()
        const memberId = String(payload.memberId || '').trim()
        if (!/^[A-Z0-9]{6}$/.test(pilotId)) return json({ error: 'Pilot ID must be 6 letters or numbers.' }, 400, origin, allowed)
        const trackerResponse = await github(env, `/repos/${env.GITHUB_OWNER}/${env.GITHUB_REPO}/contents/public/data/tracker.json?ref=${env.GITHUB_BRANCH}`)
        const trackerText = new TextDecoder().decode(Uint8Array.from(atob(String(trackerResponse.content || '').replace(/\n/g, '')), (c) => c.charCodeAt(0)))
        const tracker = JSON.parse(trackerText)
        const member = findMember(tracker, memberId, pilotId)
        if (!member) return json({ error: 'Player not found.' }, 404, origin, allowed)
        const updatedBy = officer.globalName || officer.username
        if (payload.remove) {
          delete member.cardPhoto
        } else {
          const bytes = decodeBase64(String(payload.imageBase64 || ''))
          const kind = imageKind(bytes)
          if (!kind) return json({ error: 'Photo must be a WebP or JPEG image.' }, 400, origin, allowed)
          if (bytes.length > 160_000) return json({ error: 'Photo must stay under 150 KB.' }, 400, origin, allowed)
          const path = `public/img/cards/${pilotId}.${kind}`
          await putBinaryFile(env, path, bytes, `Update card photo for ${pilotId} (Updated by ${updatedBy})`)
          member.cardPhoto = `/img/cards/${pilotId}.${kind}?v=${Date.now()}`
        }
        tracker.updatedAt = new Date().toISOString()
        tracker.updatedBy = updatedBy
        await putFile(
          env,
          'public/data/tracker.json',
          `${JSON.stringify(tracker, null, 2)}\n`,
          `Update card photo for ${pilotId} (Updated by ${updatedBy})`,
        )
        return json({ ok: true, cardPhoto: member.cardPhoto || '', updatedBy }, 200, origin, allowed)
      }

      if (url.pathname === '/api/image-proxy' && request.method === 'GET') {
        const target = url.searchParams.get('url') || ''
        let parsed
        try {
          parsed = new URL(target)
        } catch {
          return json({ error: 'Bad image URL' }, 400, origin, allowed)
        }
        const host = parsed.hostname
        const allowedHost = host === 'cdn.discordapp.com' || host === 'media.discordapp.net' || host === 'berzerkerplays.github.io'
        if (parsed.protocol !== 'https:' || !allowedHost) return json({ error: 'Image host not allowed' }, 403, origin, allowed)
        const upstream = await fetch(parsed.toString())
        return new Response(upstream.body, {
          status: upstream.status,
          headers: {
            'Content-Type': upstream.headers.get('Content-Type') || 'image/png',
            'Cache-Control': 'public, max-age=300',
            ...corsHeaders(origin, allowed),
          },
        })
      }

      if (url.pathname.startsWith('/api/discord-avatar/') && request.method === 'GET') {
        const userId = url.pathname.slice('/api/discord-avatar/'.length)
        if (!/^\d{5,25}$/.test(userId)) return json({ error: 'Bad Discord user id' }, 400, origin, allowed)
        if (!env.DISCORD_BOT_TOKEN) return json({ avatarUrl: '' }, 200, origin, allowed)
        const response = await fetch(`https://discord.com/api/users/${userId}`, {
          headers: { Authorization: `Bot ${env.DISCORD_BOT_TOKEN}` },
        })
        if (!response.ok) return json({ avatarUrl: '' }, 200, origin, allowed)
        const user = await response.json()
        const ext = String(user.avatar || '').startsWith('a_') ? 'gif' : 'png'
        const avatarUrl = user.avatar ? `https://cdn.discordapp.com/avatars/${userId}/${user.avatar}.${ext}` : ''
        return json({ avatarUrl }, 200, origin, allowed)
      }

      if (url.pathname === '/api/discord-post' && request.method === 'POST') {
        if (origin && origin !== allowed) return json({ error: 'Origin not allowed' }, 403, origin, allowed)
        const officer = await requireOfficer(request, env)
        const payload = await request.json()
        const updatedBy = officer.globalName || officer.username
        const webhook =
          payload.channel === 'history'
            ? env.DISCORD_HISTORY_WEBHOOK_URL
            : payload.channel === 'academy'
              ? env.DISCORD_ACADEMY_WEBHOOK_URL || env.DISCORD_WEBHOOK_URL
              : env.DISCORD_WEBHOOK_URL
        if (!webhook) return json({ error: 'Discord webhook secret is missing' }, 500, origin, allowed)
        const stamp = `\n\n*Updated by ${updatedBy}*`
        const body = String(payload.message || '')
          .replace(/\n+\*?Updated by .+\*?\s*$/i, '')
          .replace(/\n+_Updated by .+_\s*$/i, '')
          .trimEnd()
        const content = `${body.slice(0, Math.max(0, 2000 - stamp.length))}${stamp}`
        const posted = await fetch(webhook, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ content }),
        })
        if (!posted.ok) return json({ error: `Discord webhook failed (${posted.status})` }, 502, origin, allowed)
        return json({ ok: true, status: 'posted', updatedBy, messageType: payload.messageType || 'roster' }, 200, origin, allowed)
      }

      return json({ error: 'Not found' }, 404, origin, allowed)
    } catch (error) {
      return json({ error: error instanceof Error ? error.message : 'Worker error' }, 500, origin, allowed)
    }
  },
}

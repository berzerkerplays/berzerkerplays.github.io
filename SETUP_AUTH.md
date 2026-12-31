# Officer Sign in with Discord

The public tracker stays on GitHub Pages. Officer publish and Discord posts go through a free Cloudflare Worker so officers do not paste a GitHub token.

## Values the owner must create

1. Discord application **Client ID**
2. Discord application **Client Secret**
3. Discord **guild ID** for the CHOZEN server
4. Discord **Officer / Leader role IDs**, and/or an allowlist of officer Discord user IDs
5. Fine-grained GitHub token with **Contents: Read and write** and **Actions: Read and write** on `berzerkerplays/berzerkerplays.github.io`
6. `DISCORD_WEBHOOK_URL` for the clan update channel
7. `DISCORD_HISTORY_WEBHOOK_URL` for the clan history channel
8. Random `SESSION_SECRET`
9. Deployed Worker URL, then paste that URL into `public/data/auth.json`

## 1. Create the Discord application

1. Open [Discord Developer Portal](https://discord.com/developers/applications) and click **New Application**. Name it `CHOZEN Tracker`.
2. Open **OAuth2**. Copy the **Client ID** and **Client Secret**.
3. Under **Redirects**, add `https://<your-worker>.workers.dev/auth/callback` after the Worker exists. You can add a placeholder first, then edit it after deploy.
4. Open the CHOZEN Discord server, enable Developer Mode in Discord settings, right-click the server icon, and copy the **guild ID**.
5. Right-click the Officer and Leader roles and copy those **role IDs**.

## 2. Create the Cloudflare account and Worker

1. Create a free account at [https://dash.cloudflare.com/sign-up](https://dash.cloudflare.com/sign-up).
2. Install Wrangler locally: `npm install -g wrangler`
3. From the repo: `cd worker && npx wrangler login`
4. Edit `worker/wrangler.toml`:
   - `DISCORD_GUILD_ID`
   - `OFFICER_ROLE_IDS` as a comma-separated list
   - `OFFICER_USER_IDS` as a comma-separated allowlist if needed
5. Set secrets:

```bash
cd worker
npx wrangler secret put GITHUB_TOKEN
npx wrangler secret put DISCORD_WEBHOOK_URL
npx wrangler secret put DISCORD_HISTORY_WEBHOOK_URL
npx wrangler secret put DISCORD_CLIENT_ID
npx wrangler secret put DISCORD_CLIENT_SECRET
npx wrangler secret put SESSION_SECRET
```

6. Deploy: `npx wrangler deploy`
7. Copy the Worker URL, for example `https://chozen-tracker-auth.<account>.workers.dev`
8. In the Discord application, set the redirect URL to `https://chozen-tracker-auth.<account>.workers.dev/auth/callback`

## 3. Point the site at the Worker

Edit `public/data/auth.json`:

```json
{
  "workerUrl": "https://chozen-tracker-auth.<account>.workers.dev"
}
```

Commit that file to `main`. GitHub Pages will publish it.

CORS on the Worker is locked to `https://berzerkerplays.github.io`.

## 4. Officer use

1. Open Admin on the live site.
2. Click **Sign in with Discord**.
3. After login, Admin shows the officer avatar and name.
4. Save & Publish and Discord posts are stamped `Updated by <discord name>` and written to the change log.
5. With Edit roster on, an officer can upload, replace, or remove a player card photo. The Worker re-checks the officer role, then commits `public/img/cards/<pilotId>.webp` or `.jpg` and updates `tracker.json`.

The owner can also tap **Sign in**, paste a fine-grained GitHub token with **Contents: Read and write** on this repo only, and edit members without Discord. Token setup steps are in the README.

# BERZ GANG TRACKER

Public clan tracker for **CHOZEN CLAN** in War Robots.

Live site: [https://berzerkerplays.github.io/](https://berzerkerplays.github.io/)

## What this is

A GitHub Pages static app. Clan data lives in `public/data/tracker.json` and is fetched at runtime with cache-busting.

- **CHAMPIONS** roster for CHOZEN, plus a separate **CHOZEN ACADEMY** reserve tab
- Clan History of past season archives, birthdays, and player cards
- Trophy / Thorium targets from the real season end instant, Thorium Owed, tenure badges, and a Thorium list
- Officer **Admin** editor that can publish `tracker.json` with Discord sign-in or a fine-grained GitHub token
- Alt-account tags and a simple pending invites prospect list

## Local development

```bash
npm install
npm run dev
```

```bash
npm run build
npm run verify
```

## GitHub Pages

Pushes to `main` run `.github/workflows/deploy.yml`, which builds the Vite app and deploys it with GitHub Pages Actions.

In the repository settings, set **Pages → Build and deployment → Source** to **GitHub Actions**.

## Admin publishing

Officers sign in with Discord after the owner deploys the Worker in `SETUP_AUTH.md`. A fine-grained personal access token scoped to `berzerkerplays/berzerkerplays.github.io` with **Contents: Read and write** remains as the owner fallback. The token stays in the officer's browser `localStorage` and is never committed.

**Save & Publish to GitHub** commits `public/data/tracker.json` to `main`, which retriggers the Pages deploy.

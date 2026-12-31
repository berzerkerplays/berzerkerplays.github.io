# BERZ GANG TRACKER

Public clan tracker for **CHOZEN CLAN** in War Robots.

Live site: [https://berzerkerplays.github.io/](https://berzerkerplays.github.io/)

## What this is

A GitHub Pages static app. Clan data lives in `public/data/tracker.json` and is fetched at runtime with cache-busting.

- **CHAMPIONS** roster for CHOZEN, plus a separate **CHOZEN ACADEMY** reserve tab
- Clan History of past season archives, birthdays, and player cards
- Trophy / Thorium targets from the real season end instant, prorated Thorium goals for mid-season joins, Thorium Owed, tenure badges, and a Thorium list
- Officer **Admin** editor that can publish `tracker.json` with Discord sign-in or a fine-grained GitHub token
- Owner edit mode for adding, renaming, removing, and updating members by hand on a phone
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

## Edit members by hand

The owner can update the roster from an iPhone or computer. Screenshot updates are still available in Officer Mode.

1. Open [https://berzerkerplays.github.io/](https://berzerkerplays.github.io/) and tap **Sign in**.
2. Paste the GitHub token described below, then tap **Unlock editing**.
3. Leave **Officer Mode** on.
4. With **Officer Mode** on, tap **Edit** at the top right of **THE CHOZEN LINEUP** to type trophies, Thorium, and notes straight into the table, and use the up/down arrows to reorder rows. On a computer you can also drag the handle beside a row. The season streak line stays display-only. Tap **Save** to publish, or **Cancel** to leave the old values and order. Visitors never see that Edit button.
5. Tap **Edit Members** to change a name, trophies, Thorium, join date, rank, notes, or other member fields.
6. Use **Add Member** or **Remove** for roster changes.
7. Tap **Save**. The site commits `public/data/tracker.json` to `main`. After the Pages deploy finishes, every visitor sees the new numbers.

The token is stored only in that browser's `localStorage`. It is never committed. Visitors without the token still see the normal read-only tracker. The **Owner** button appears only after Discord sign-in with the clan owner's Discord account. Other officers see officer controls only.

Fallback: edit `public/data/tracker.json` in GitHub's web editor. Field notes are in `public/data/MEMBERS.md`.

## Create the owner GitHub token

Use a fine-grained personal access token with the smallest permission that can save the roster.

1. On GitHub, open **Settings → Developer settings → Personal access tokens → Fine-grained tokens**.
2. Click **Generate new token**.
3. Name it `CHOZEN tracker owner`.
4. Set **Resource owner** to `berzerkerplays`.
5. Under **Repository access**, choose **Only select repositories** and pick `berzerkerplays/berzerkerplays.github.io`.
6. Under **Permissions → Repository permissions**, set **Contents** to **Read and write**. Leave every other permission at **No access**.
7. Generate the token and copy it once. GitHub will not show it again.
8. On the tracker, tap **Sign in**, paste the token, and tap **Unlock editing**.

This token can save member data. Discord posts still use officer Discord sign-in, or a token that also has **Actions: Read and write**.

## Admin publishing

Officers sign in with Discord after the owner deploys the Worker in `SETUP_AUTH.md`. A fine-grained personal access token scoped to `berzerkerplays/berzerkerplays.github.io` with **Contents: Read and write** remains as the owner fallback. The token stays in the officer's browser `localStorage` and is never committed.

**Save** commits `public/data/tracker.json` to `main`, which retriggers the Pages deploy.

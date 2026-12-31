# Updating the BERZ GANG TRACKER

The owner can update members by hand on the website. Officers can also update the site from Admin. Nova, or any assistant with repo write access, can update it by committing one JSON file.

## Manual website edits

1. Open the live tracker and tap **Sign in**.
2. Unlock with Discord, or paste the owner GitHub token from the README.
3. Turn **Officer Mode** on.
4. Tap **Edit** on **THE CHOZEN LINEUP** to change trophies, Thorium, and notes in the table, move rows with the arrows, or tap **Edit Members** for the full player form, then tap **Save**.

That save writes `public/data/tracker.json`. Screenshot updates stay under **Update Clan**.

## Scriptable update

```bash
node scripts/apply-update.mjs updates/2026-12-28.json
node scripts/apply-update.mjs updates/part-a.json updates/part-b.json
```

Dry run:

```bash
node scripts/apply-update.mjs updates/2026-12-28.json --dry-run
```

The script matches members by **Pilot ID first**, then exact/alias/fuzzy name. It prints a diff and writes `public/data/tracker.json`.

Thorium from the game is `inGameThorium`. If a member has `thoriumAdjustment` (carryover or another recorded bonus), the script stores:

`thoriumContributed = thoriumAdjustment + inGameThorium`

It never adds the adjustment twice.

## JSON format

```json
{
  "entries": [
    {
      "pilotId": "1PNBLE",
      "name": "berzerkerplaysyt",
      "trophies": 0,
      "inGameThorium": 4500
    },
    {
      "name": "EPSILON",
      "trophies": 18742,
      "inGameThorium": 3600,
      "thoriumAdjustment": 900,
      "birthday": { "month": 1, "day": 15 }
    },
    {
      "name": "Doge_Jab",
      "birthday": { "month": 12, "day": 8 }
    }
  ],
  "order": ["1PNBLE", "berzerkerplaysbr", "DΛГK ◎ MΛTTΞГ"],
  "addMembers": [
    {
      "name": "New Pilot",
      "tab": "academy",
      "joinDate": "2026-12-29",
      "trophies": 0,
      "inGameThorium": 0,
      "status": "Active",
      "rank": "Member"
    }
  ],
  "removeMembers": ["Old Pilot"],
  "birthdaysOnly": [
    { "name": "Captain Cone", "month": 12, "day": 4 }
  ]
}
```

### Entry fields

| Field | Meaning |
| --- | --- |
| `pilotId` | Preferred match key |
| `name` | In-game or roster name |
| `trophies` | Current trophy count |
| `inGameThorium` | Thorium shown in War Robots |
| `thorium` | Alias for `inGameThorium` |
| `thoriumAdjustment` | Bonus/carryover added on top of in-game Thorium |
| `discordName` / `discordUserId` | Discord identity |
| `joinDate` | `YYYY-MM-DD` |
| `notes` | Free text |
| `tab` | `champions` for CHOZEN, or `academy` for CHOZEN ACADEMY |
| `birthday` | `{ month, day, unconfirmed?, note? }` |
| `status` | `Active`, `Vacation`, `Excused`, or `Probation` |
| `statusStart` / `statusEnd` | `YYYY-MM-DD` |
| `statusReason` | Free text |
| `rank` | Clan rank label |
| `aliases` | Extra names used for matching |
| `altOf` | Main member id when this row is an alt account |
| `pendingDiscord` | Show the Invite to Discord badge |

`order` may list names or Pilot IDs. Unmatched rows are reported and skipped.

Partial reads can be split across files, or nested under `"reads": [ {...}, {...} ]`. The script merges those partial updates in order.

## GitHub Actions

Push a file to `updates/*.json` on `main`, or run **Apply tracker update** with `workflow_dispatch` and paste the JSON. The workflow runs the script, commits `public/data/tracker.json`, and triggers the Pages deploy.

## Screenshot updates

In Admin, open **Update from Screenshots**, drop many phone or PC clan member list images, review the merged OCR diff, then Apply. Overlapping members keep the most confident read and conflicts are flagged. After that, **Save & Publish to GitHub** commits `tracker.json`.

## Discord posts

The public site never sees webhook URLs. After **Save & Publish**, Admin posts a roster update to Discord. **Post Update to Discord** and **Post Season Recap to Discord** use the same publisher: Discord officer login through the Cloudflare Worker when `public/data/auth.json` has a `workerUrl`, otherwise the GitHub Actions workflow. See `SETUP_AUTH.md`. The owner must add these repository secrets in **Settings → Secrets and variables → Actions** for the token fallback:

- `DISCORD_WEBHOOK_URL` — clan update channel webhook
- `DISCORD_HISTORY_WEBHOOK_URL` — clan history / season recap webhook

The officer token also needs **Actions: Read and write** so Admin can start that workflow.

## Independence

The site reads only `public/data/tracker.json`, `public/data/seasons/`, and `updates/`. It does not read a Google Sheet.

# Member data

The live tracker reads `tracker.json` in this folder. GitHub does not allow comments inside JSON, so this file explains the fields.

## Edit by hand on GitHub

1. Open `public/data/tracker.json` on GitHub.
2. Click the pencil icon.
3. Change a member inside `rosters.champions` (CHOZEN) or `rosters.academy` (CHOZEN ACADEMY).
4. Commit to `main`. The public site updates after the Pages deploy finishes.

Keep the JSON valid: matching braces, commas between members, and quotes around text.

## Fields you usually change

| Field | Meaning |
| --- | --- |
| `name` | In-game name |
| `discordName` | Discord username shown on the roster |
| `pilotId` | 6-character War Robots Pilot ID |
| `trophies` | Current trophy count |
| `thoriumContributed` | Thorium total shown on the tracker |
| `inGameThorium` | Thorium currently shown in the game |
| `thoriumAdjustment` | Bonus or carryover added on top of in-game Thorium |
| `joinDate` | `YYYY-MM-DD` |
| `rank` | Clan rank label |
| `status` | `Active`, `Vacation`, `Excused`, or `Probation` |
| `notes` | Free text on the roster and player card |
| `birthday` | `{ "month": 1, "day": 15 }` |
| `title` | Player title id such as `mentor` |
| `discordUserId` | Discord user id used for the avatar |

To add a member, copy an existing member object, give it a new unique `id`, and paste it into the roster list. To remove a member, delete that object. The easier path is the owner edit mode on the website.

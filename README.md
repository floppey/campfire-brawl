# 🔥 Campfire Brawl

Duel tournament tracker for our WoW Forever guild (EU · Horde · Normal).

- **Leaderboard** with level-adjusted Elo, level-bracket filters, streaks and badges
- **Events**: sign-ups, balanced or chaos matchmaking, live results, per-event standings
- **Player pages**: rating chart, rivals and head-to-head, full duel log, armory link
- **Realtime**: everyone watching sees results the moment an organizer clicks "Won"

Stack: Vite + React + TypeScript, Firebase Realtime Database + Google sign-in, hosted on GitHub Pages. Everything
runs on free tiers.

## How the rating works

Normal Elo, except each character level counts as `pointsPerLevel` (default 40) rating points when predicting the
winner. A 60 beating a 30 gains ~0 and an upset gains a lot, so rating means *skill for your level*. Ratings are
recomputed from the full history on every change, so editing or undoing a result fixes everything downstream. Tune it
in [`src/config.ts`](src/config.ts).

## One-time setup (≈10 min)

### 1. Firebase (free Spark plan)

1. Go to <https://console.firebase.google.com> → **Add project** (Analytics not needed).
2. **Build → Realtime Database → Create database**. Pick location `europe-west1`, start in **locked mode**.
3. **Build → Authentication → Get started → Google**: enable it.
4. **Authentication → Settings → Authorized domains**: add `floppey.github.io`.
5. **Project settings → Your apps → Web (`</>`)**: register an app and copy the config into
   [`src/firebase.ts`](src/firebase.ts). The values aren't secret; the database rules protect writes.
6. Paste the contents of [`database.rules.json`](database.rules.json) into **Realtime Database → Rules** → Publish.
   Or use the CLI: `npx firebase login`, set your project id in `.firebaserc`, then `npm run deploy:rules`.

### 2. Make yourself an admin

1. Run the site, click **Organizer sign-in**, then open **How it works** and copy your user ID.
2. In the Firebase console → Realtime Database → Data, add a child under the root:
   `admins` → `<your-uid>` : `true` (boolean).
3. Repeat for any co-organizers. Everyone else can view without logging in.

### 3. GitHub Pages

1. Push to `main`.
2. Repo **Settings → Pages → Source: GitHub Actions**.
3. The workflow in `.github/workflows/deploy.yml` tests, builds, and publishes to
   `https://floppey.github.io/campfire-brawl/`.

## Local development

```sh
npm install
npm run dev          # uses the real Firebase project from src/firebase.ts
npm test
```

Offline sandbox with fake guildies (needs **Java 21+** for the Firebase emulator):

```sh
npm run emulators    # terminal 1 – emulator UI at http://localhost:4000
npm run seed         # terminal 2 – loads 16 fake players and two events
npm run dev:emulator # terminal 2 – site against the emulator
# sign in with any fake Google account, copy your UID from "How it works", then:
npm run seed -- --admin <uid>
```

## Armory links

Generated automatically from the character's full name: "Barry Dalive" →
<https://worldofwarcraft.blizzard.com/en-gb/forever/eu/armory/character/barry-dalive>. Enter players with their full
name (first name + surname). If a link comes out wrong, set a custom one on the player's Edit form. The template lives
in `ARMORY_URL_TEMPLATE` in `src/config.ts`.

## Free-tier headroom

The RTDB Spark plan allows 1 GB storage, 10 GB/month download, and 100 simultaneous connections. A visit downloads the
whole dataset (a few hundred KB even after many events), so this covers far more than a guild will use.

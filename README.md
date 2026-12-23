# Bloomday

An illustrated, all-in-one personal planner for one person. Local-first: everything lives in your browser, works offline, and needs no account.

## Run it

You need [Node.js](https://nodejs.org) 22 or newer.

```bash
npm install
```

```bash
npm run dev
```

Open the address it prints (usually http://localhost:5173).

To install it as an app or use it offline, run the production build. The service worker only exists there:

```bash
npm run build
```

```bash
npm run preview
```

`dist/` is a plain static site, so any static host works. Use HTTPS, which browsers require for offline apps. **Data belongs to one address in one browser**: moving from `localhost` to a hosted address starts empty, so export first and import there.

## Put it online (GitHub Pages)

Every push to `main` tests, builds and publishes the app through [`.github/workflows/pages.yml`](.github/workflows/pages.yml). Turn it on once under **Settings > Pages > Source > GitHub Actions**. On a free GitHub account the repository has to be public.

The site holds the app only. Each visitor's planner stays in their own browser.

## Tests

| Command | What it checks |
| --- | --- |
| `npm test` | Parser, today logic, streaks, XP, capture, calendar, themes, backup, sync engine |
| `npm run build` | Strict type-check and production build |
| `npm run e2e` | Main flows in a real browser, five-theme accessibility, 390px and 320px layout, offline. Run `npm run build` first, and `npx playwright install chromium` once |

## Back up

Settings > Your data > **Export everything** saves one JSON file, photos included. Clearing the browser's site data deletes the planner, so export now and then.

## Optional sync (Supabase)

Off unless both keys exist when the app is built. Without them there is no sync code running and no sync card.

1. Create a Supabase project and run [`supabase/schema.sql`](supabase/schema.sql) in its SQL editor. Row-level security limits each row to its owner.
2. In Authentication > URL Configuration, add the address you open the planner at.
3. Copy `.env.example` to `.env.local` and fill in:
   - `VITE_SUPABASE_URL`: the project URL
   - `VITE_SUPABASE_ANON_KEY`: the public **anon** (publishable) key. Never the `service_role` or secret key: anything starting with `VITE_` ends up in the browser.
4. Build again, then sign in on each device under Settings > Sync between devices.

Synced data is stored in your Supabase project as readable rows. It is not end-to-end encrypted.

## Where things are

| Path | Holds |
| --- | --- |
| `src/config.ts` | The app name, in one place |
| `src/lib/` | Pure logic: `parseSchedule.ts`, `schedule.ts`, `streak.ts`, `xp.ts`, `capture.ts` and friends |
| `src/data/` | Dexie schema, `repo.ts` (every write), `hooks.ts` (live reads), backup, sync |
| `src/art/` | All illustrations, hand-written SVG |
| `src/widgets/`, `src/pages/`, `src/components/` | Interface |

See [DECISIONS.md](DECISIONS.md) for assumptions and what is unfinished.

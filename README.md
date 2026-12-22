# SDE Prep OS

A 180-day SDE interview preparation platform: a dated roadmap, verified learning resources
(Java, DSA, SQL, OS, DBMS, networking), weekly revision and progress analytics.

Frontend-only (TanStack Start + React + Tailwind). All data lives in your browser's
`localStorage` under `sde-planner-v1`; there is no account and no cross-device sync.
Use **Settings -> Export backup** to keep a copy.

## Develop

```bash
bun install
bun run dev      # local dev server
bun run build    # production build (Vercel)
npx tsx --test tests/*.test.ts   # unit tests
```

## Your data

- Saved data is versioned and migrated without losing progress; a backup copy is written
  before any upgrade or reset.
- In development builds, `window.__sdeStorage.inspect()` prints a redacted storage report.

## Android app

The installable app is on the [releases page](https://github.com/biswaranjanmohapatra/dailytaskmangers/releases/latest).
Source and build steps: [mobile/README.md](mobile/README.md).

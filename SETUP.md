# Circle v0.1.0

Circle is a private friendship notebook. Keep people, notes, tags, birthdays and conversation logs. Use **Talked today** for a one-tap check-in or open a person to log a past conversation. Set a nudge interval per person, or turn it off. Nudges appear in the app only. Birthdays repeat yearly; 29 February falls on 28 February outside leap years.

## Run locally

Use Node.js 22.12+ and npm.

```sh
npm ci
npm run dev
npm test
npm run build
```

The production build is a static Vite site in `dist/`. There are no server functions, accounts, analytics, external fonts, APIs or AI dependencies. The project uses React, TypeScript and Tailwind. It can run on a static host with HTTPS; no environment variables are required. Opening the project on a new URL will not move existing browser data.

## Data and backups

Data is kept in local storage for the current browser profile and site address. It does not sync between devices or inboxes. Anyone with access to this browser profile can read it. Private browsing, clearing site data or loss of the device can remove the only copy. Use **Backup** to export a versioned JSON file. The file is plain text: keep it somewhere private. Restore validates the file and asks before replacing your current records. The repository contains no personal records or seed data.

# Circle

A private address book for keeping in touch. Keep the people you care about, what you talked about, and when to reach out next. Everything stays in your browser: no account, no server, no tracking.

**Live app:** https://ionisingtuna.github.io/circle/

## What it does

- **People:** name, how you met, tags, free-text notes, birthday and a nudge interval per person.
- **Talked today:** one tap logs a check-in, or open a person to log a past conversation with its own date and note.
- **Nudges:** anyone past their interval shows up in the Nudges tab, most overdue first. Nudges appear in the app only; nothing is emailed or notified.
- **Birthdays:** the next birthday for everyone who has one, sorted by date. 29 February falls on 28 February outside leap years.
- **Search and tags:** filter the list by text across names, notes and tags, or by a single tag.
- **Backup:** export a versioned JSON file, and restore one after the app validates it and asks before replacing your records.

## Run locally

Use Node.js 22.12+.

```sh
npm ci
npm run dev     # local dev server
npm test        # model tests (node:test)
npm run build   # type-check and production build into dist/
```

## Data and privacy

Records live in local storage for the current browser profile and site address. They do not sync between devices. Clearing site data, private browsing or losing the device can remove the only copy, so use **Backup** now and then. The backup file is plain text: keep it somewhere private. The repository contains no personal records or seed data.

## Deploy

`.github/workflows/pages.yml` builds the app and publishes `dist/` to GitHub Pages on every push to `main`. The build uses a relative base, so the same output also works on any static host or subpath.

## Tech

React 19, TypeScript, Vite, Tailwind CSS 4, lucide-react. The data model and its validation live in `model.ts` with tests in `model.test.ts`.

## Licence

MIT. See [LICENSE](LICENSE).

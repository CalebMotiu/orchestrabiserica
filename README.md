# OrchestraBiserica

[![CI](https://github.com/CalebMotiu/orchestrabiserica/actions/workflows/ci.yml/badge.svg)](https://github.com/CalebMotiu/orchestrabiserica/actions/workflows/ci.yml)

A Duolingo-style PWA for kids (12–16) learning mandolin and guitar at home, plus a projection
mode for the conductor. Romanian-only UI, offline-first, no accounts: progress lives in
IndexedDB on the device.

Product context: [CLAUDE.md](CLAUDE.md) · Backlog and curriculum: [docs/curriculum.md](docs/curriculum.md) · Designs: [docs/design/](docs/design/)

## Getting started

Requires Node 22+ (see `.nvmrc`).

```sh
npm install
npm run dev          # http://localhost:5173 — component gallery at /dev/ui
```

| Script              | What it does                                          |
| ------------------- | ----------------------------------------------------- |
| `npm run dev`       | Vite dev server                                       |
| `npm run build`     | Type-check and build to `dist/` (with service worker) |
| `npm run preview`   | Serve the production build locally                    |
| `npm test`          | Vitest (jsdom + React Testing Library)                |
| `npm run lint`      | ESLint                                                |
| `npm run typecheck` | TypeScript, strict                                    |
| `npm run format`    | Prettier (write); `format:check` only checks          |
| `npm run icons`     | Regenerate PWA icons from `public/icon.svg`           |

## Project layout

```
src/
  app/          shell, layout, routes (each route is code-split)
  core/         pure music logic, no React (E3)
  components/   ui/ (design-system components), instruments/
  features/     lessons, mic, scores, progress, pwa
  content/      lesson and instrument data
  design/       tokens.ts — maps docs/design/tokens.json into the Tailwind theme
  i18n/ro.ts    every UI string (a test fails on hard-coded text in components)
  audio/  db/   Tone.js engine (E4), Dexie database (E5)
public/
  scores/       MusicXML files (cached on first use by the service worker)
```

Design tokens: `docs/design/tokens.json` is the source of truth. `tailwind.config.ts` reads it
through `src/design/tokens.ts`, so classes like `bg-primary`, `text-mandolin`, `text-title`,
`rounded-pill`, `shadow-card` and `min-h-tap` come straight from the Claude Design export.
The Nunito variable font (latin + latin-ext, for ă â î ș ț) is self-hosted in `src/assets/fonts`.

## Offline and updates (PWA)

`vite-plugin-pwa` (Workbox `generateSW`, `registerType: 'prompt'`) precaches the app shell,
fonts, icons and lesson content. `/scores/*` is cached on first use (cache-first). When a new
deploy is waiting, the app shows “Actualizare disponibilă — reîncarcă”. The service worker is
only active in production builds: test offline with `npm run build && npm run preview`.

## Deploy (Netlify)

Every push to `main` deploys to production (e.g. **https://orchestrabiserica.netlify.app**);
other branches and pull requests can get preview URLs.

One-time setup in the Netlify dashboard:

1. **Add new site → Import an existing project → GitHub**, choose `CalebMotiu/orchestrabiserica`.
2. Production branch `main`. Build settings are read from `netlify.toml`
   (build `npm run build`, publish `dist`, Node 22).
3. **Deploy**. Optionally rename the site to `orchestrabiserica` under
   **Site configuration → Change site name**.

Files that shape the deploy:

- `netlify.toml` — build command, output folder and Node version.

- `public/_redirects` — SPA fallback (`/* /index.html 200`) so deep links survive a refresh.
- `public/_headers` — `Permissions-Policy: microphone=(self)`; `no-cache` on `index.html`,
  `sw.js` and the manifest so updates are picked up; long immutable cache on hashed assets.

## CI

`.github/workflows/ci.yml` runs lint, format check, typecheck, tests and a build on every push
and pull request.

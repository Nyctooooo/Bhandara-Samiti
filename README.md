# Bhandara Samiti

**Find free and low-cost community meals across Delhi.**

[Open the live site](https://bhandara-samiti.vercel.app) · [Architecture](docs/ARCHITECTURE.md) · [Security](docs/SECURITY.md) · [Deployment](docs/DEPLOYMENT.md)

<p align="center">
  <img src="docs/screenshots/address-first-home-desktop.png" alt="Bhandara Samiti address-first discovery page on desktop" width="900">
</p>

<p align="center">
  <a href="docs/screenshots/address-first-home-mobile.png">Mobile preview</a> ·
  <a href="docs/screenshots/map-neighbourhoods.png">Map preview</a>
</p>

## What it does

Bhandara Samiti helps visitors find community meals using venue names, written addresses, serving schedules, recurrence, and price. Visitors can search and filter public listings, report information that needs review, and open address searches when a location is specific enough.

The public experience is address-first. Exact map pins, GPS ranking, and coordinate directions stay hidden until venue locations are verified. A scheduled meal window is not presented as proof that food is being served now.

Contributors can submit listings for review. Moderators and owners use separate authenticated workspaces; PostgreSQL policies and RPC permissions enforce access independently of the interface.

## Product and engineering

| Area              | Implementation                                                               |
| ----------------- | ---------------------------------------------------------------------------- |
| Web               | Next.js App Router, React, TypeScript                                        |
| Data and identity | Supabase Auth, PostgreSQL, Row Level Security                                |
| Validation        | Strict Zod schemas on application and database boundaries                    |
| Media             | Private Supabase Storage with server-side validation and processing          |
| Testing           | Vitest, PGlite database tests, Playwright browser tests                      |
| Deployment        | Production site on Vercel; database changes use reviewed Supabase migrations |

Start with [architecture](docs/ARCHITECTURE.md) for system boundaries, [database notes](docs/DATABASE.md) for schema and permissions, and [security](docs/SECURITY.md) for access controls and operational limits.

## Run locally

Requirements: Node.js 22.12 or newer.

```sh
git clone https://github.com/Nyctooooo/Bhandara-Samiti.git
cd Bhandara-Samiti
npm ci
```

Copy `.env.example` to `.env.local` and add your own local configuration. Never commit credentials. Then run:

```sh
npm run dev
```

The local app uses the configured Supabase project. Use a dedicated staging project for development; do not point local experiments at production data.

## Checks

```sh
npm run lint
npm run typecheck
npm test
npm run build
npm run test:e2e
```

Install the Playwright browsers before browser tests:

```sh
npx playwright install chromium firefox webkit
```

The build uses Next.js’s webpack option. `npm run check` runs lint, typecheck, Vitest, and a production build. CI also runs the production dependency audit.

## Database changes

Migrations are forward-only files in [`supabase/migrations`](supabase/migrations). A migration in Git is not proof that it has been applied to staging or production. Before a release, compare hosted migration history, inspect the exact diff, run the CLI dry run, and verify affected data and permissions after application. Never reset a database to resolve a migration mismatch.

Current data-integrity rule: the known cluster of incorrect stored coordinates remains quarantined. Do not infer or publish venue pins from approximate addresses.

## Repository guide

```text
src/app/                 Pages and route handlers
src/components/          UI components
src/lib/                 Domain rules and server-side integrations
supabase/migrations/     Database schema, policies, and RPC changes
tests/                   Unit, database, and browser coverage
docs/                    Architecture, security, and visual references
```

## License

No license has been published in this repository. Please contact the owner before reusing the code or artwork.

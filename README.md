# Bhandara Samiti

**Find free and low-cost community meals across Delhi.**

[Open the live site](https://bhandara-samiti.vercel.app) · [Architecture](docs/ARCHITECTURE.md) · [Security](docs/SECURITY.md) · [Deployment](docs/DEPLOYMENT.md)

<p align="center">
  <img src="docs/screenshots/address-first-home-desktop.png" alt="Bhandara Samiti address-first discovery page on desktop" width="900">
</p>

<p align="center">
  <a href="docs/screenshots/address-first-home-mobile.png">View the mobile preview</a>
</p>

## About the project

Bhandara Samiti is a public discovery service for free and low-cost community meals in Delhi. It brings together venue information, written addresses, serving schedules, recurring days, and price so visitors can decide where to go.

The project also gives trusted community contributors a way to submit meal listings. Moderators review submissions and reports, while owners manage staff access and site settings through a separate protected workspace.

## Discovery and trust

### Address-first location

Listings show the venue and written address. An external address search is offered only when the location text is specific enough to be useful. The public experience does not expose raw listing coordinates, exact pins, GPS-based ranking, or coordinate directions while venue locations remain unverified. Approximate locations must not be mistaken for an exact entrance.

The repository preserves a known cluster of incorrect coordinates for staff investigation and keeps them out of public navigation. It does not infer replacement coordinates from a neighborhood name.

### Scheduled versus confirmed

A schedule answers when a listing says food is served. It does not prove food is being served right now. The site uses a separate recent on-site confirmation signal for “Confirmed now”; recurring days and serving windows remain visible as schedule information even when that confirmation is absent or stale.

### Public and staff data

Public discovery reads approved listing data through a restricted database boundary. Visitor pages do not need raw coordinates or private evidence fields; those details remain available to staff for verification. Visitors can submit reports, but a report is an unverified claim rather than proof that a listing is wrong.

The current `main` branch includes `202612290001_unverified_reports_do_not_change_serving.sql`, which removes report-triggered changes to serving state and automatic publishing. The migration is committed to Git; check the hosted Supabase migration history before assuming it is applied there.

## Main capabilities

- Search listings by venue, organization, address, or locality.
- Narrow discovery by area, category, date, and serving status.
- Read one-time and recurring schedules, menu/access details, and price.
- Browse regular meal locations separately from one-time events.
- Follow an area for in-app updates about approved meals and fresh serving confirmations; enable optional device push where configured.
- Submit and review listings through contributor and staff workspaces.
- Report inaccurate or outdated public information.
- Use responsive desktop and mobile layouts.

## Technology

| Area                  | Implementation                                                                           |
| --------------------- | ---------------------------------------------------------------------------------------- |
| Web application       | Next.js App Router, React, TypeScript, Tailwind CSS                                      |
| Database and identity | Supabase Auth, PostgreSQL, Row Level Security, constrained RPCs                          |
| Validation            | Strict Zod schemas at application and database boundaries                                |
| Media                 | Private Supabase Storage with server-side validation and processing                      |
| Maps                  | MapLibre for map presentation; public location precision is constrained by verified data |
| Tests                 | Vitest, PGlite PostgreSQL-policy tests, and Playwright browser checks                    |
| Hosting               | Production website on Vercel; database changes use reviewed Supabase migrations          |

Useful references:

- [Architecture](docs/ARCHITECTURE.md) — application boundaries, authentication, writes, discovery, and notifications.
- [Database](docs/DATABASE.md) — tables, views, grants, RLS, and RPC responsibilities.
- [Security](docs/SECURITY.md) — controls, ingress requirements, and known operational limits.
- [Deployment](docs/DEPLOYMENT.md) — runtime, ingress, jobs, backups, and release practices.
- [Release evidence](RESUME_EVIDENCE.md) — dated evidence separated from current local measurements.

## Repository layout

```text
src/app/                 Public pages, staff workspaces, and API routes
src/components/          Reusable UI and client-side interactions
src/lib/                 Domain rules, validation, and server integrations
supabase/migrations/     Forward-only PostgreSQL schema and permission changes
scripts/                 Dataset and operations tooling
tests/                   Unit, database, and browser tests
docs/                    Architecture, security, deployment, and screenshots
```

## Local development

Requirements: Node.js 22.12 or newer and npm.

```sh
git clone https://github.com/Nyctooooo/Bhandara-Samiti.git
cd Bhandara-Samiti
npm ci
```

Copy `.env.example` to `.env.local`. Add the values for your own development setup; the template contains variable names, not credentials. Use a dedicated staging Supabase project for local work. Do not point local experiments at production data.

Start the development server:

```sh
npm run dev
```

The app needs a Supabase URL and publishable key to read configured data. Optional integrations include Turnstile, geocoding, map styles, and Web Push. Server-only credentials such as the Supabase service-role key, database URL, cron secret, and VAPID private key must remain server-side and must never use a `NEXT_PUBLIC_` name.

## Validation

Run the core local checks with:

```sh
npm run check
```

This runs ESLint, TypeScript, Vitest, and a production build. The build uses Next.js’s webpack option. CI also installs the browser engines, runs the browser suite, and blocks on production dependency advisories.

For browser tests, install the required engines first:

```sh
npx playwright install chromium firefox webkit
npm run test:e2e
```

## Database and release discipline

Database migrations are forward-only and live in [`supabase/migrations`](supabase/migrations). A migration committed to Git is not proof that it has been applied to staging or production. Before a release:

1. Confirm the target Supabase project reference.
2. Compare its recorded migration history with this checkout and inspect the exact pending SQL.
3. Run a CLI dry run and apply only the specifically approved migrations.
4. Verify permissions and affected data after application; never reset a database to resolve a migration mismatch.
5. Keep production listing coordinates and statuses unchanged unless a separately reviewed data operation explicitly authorizes a change.

The public location boundary intentionally withholds unverified coordinates. Do not publish pins based on a neighborhood centroid or assume a migration is live solely because its file exists in this repository.

## License

No license has been published in this repository. Please contact the owner before reusing the code or artwork.

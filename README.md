# Bhandara Samiti

[Production website](https://bhandara-samiti.vercel.app) · Next.js 16, React 19, TypeScript, Supabase/PostgreSQL, and Vercel.

Bhandara Samiti helps people find free and low-cost community meals in Delhi. Public discovery is address-first: listings show the written venue, address, locality, serving schedule, and price. A Google Maps **address search** is offered only when the written location is sufficiently specific. Public map pins, GPS ranking, distances, and coordinate directions are withheld while venue coordinates remain unverified. This address-first release went live on 17 October 2026 IST with migration `20261015152815`.

![Address-first home page on mobile](docs/screenshots/address-first-home-mobile.png)

[Desktop screenshot](docs/screenshots/address-first-home-desktop.png)

## Architecture and data boundaries

- Public pages and APIs read approved listings through `public.public_bhandaras`. The application projects visitor-safe descriptions and suppresses raw coordinates. Migration `20261015152815_address_first_public_coordinates.sql` applies coordinate suppression at the anonymous database view boundary; it preserves the stored listing rows and staff audit data.
- Contributor, moderator, and owner workspaces use authenticated Supabase sessions. PostgreSQL row-level security and RPC grants enforce access; owner actions require the existing password and TOTP/MFA flow. Public forms also use origin checks, validation, rate limits, and Turnstile where applicable.
- Listing status, recurrence, confirmation, and moderation history remain in PostgreSQL. Public copy distinguishes a scheduled serving window from recent on-site confirmation. Missing schedule details are called unverified.
- The known cluster of 21 incorrect stored coordinates remains quarantined from public navigation. Staff can review source evidence; this release does not guess or overwrite coordinates. The separate owner location-correction feature is deferred.

## Local development and checks

Use Node.js 22.12 or newer. Copy `.env.example` to `.env.local` and provide your own values; never commit credentials.

```sh
npm ci
npm run dev
npm run typecheck
npm run lint
npm test
npm run build
```

The build uses Next's supported webpack path because the current local Turbopack CSS worker exits before compilation. Public browser smoke tests run against a production build with `E2E_PRODUCTION=1 npx playwright test tests/e2e/public.spec.ts --project=chromium`. The checked-in MapLibre bundle is excluded from linting; two existing unused-function warnings remain in the offline importer. `xlsx` is a development-only dependency for that importer and must only process trusted workbooks.

## Release procedure

1. Review a release-only checkout or diff. Exclude experimental India boundary assets, recovery data, secrets, and the deferred owner location-correction feature and migration.
2. Confirm production migration history and run a Supabase CLI dry run. The only pending migration for this release must be `20261015152815_address_first_public_coordinates.sql`.
3. Record approved listing count, statuses, and coordinates with read-only queries. Obtain owner approval for deployment. Deploy the reviewed application commit, then apply only the address-first migration to production and verify the same listing data afterwards.
4. Recheck home, search, filters, details, address links, mobile layout, and anonymous database/API coordinate suppression. Record the deployed Git SHA and actual test results in `RESUME_EVIDENCE.md`.

For rollback, retain the previous Vercel deployment and release commit. If the application fails, repair or redeploy a compatible build while **keeping public coordinates suppressed**. Re-exposing unverified map pins is not a safe rollback. Database changes should use a reviewed forward migration; do not reset or delete listing data.

## Known limitations

- The 21 bad coordinates are still stored for staff investigation; the address-first release prevents public precision claims rather than repairing them.
- Some written addresses are broad, so those listings intentionally have no map-search action. Written address and serving details should be confirmed with the host before travel.
- Some recurring listings lack complete schedules, and a scheduled window is not proof that food is being served now.
- The owner location-correction workflow remains staging-only pending its separate authenticated concurrency release gate.

See [architecture](docs/ARCHITECTURE.md), [database](docs/DATABASE.md), [security](docs/SECURITY.md), and [deployment](docs/DEPLOYMENT.md) for deeper implementation notes. [Release evidence](RESUME_EVIDENCE.md) distinguishes local measurements from deployed results.

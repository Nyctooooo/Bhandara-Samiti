# Project notes and measured results

Bhandara Samiti — a Next.js 16 / React 19 / TypeScript site for finding free and low-cost community meals in Delhi, with a Supabase/PostgreSQL backend.

## How this was built

This project was built with heavy AI assistance. I directed the build — scope, requirements, design direction, and reviewing and correcting the output — rather than typing most of the code myself. This file exists so that readers know that, and know which numbers came from where.

The 17 October 2026 release is documented separately in [RESUME_EVIDENCE.md](RESUME_EVIDENCE.md), with its raw artefacts (Lighthouse JSON, production verification, security closure notes) under `release-evidence-2026-10-15/`.

## Current local measurements

`RESUME_EVIDENCE.md` records the 17 October 2026 release. This table records the GitHub `main` revision plus the local security changes in this isolated checkout, measured on 29 December 2026 with Node.js 24.18.0. It does not represent a deployed release.

| Check | Command | Result |
|---|---|---|
| Type check | `npm run typecheck` | 0 errors (`strict: true`) |
| Lint | `npm run lint` | passed, no warnings |
| Unit / integration tests | `npm test` | 313 passed, 35 test files |
| Production build | `npm run build` | passed on Next.js 16.5.3 |
| Production dependency audit | `npm audit --omit=dev --audit-level=moderate` | 0 vulnerabilities |
| Full dependency audit | `npm audit --audit-level=moderate` | 0 vulnerabilities |

The dataset importer uses the vendor-published SheetJS 0.20.3 tarball because the npm registry's older package is affected by published advisories. The lockfile records the tarball integrity.

The local forward migration `202612290001_unverified_reports_do_not_change_serving.sql` removes unverified public reports' ability to alter live serving or suppress automatic publishing. It has been tested locally with PGlite, but it has not been applied to staging or production.

## What is not measured here

- **No performance measurement.** Lighthouse runs live in `release-evidence-2026-10-15/`; none were run for this working tree.
- **No production data verification.** Listing counts, coordinate-accuracy figures and data-integrity digests are not asserted here.
- **No live-traffic or user data.**

## Reproducing the checks

```sh
npm ci
npm run typecheck
npm run lint
npm test
npm run build
```

Run on Node.js 22.12 or newer. `npm run build` needs to write `public/vendor/maplibre-worker.js` and `public/vendor/maplibre-gl-shared.mjs`, which `scripts/prepare-map.mjs` copies from `node_modules/maplibre-gl` before the build.

## Scope notes

- `release-evidence-*/`, `audit-output-*/` and `.venv/` are local scratch directories and are ignored by Git and by ESLint.
- `supabase/migrations/202611030001_readable_listing_slugs.sql` and
  `202611030002_serving_confirmation_links.sql` are **applied to production**
  (3 November 2026, recorded in `supabase_migrations`). New listings get readable
  slugs; the backfill for the existing 58 stays commented out because it would
  change published URLs.
- The experimental India boundary preview (`src/app/india-preview/`) and the owner location-correction feature are deliberately kept out of the release; the README documents both as deferred.

For architecture, database, security and deployment notes, see [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md), [docs/DATABASE.md](docs/DATABASE.md), [docs/SECURITY.md](docs/SECURITY.md) and [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

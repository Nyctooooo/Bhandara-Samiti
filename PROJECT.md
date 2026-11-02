# Project notes and measured results

Bhandara Samiti — a Next.js 16 / React 19 / TypeScript site for finding free and low-cost community meals in Delhi, with a Supabase/PostgreSQL backend.

## How this was built

This project was built with heavy AI assistance. I directed the build — scope, requirements, design direction, and reviewing and correcting the output — rather than typing most of the code myself. This file exists so that readers know that, and know which numbers came from where.

The 17 October 2026 release is documented separately in [RESUME_EVIDENCE.md](RESUME_EVIDENCE.md), with its raw artefacts (Lighthouse JSON, production verification, security closure notes) under `release-evidence-2026-10-15/`.

## Two sets of numbers, and why they differ

`RESUME_EVIDENCE.md` was measured on the release machine on 17 October 2026. The table below was measured in a fresh working tree on 3 November 2026. They are not contradictory; they are different points in time:

- The test count moved from 245/261 to 267 because tests were added.
- "0 known advisories" was recorded at release; `npm audit` now reports advisories published after that date.
- This working tree was cloned without the release commits, which is why the 3 November measurements were taken before merging them back.

Where the two files disagree, treat `RESUME_EVIDENCE.md` as the release record and this file as the current tree's measurement.

## What I measured in this working tree

All commands run locally on 2026-11-03 IST on Node.js 24.18.0.

| Check | Command | Result |
|---|---|---|
| Type check | `npx tsc --noEmit` | 0 errors (`strict: true`) |
| Lint | `npm run lint` | 0 errors, 2 warnings |
| Unit / integration tests | `npm run test` | 267 passed, 21 test files |
| Production build | `npm run build` | exit 0 |
| Production dependencies | `npm audit --omit=dev` | 1 critical (next), 1 high (zod), none fixable at the pinned versions |

The 2 lint warnings are unused functions in `scripts/import-dataset.mjs`, which the README already documents.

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
- `supabase/migrations/202611030001_readable_listing_slugs.sql` gives new listings a readable slug. It is written but **not applied** to any database here, and the optional backfill for existing rows is commented out because it changes published URLs.
- The experimental India boundary preview (`src/app/india-preview/`) and the owner location-correction feature are deliberately kept out of the release; the README documents both as deferred.

For architecture, database, security and deployment notes, see [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md), [docs/DATABASE.md](docs/DATABASE.md), [docs/SECURITY.md](docs/SECURITY.md) and [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

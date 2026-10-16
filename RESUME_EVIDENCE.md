# Bhandara Samiti — verified release evidence

**Evidence date:** 16 October 2026 IST. **Status:** address-first release candidate validated locally and on the trial database; production deployment is pending owner approval. This file does not claim the new behavior is live.

## Verified facts

| Evidence | Result | Scope |
|---|---:|---|
| Approved listings | 58 | Read-only production public catalogue, 15–16 October 2026 |
| Total production listings / approved / known bad coordinate | 61 / 58 / 21 | Read-only production transaction, 16 October 2026; status/coordinate digest `2fbfd7ef1c7752c67a52fcee83024b6b` |
| Listings sharing the known incorrect coordinate | 21 | Read-only production data review; stored values unchanged |
| Address records reviewed | 58/58 | Written venue/address/locality; 32 passed a conservative search-link rule, 26 did not |
| Automated Vitest tests | 261/261 | Local working tree, 21 test files |
| Scoped release Vitest tests | 245/245 | Isolated release checkout, 20 test files; excludes deferred owner-correction tests |
| Public Chromium browser tests | 13/13 | Local production-mode build |
| TypeScript / lint / production build | Pass / pass with 2 existing importer warnings / pass | Local working tree; build uses Next webpack |
| Production dependency audit | 0 known advisories | `npm audit --omit=dev`; the offline `xlsx` importer remains a development-only advisory |
| Staging migration | Applied and verified | Trial Supabase only; approved public view masks coordinates, base table unchanged |
| Production migration | Not applied | Production still has 21 migrations at this evidence date |
| Git release SHA and production deployment | Pending | No commit, push, or deployment yet |

Local Lighthouse lab scores against the production build at localhost:3002 using Edge/Chromium:

| Route | Form factor | Performance | Accessibility | Best practices | SEO |
|---|---|---:|---:|---:|---:|
| Home | Mobile | 93 | 100 | 96 | 100 |
| Home | Desktop | 99 | 100 | 96 | 100 |
| Listings | Mobile | 95 | 100 | 96 | 100 |
| Listings | Desktop | 100 | 100 | 96 | 100 |

These are local lab measurements, not field performance or production traffic. JSON reports are saved outside the release diff in `release-evidence-2026-10-15/`. The final home measurements use the corrected hero image dimensions; Lighthouse's image aspect-ratio audit now passes. Scores can vary between lab runs.

## Data-integrity and security changes

- The candidate removes public coordinate pins, distance/GPS ranking, and coordinate directions. Public app/API projections send null coordinates; the new public database view migration masks them for anonymous direct clients. Stored coordinates and staff evidence remain intact.
- A written-address Google Maps search is exposed only for sufficiently specific addresses; broad addresses show an honest warning.
- The known high advisories for `sharp` and transitive `source-map-js` were resolved with patch updates. `xlsx` is only used by the offline workbook importer and is now a development dependency; use trusted workbooks.
- Owner location correction and experimental boundary code are excluded from this release.

## Provisional 12-category scorecard

The prior independent production audit scored **6.4/10** on 15 October 2026. The candidate scores below are an independent judgment of **local/staging evidence only**, not a reassessment of the still-running production site. Weighted result: **8.0/10**. Production release readiness remains limited until deployment and live verification.

| Dimension | Weight | Prior | Candidate |
|---|---:|---:|---:|
| Core functionality | 15% | 7.0 | 8.2 |
| Security and authorization | 15% | 6.7 | 7.5 |
| Data integrity and geolocation accuracy | 15% | 3.8 | 8.3 |
| User experience and design | 10% | 6.9 | 8.0 |
| Mobile responsiveness | 8% | 7.6 | 8.5 |
| Accessibility | 8% | 7.5 | 8.7 |
| Performance | 7% | 7.4 | 8.6 |
| Reliability and error handling | 7% | 6.5 | 7.5 |
| Code quality and maintainability | 5% | 6.5 | 7.4 |
| SEO and discoverability | 3% | 7.3 | 8.2 |
| Privacy and data handling | 3% | 7.7 | 8.6 |
| Release readiness and operations | 4% | 3.5 | 6.0 |

Scores are judgment calls, not instrument readings. Security is capped because live privileged flows were not re-tested in this release; data integrity is capped because written addresses and coordinates are not all independently verified; release readiness is capped because the candidate is not deployed.

A read-only check of a nonapproved production ID against the local candidate rendered the generic unavailable state with `noindex` and no listing details. Because Next.js streamed the response, its HTTP status was 200; this is a minor SEO/status limitation, not proof of data exposure.

## Resume bullets based on current evidence

- Built an address-first Delhi community-meal discovery experience covering **58 approved listings**, quarantining **21 known incorrect coordinates** from public pins, distance claims, and directions while preserving staff audit data.
- Validated a scoped Next.js/Supabase release candidate with **245 automated tests**, **13 Chromium public-flow checks**, and local Lighthouse mobile scores of **93 performance / 100 accessibility** on the home route.

Do not claim production rollout, traffic, users, or impact until independently verified after deployment.

# BHANDARA SAMITI — FINAL ENGINEERING AUDIT

Audit date: 14 September 2026. Scope: the local working tree, production build, browser fixtures, all seven SQL migrations, and read-only hosted Supabase checks. Evidence: [final-audit-evidence](final-audit-evidence/). This supersedes earlier readiness conclusions where the live configuration has changed. No production accounts, passwords, listings or database schema were changed during this audit. Existing unrelated working-tree changes were preserved. No Docker or redesign was used.

## Final release-hardening pass

This pass remained on `copilot-final-production` and did not apply database
migrations or change hosted data. CI push triggers now target `main` while
pull-request checks remain enabled. Client mutations, media operations and
service-role Supabase calls have bounded deadlines. Push jobs now require at
least one successful provider send before being marked delivered, and the
regression suite covers failed delivery. A forward-only migration,
`202609140001_release_hardening.sql`, adds authenticated write quotas,
nonblank/phone constraints, owner-scoped Bhandara create idempotency and the
recurring first-service-date boundary. It is **NOT APPLIED** to hosted data.

Local verification for this pass: typecheck PASS, lint PASS, unit tests PASS
(124 tests), production build PASS, Edge Playwright E2E PASS (7 tests), and
dependency audit PASS with zero moderate-or-higher advisories at audit time.
The full Playwright browser matrix is **NOT VERIFIED** because Chromium,
Firefox and WebKit binaries are unavailable in this environment. The E2E default is
`http://localhost:3000`; an external raw `E2E_BASE_URL` is supported, but this
repository does not define the previously observed `3100` application to `3143`
TLS-proxy process. That mapping remains **NOT VERIFIED** here.

Hosted migration equivalence, provider authentication limits, real OTP/SMTP,
storage isolation, notification delivery, contributor-to-public publication,
production proxy configuration and live browser/device acceptance remain
**REQUIRES HOSTED ACCEPTANCE**. The safe next step is a read-only schema
comparison against the hosted project, followed by a reviewed baseline plan;
do not run the migration runner until that plan is approved.

## 1. Executive summary

The application has substantial engineering behind its distinctive interface: server-enforced administrator authorization, mandatory MFA checks, private media, transactional moderation and automated policy tests. It is substantially more complete than a visual prototype.

I would not approve public launch yet. The database migration ledger is missing, several direct-RPC correctness/abuse defects are reproducible, production configuration is incomplete, and the actual login-to-publication journey has not been accepted against live services. The hosted project currently contains zero public listings and zero verified contributors, so discovery and contributor usability cannot be certified from empty-state tests.

Surgical fixes completed: removed the temporary web password utility and MFA diagnostics; corrected mobile sticker contrast, homepage layout shift, fractional pagination and the discovery page heading; made admin photo-query failure visible; changed the ephemeral MFA QR to an unoptimized Next Image and cleared it after verification; ignored Supabase CLI temporary metadata. Brand, artwork, layouts and color identity remain intact.

## 2. Launch verdict

**NOT READY FOR PRODUCTION**

Release gates: reconcile the existing database with a reviewed migration baseline; fix the reproduced backend defects; configure the chosen host/domain, trusted proxy and external services; then pass live contributor, admin, storage and notification acceptance. Hosting may be selected later, as requested, but readiness remains incomplete until it is exercised. No confirmed critical production authorization bypass was found in the tested scope; that is not a certification that none exists.

## 3. Scorecard

Scores assess demonstrated quality, including verification gaps, rather than the intended budget.

| Category | /10 |
|---|---:|
| Public visual design | 7.5 |
| Admin visual design | 7.8 |
| Contributor visual design | 6.7 |
| Originality / brand identity | 8.2 |
| UX / usability | 6.8 |
| Responsive quality | 8.0 |
| Accessibility | 7.4 |
| Frontend engineering | 7.6 |
| Backend engineering | 6.6 |
| Database design | 6.8 |
| Authentication design | 7.8 |
| Authorization / RLS | 7.1 |
| Security | 6.4 |
| Performance | 7.0 |
| Error handling | 6.2 |
| Maintainability | 6.8 |
| Code quality | 7.6 |
| Test coverage | 6.8 |
| Production readiness | 3.0 |
| Overall professional quality | 7.0 |

## 4. Frontend review

Server-rendered data pages and bounded client interaction components are sensible. Forms provide pending/error states, public failures are explicit, and navigation works across tested widths. No hydration exception was observed in the targeted component tests. Whole-site freedom from console errors is not established: WebKit RSC errors remain recorded.

Nonce CSP makes dynamic rendering a deliberate tradeoff. Do not turn on shared caching for private pages merely to improve a benchmark. CSS has substantial overlapping admin rules and repeated values; consolidating tokens would reduce maintenance risk without altering appearance. Several writes/uploads lack explicit deadlines and uncertain-outcome recovery.

Changes: `src/app/globals.css`, `src/components/auth.tsx`, `src/app/contributor/page.tsx`, `src/app/bhandaras/page.tsx`, and the admin detail page. No broad component rewrite was justified.

## 5. Backend review

Command validation, origin enforcement, transactional SQL moderation, version checks and private server helpers are meaningful strengths. Negative HTTP probes reject unauthorized or malformed requests rather than returning simulated success.

The important weakness is inconsistency between HTTP safeguards and callable database functions. Direct authenticated RPC calls bypass Next.js quotas. Creation lacks idempotency, some SQL validation accepts whitespace, recurring date filtering can return events before their first date, and notification delivery accounting can claim success without a successful recipient. These are release-quality concerns, not visual polish.

## 6. Database / Supabase review

Read-only live checks found all 11 public application tables with RLS enabled. Four private tables do not use RLS, but anonymous/authenticated roles have no direct table grants and the private schema is not exposed; RLS absence alone is not an exposure finding. Sensitive anonymous table probes returned 401/42501; the intended public view returned 200.

All 34 application function bodies match the seven local migrations after whitespace normalization. This does not prove every constraint, grant or index is identical. `private.schema_migrations` is absent (42P01). Running the current migration command blindly would attempt already-existing core tables. Review the complete schema against migration history and record a baseline through a controlled operator procedure; do not reset the database or simply mark every migration applied without comparison.

Local PGlite checks exercised 91 role/action observations, ownership and moderation paths. A 1,500-row pagination fixture returned separate pages without overlap. Hosted counts were zero public listings, zero verified contributors and one active administrator. Full hosted SELECT/INSERT/UPDATE/DELETE acceptance under genuine contributor/admin sessions is **NOT VERIFIED**.

## 7. Authentication / authorization review

The admin path checks password authentication, active private admin membership, session validity and TOTP/AAL2 on privileged operations. Frontend hiding is not the primary permission boundary. Local policy fixtures deny contributor privilege escalation, and anonymous private-page redirects passed in three browsers.

Mocked browser transitions cover incorrect password, MFA enrollment, incorrect TOTP and successful MFA navigation. These are not live Supabase authentication tests. Real session persistence, stale-factor recovery, expiry, logout/replay behavior and email OTP delivery are **REQUIRES LIVE VERIFICATION**.

Contributor RPC authorization does not require a surviving `auth.sessions` row. A local unexpired-claims fixture still wrote after that row was removed. This reflects a possible JWT validity window, not a forged-token bypass: [Supabase documents that access tokens can remain valid until expiry after sign-out](https://supabase.com/docs/reference/javascript/auth-signout). Decide and enforce the intended revocation window; verify with genuinely signed tokens in staging. Suspension checks did immediately block local writes and archive public content.

## 8. Security review

Seven mutation endpoint families rejected hostile origins. Anonymous command/push/media requests were denied; malformed JSON, wrong content type and oversize bodies received appropriate failures. Server-only service-role usage, parameterized data access, escaped search rendering, constrained redirects, private storage and nonce security headers are implemented. No successful XSS, SQL injection, IDOR or MFA bypass was demonstrated by the tests performed; this was not an exhaustive penetration test.

The secret-location scan inspected 1,231 text files including generated output and one reachable Git commit. Only expected `.env.local` secret locations were found; that file is ignored and untracked. No matching configured secret was found in client output or scanned history. This heuristic cannot prove absence of every unknown secret or inspect un-fetched remote history.

The temporary `src/app/dev/set-admin-password/` directory was deleted and its production URL returns 404. Its Host/local-development check was not a sufficient authorization boundary. The separate terminal-only `scripts/set-admin-password.mjs` remains available, hides input, requires at least 14 characters and confirmation, and never logs the password or service key. Its real update was not executed during this audit.

Direct RPC quota bypass is reproduced. Native Supabase Auth endpoint protection also needs provider-side verification: a Next.js Turnstile gate alone cannot establish protection of another endpoint. See [Supabase API security guidance](https://supabase.com/docs/guides/api/securing-your-api) and [Auth limits](https://supabase.com/docs/guides/auth/rate-limits).

Storage: live bucket is private, WebP-only, maximum 5 MB, with no client storage policies. Upload code authorizes, processes and re-encodes images; viewing uses application authorization. Actual malicious upload rejection and cross-account hosted object access are **REQUIRES LIVE VERIFICATION**. Storage/metadata cleanup can leave orphaned objects after failure.

Creator support is clearly for the developer and uses an allowlisted Buy Me a Coffee link. Missing configuration disables it. Razorpay orders, payment webhooks and payment secrets are **N/A**; no payment implementation exists to validate.

## 9. UX review

Discovery, freshness cues and nearby directions fit the product. Explicit empty/unavailable states are preferable to invented meals. Keyboard navigation, mobile menus, denied geolocation and form validation were exercised.

The largest product gap is useful content: an empty database does not demonstrate that a hungry student can quickly find an open meal. Contributor coordinates are manual, forms are long, and location selection lacks a friendly picker. Co-located pins may overlap; the relative-pin map is not a street basemap. These deserve focused usability work, not a redesign. End-to-end submission, moderation and notification completion remain unverified.

## 10. Visual design review

The cream/cobalt/lime/lilac palette, large type, editorial framing and anime/fashion art create recognizable identity. Desktop and mobile have separate arrangements rather than a desktop screen squeezed into a popup. The art is visually prominent without requiring oversized asset downloads.

It looks like a promising startup interface. Some dense secondary information, long contributor forms and repetitive panel treatments still feel less finished than a commissioned commercial release. Improve spacing consistency, secondary text hierarchy, feedback and content quality. Do not replace the artwork or bold palette with generic dashboard cards. Contributor scoring is based on inspected source and real-component fixtures, not a complete live workflow.

## 11. Responsive review

All requested widths were included: 320, 360, 375, 390, 414, 430, 768, 820, 1024, 1280, 1440 and 1920 pixels, plus intermediate widths in the 17-width sweep.

The initial public sweep covered 867 route/width/browser cases; the targeted post-fix sweep covered 306. Admin fixtures covered 144 and the contributor editor/media fixture covered 51. No horizontal overflow was recorded in these sweeps. These are layout cases, not hundreds of complete user journeys. Chromium, installed Edge and WebKit ran; Firefox launch failed with `spawn UNKNOWN` and is **NOT VERIFIED**. Physical-device touch, virtual keyboard and mobile Safari behavior are **NOT VERIFIED**.

## 12. Accessibility review

The initial axe sweep found the small-screen sticker contrast issue in Edge/WebKit. Increasing its bold text from 22 to 24 px retains the palette and meets the large-text threshold; see [WCAG contrast guidance](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum). Post-fix targeted scans reported zero violations: 36 public scans, 24 admin scans and six contributor scans.

Skip navigation, menu keyboard behavior, native-dialog Escape/focus return, reduced motion and zoom/reflow were checked. Added a screen-reader heading to discovery. Zero axe violations do not establish WCAG conformance. Manual screen-reader testing, error-focus guidance and all authenticated states are **NOT VERIFIED**. Prioritize those before an accessibility claim.

## 13. Performance review

Cold local lab measurements after fixes: desktop LCP 884 ms, CLS 0.00004; throttled 390 px mobile LCP 984 ms, CLS 0.039. The earlier mobile run recorded approximately 0.573 CLS. Reserving the first viewport stopped the footer from jumping into then out of the initial layout. Backend state also differed between runs, so this is not a controlled universal speed comparison.

Transferred JavaScript was approximately 143 KiB; total recorded resources were approximately 364 KiB desktop and 332 KiB mobile. Five admin WebP artworks total approximately 237 KiB. Measured event durations are not field INP. Real-user Core Web Vitals and production network latency are **NOT VERIFIED**.

Private full-size photo responses and repeated dashboard identity/count queries are optimization candidates. Measure them with populated data before changing authorization or caching. Keep the visual identity and optimize delivery.

## 14. Testing review

`npm.cmd run check` passed lint, TypeScript, 123 tests and production build. A subsequent lint pass also passed. The production TLS E2E suite was rerun; see `final-audit-evidence/e2e-final.txt` for the final result. Dependency audit returned zero known vulnerabilities across 542 dependencies at audit time.

Additional evidence: 31 negative HTTP probes; 91 local database observations; 42/42 isolated private-route redirects; public/admin/contributor responsive and axe sweeps; keyboard/validation interactions; performance captures; live read-only catalog checks; source/build/history secret-location scans.

Failures are retained: the first typecheck referenced the deleted route in stale generated Next types and passed after regeneration; restricted-network attempts failed before permitted read-only retries; Firefox would not launch; rapid WebKit navigation interrupted the large harness. A separate redirect run passed all 42 cases but still logged WebKit RSC access-control errors. Do not label the console clean.

Live OTP/SMTP, password+TOTP, contributor approval/submission, uploads, public publication, contact/report delivery, notifications and replay/expiry are **REQUIRES LIVE VERIFICATION**. Local fixtures and mocked responses do not substitute for those journeys.

## 15. Production/infrastructure review

Git is initialized and a GitHub remote and CI workflow exist. The workflow runs PR checks but push checks only target `develop`, while the current branch is `main`. Actual GitHub runs, repository visibility and branch protection are **NOT VERIFIED**.

`APP_ORIGIN` is still local HTTP. Production `TRUSTED_PROXY` is missing; affected production requests correctly fail closed with 503. VAPID configuration and `CRON_SECRET` are absent, so notification operation is incomplete. Creator-support URL is absent. Host/domain selection remains intentionally deferred.

Supabase Site URL/redirects, Turnstile hostnames, Resend/SMTP delivery and domain verification, real HTTPS/secure-cookie behavior, scheduler, monitoring, backup restore and incident procedures are **REQUIRES LIVE VERIFICATION**. Local TLS tests do not certify a deployed proxy. Privacy/terms need operator-specific completion.

## 16. Issues found

No confirmed CRITICAL issue in the tested scope. Open findings below include evidence limitations explicitly.

| ID | Severity / area | Problem and risk | Recommended fix / likely files |
|---|---|---|---|
| FA-01 | HIGH — release | Missing production proxy/origin/push/scheduler setup; core requests fail closed and delivery cannot operate. | Complete host-specific environment and acceptance run; `.env.example`, deployment docs, notification worker. |
| FA-02 | HIGH — database | Live migration ledger absent; blind migration replay fails on existing tables and makes deployment unreliable. | Full schema comparison and reviewed baseline; `scripts/migrate.mjs`, `supabase/migrations/`. No reset. |
| FA-03 | HIGH — acceptance | No verified live contributor/publication journey and no public content; useful core service not demonstrated. | Owner-controlled staging accounts, real accepted listings, full role matrix and service tests; E2E suite/handover. |
| FA-04 | MEDIUM — abuse | 21 direct profile RPC writes succeeded with zero rate-limit rows, bypassing HTTP quota. | Enforce user quotas at RPC boundary; audit provider Auth protection separately; migrations and rate-limit helpers. |
| FA-05 | MEDIUM — validation | Application phone accepts `-------`; direct listing RPC accepts whitespace-only required text. | Trim/nonblank SQL constraints and sensible phone validation, with regression cases; schemas/migrations. |
| FA-06 | MEDIUM — discovery | Recurring event beginning in 2030 returned for a 2020 date. | Enforce first-date boundary before weekday recurrence; search RPC migration/tests. |
| FA-07 | MEDIUM — reliability | Identical create requests without ID produce two UUIDs. | Add owner-scoped idempotency keys and retries that preserve them; creation RPC/client. |
| FA-08 | MEDIUM — sessions | Local contributor claims still write after session-row deletion; logout window may exceed expectation. | Define revocation policy, validate live signed tokens, enforce session checks if immediate revocation required; contributor RPC guards. |
| FA-09 | MEDIUM — errors | Several writes/uploads have no deadline or uncertain-outcome recovery; hangs/retries can duplicate work. | Bound calls and recover by request ID; client fetch/service helpers. |
| FA-10 | MEDIUM — push | Worker can mark delivered with no successful recipients; ignored maintenance errors and retries obscure failures. Device-limit race inferred from unlocked count, not reproduced. | Accurate outcome counts, surfaced errors, per-device retry tests and serialized limit; push worker/RPCs. |
| FA-11 | MEDIUM — media | Metadata/object cleanup failures can orphan media; public photo-read failure can resemble no photos. Admin error visibility fixed, but review recovery remains incomplete. | Retryable read state and cleanup reconciliation; media route/detail pages. |
| FA-12 | MEDIUM — browser | WebKit RSC access-control errors persisted in local TLS guard tests. Redirects succeeded; root cause unresolved. | Reproduce single-navigation on deployed staging, inspect headers/proxy/RSC requests; browser tests/config. |
| FA-13 | LOW — CI | Push workflow omits current `main` branch. | Align branch policy and CI triggers; `.github/workflows/ci.yml`. Verify remote execution. |
| FA-14 | LOW — maintenance | Overlapping admin CSS, repeated theme values and repeated identity/count work. | Consolidate equivalent rules; profile before request deduplication; admin CSS/server helpers. |
| FA-15 | LOW — accessibility | First-invalid-field focus and manual screen-reader acceptance incomplete. | Focus error summary/field and perform assistive-technology review; form components/tests. |
| FA-16 | LOW — release content | Legal/operator placeholders and disabled support link remain. | Supply reviewed operator details and chosen creator link; legal pages/config. |
| FA-17 | POLISH — usability | Manual coordinates, long forms and overlapping map pins increase effort. | Location assist, concise help and pin grouping, preserving layout; listing editor/map. |
| FA-18 | LOW — SEO | Search alias metadata and large sitemap pagination need follow-up with realistic data. | Validate canonical intent and page all sitemap records when needed; search metadata/sitemap. |

Completed findings:

| ID | Severity / area | Problem / risk | Resolution |
|---|---|---|---|
| FIX-01 | HIGH — development security | Web password utility relied on development/Host checks. | Deleted entire route; production 404 verified. |
| FIX-02 | MEDIUM — logging | Temporary MFA diagnostics increased sensitive logging risk; no actual credential leak demonstrated. | Removed diagnostics from admin API/helper. |
| FIX-03 | MEDIUM — performance | Mobile initial layout shifted heavily. | Reserved main viewport; measured CLS reduced to 0.039. |
| FIX-04 | MEDIUM — accessibility | Small sticker text failed contrast threshold. | Increased bold size to 24 px; targeted axe clean. |
| FIX-05 | LOW — pagination | Fractional page query could produce fractional range. | Floor validated page value. |
| FIX-06 | LOW — semantics | Discovery lacked a primary heading. | Added visually hidden h1. |
| FIX-07 | LOW — auth UI | QR used raw image warning and persisted after verification. | Unoptimized Next Image and state clearing. |
| FIX-08 | LOW — repository hygiene | Supabase CLI temporary metadata not explicitly ignored. | Added `supabase/.temp/` ignore. |

## 17. What already feels professional

Distinctive, coherent art direction; responsive navigation; private-role enforcement beyond the UI; transactional moderation; explicit unavailable states; private processed images; useful local policy and browser tests. These are implemented strengths, not claims that every hosted integration is accepted.

## 18. What still feels amateur/early-stage

The top five gaps are: unaccepted live workflows; missing deployment/migration discipline; inconsistent direct-RPC safeguards; weak timeout/delivery/cleanup recovery; and contributor friction with sparse real content. The visual surface can resemble a startup, but the operational evidence is not yet agency-release quality. It does not read as a simple student demo; it still reads as a small-team product under construction.

## 19. Highest-value polish improvements WITHOUT redesign

Reliability, populated content and precise feedback will make this feel more expensive than more decoration. Time estimates below are bounded work sessions, not promises that external approvals or the entire launch can finish in a day.

Optional future polish:

| Priority | Problem | Exact recommendation | Impact / risk | Files/components |
|---|---|---|---|---|
| OPTIONAL POLISH | Dense secondary text | Normalize secondary type/spacing within existing cards. | Clearer scanning / low | Admin styles/cards |
| OPTIONAL POLISH | Co-located pins | Group or offset pins with a keyboard-accessible list. | Easier selection / medium | Map component |
| OPTIONAL POLISH | Repeated motion | Tune existing durations and honor reduced-motion paths. | More deliberate feel / low | Global/admin CSS |
| OPTIONAL POLISH | Sparse help | Add concise field examples and submission expectations. | Fewer errors / low | Listing/application forms |

## 20. 30-minute improvement plan

| Priority | Problem | Exact recommendation | Impact / risk | Files/components |
|---|---|---|---|---|
| HIGH IMPACT / LOW EFFORT | CI skips main pushes | Add main to intended push branches and inspect a real run. | Automatic release regression signal / low | `.github/workflows/ci.yml` |
| MEDIUM IMPACT / LOW EFFORT | Hard-to-find invalid input | Focus first invalid field after failed validation. | Keyboard usability / low | Shared/form components |
| MEDIUM IMPACT / LOW EFFORT | Placeholder operational copy | Inventory and replace only owner-confirmed legal/contact/support values. | Trust / low; needs correct facts | Legal pages/config |

## 21. 2-hour improvement plan

| Priority | Problem | Exact recommendation | Impact / risk | Files/components |
|---|---|---|---|---|
| HIGH IMPACT / LOW EFFORT | Incorrect recurring dates | Add failing first-date regression and surgical SQL fix. | Correct meal discovery / medium migration risk | Search RPC/migration/tests |
| HIGH IMPACT / LOW EFFORT | Weak required-field validation | Trim SQL inputs and reject blank content/invalid phone values. | Cleaner moderation data / medium compatibility risk | Validation schemas/RPCs/tests |
| MEDIUM IMPACT / LOW EFFORT | Hidden photo failures | Add explicit retry and distinguish error from empty photos. | Safer review / low | Detail pages/media components |

## 22. 1-day improvement plan

| Priority | Problem | Exact recommendation | Impact / risk | Files/components |
|---|---|---|---|---|
| HIGH IMPACT / LOW EFFORT relative to launch value | Uncontrolled database baseline | Compare full live schema, review baseline plan, back up, and validate deployment on staging. | Repeatable releases / high if rushed | Migration runner/migrations/deployment docs |
| HIGH IMPACT | RPC abuse and duplicate creation | Add per-user transactional quotas and idempotency with concurrency tests. | Integrity and abuse resistance / medium | SQL command paths/client submission |
| HIGH IMPACT | No live acceptance evidence | Exercise two ordinary users plus admin through OTP, MFA, submission, upload, approval, publication and logout. | Validates actual product / medium; staging only | E2E/handover/service settings |
| HIGH IMPACT | Misleading push outcomes | Correct recipient accounting, surface cleanup errors, test scheduler and dead subscriptions. | Honest delivery status / medium | Push worker/RPC tests |

These workstreams may exceed one day together; finish release gates before optional styling polish.

## 23. Things I should NOT change

Keep the cream/cobalt/lime/lilac identity, oversized editorial typography, anime/fashion art, separate desktop/mobile compositions, private command-center feel, clear creator-support wording, server-enforced authorization and mandatory admin MFA. Keep the no-Docker, ordinary Node deployment option. Optimize and refine these features rather than replacing them.

## 24. Final professional assessment

**Mid-level developer project.**

A senior reviewer would recognize substantial full-stack capability and some stronger security decisions. They would also see incomplete live acceptance, reproducible data/abuse defects and unfinished operations. It has professional startup visual potential; the evidence does not yet justify senior-team, agency-quality or production-startup classification. Reliable completion of real journeys, disciplined deployment and consistent recovery would change that assessment more than adding more artwork.

## 25. Final score

FRONTEND: **7.5/10** — mean of frontend engineering, responsive quality, accessibility and performance.

BACKEND: **6.5/10** — mean of backend engineering, database design and error handling, rounded.

SECURITY: **6.4/10**

DESIGN: **7.6/10** — mean of public/admin/contributor visual design and originality, rounded.

UX: **6.8/10**

PRODUCTION READINESS: **3.0/10**

OVERALL: **69.6/100 (70/100 rounded)** — equal-weight mean of the 20 scorecard categories multiplied by ten. This is an engineering judgment grounded in the recorded evidence, not a certification or a price estimate.

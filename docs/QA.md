# Acceptance record

**NOT READY FOR PRODUCTION.** The [full QA audit dated 14 September 2026](QA-AUDIT-2026-09-14.md) supersedes the earlier acceptance summary and records open defects, severity, matrices, evidence and untested areas. Passing the narrow suites below is not release approval.

| Check | Result |
| --- | --- |
| Strict TypeScript | Passed |
| ESLint | Passed |
| Production build | Passed |
| Unit / PostgreSQL / transport / image / push tests | 95 passed |
| Chromium public + headers/hydration suite over production HTTPS | 7 passed |
| WebKit public + headers/hydration suite over production HTTPS | 7 passed |
| Microsoft Edge public + headers/hydration suite over production HTTPS | 7 passed |
| Firefox | Blocked before browser launch by Windows side-by-side runtime configuration; no Firefox pass claimed |
| npm advisory scan | 0 known vulnerabilities in the installed dependency tree |

The browser suites exercise real navigation, URL filters, unavailable service states, sign-in guards, cross-origin denial, mobile menu interaction, keyboard focus, reduced motion, axe accessibility checks, information pages and 404 behavior. The tested widths are 320, 360, 375, 390, 414, 430, 768, 834, 1024, 1280, 1440 and 1920 px. Current desktop/mobile screenshots are generated under the ignored `test-results` folder. Automated accessibility checks are not a complete manual WCAG certification.

The database suite runs the actual SQL migrations in PostgreSQL via PGlite with test Auth roles/session fixtures. It proves allowed RPC flows and denied table operations, ownership restrictions, mass-assignment rejection, review state/version rules, private/public projections, admin AAL2/session expiry, report/contact handling, notification isolation, media limits and push job leases. It does not claim to test live Supabase Auth, SMTP or Storage HTTP behavior.

## Staging acceptance still required

1. Apply migrations to the intended staging Supabase project and verify grants, exposed schemas and bucket policies through real REST requests.
2. Exercise email OTP delivery/expiry/rate limits, cookie refresh, global sign-out, MFA enrollment/challenge, session expiry and admin role revocation.
3. Use two verified contributors and one unverified account: save, upload, review, request changes, resubmit, approve, revise, cancel/archive and attempt direct cross-owner/privilege requests.
4. Verify private uploads cannot be fetched anonymously; only approved images become readable. Test mislabelled files, SVG, oversized dimensions and maximum image count over HTTP.
5. Complete Turnstile on the intended hosts and verify expired/replayed/incorrect-host tokens fail. Check origin and trusted-proxy behavior through the actual TLS ingress.
6. Follow an area, trigger approval/serving updates, deliver real device push, deny browser permission, unsubscribe, revoke expired endpoints and inspect retries/backlog.
7. Run Firefox after its runtime issue is repaired, then test actual Android Chrome and iPhone Safari with touch and on-screen keyboards. WebKit desktop emulation does not substitute for an iPhone.
8. Review realistic-volume database query plans, production Core Web Vitals and slow/mobile network behavior. No live performance score is claimed.
9. Obtain independent security/code review, an owner-approved retention policy, final operator/legal copy and a successful backup/restore rehearsal.
10. Create the private GitHub repository with branch protection and required checks, select hosting/domain, configure monitoring/scheduler, and record release approval.

## Code scope notes

The relative location map is map-ready discovery with exact external directions, not a paid street-map integration. The coffee section is complete visually, but its button is intentionally unavailable until the owner supplies the actual creator URL. No production data, account, payment, hosting purchase or remote migration was fabricated or executed.
